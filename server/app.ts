import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { ORDER_STATUSES, type OrderStatus, type StoreOrder, type StoreProduct } from '../src/types/store.ts';
import { analyzeProductWithGemini, generateAdCopyWithGemini } from './ai.ts';
import {
  clearSessionCookie,
  createAdminSession,
  getAdminSessionFromRequest,
  hashSecret,
  isEnvPasscodeConfigured,
  requireAdminRole,
  revokeSessionFromRequest,
  setSessionCookie,
  verifyGoogleIdTokenForAdmin,
  verifyPasscodeOrHash,
  verifyRequestOrigin,
  verifySecretHash,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  assertSafeExternalUrl,
  detectTelegramChatIds,
  dispatchOrderNotifications,
  testNotificationChannel,
} from './notifications.ts';
import {
  resolveSafeUploadPath,
  saveUploadedImageBase64,
  storeDb,
  UPLOADS_DIR,
} from './storage.ts';

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host || 'localhost:3000';
  return `${proto}://${host.split(',')[0].trim()}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '10mb' }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (req, res) => {
    const base = getBaseUrl(req);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`
    );
  });

  // Dynamic sitemap.xml
  app.get('/sitemap.xml', (req, res) => {
    const base = getBaseUrl(req);
    const products = storeDb.getProducts().filter((p) => p.visible);
    const customPages = storeDb.getCustomPages().filter((p) => p.published);
    const staticPaths = ['/', '/about', '/shipping', '/faq', '/contact', '/returns', '/privacy', '/terms'];

    const urls = [
      ...staticPaths.map((p) => ({ loc: `${base}${p}`, lastmod: new Date().toISOString() })),
      ...products.map((p) => ({ loc: `${base}/product/${encodeURIComponent(p.id)}`, lastmod: p.updatedAt })),
      ...customPages.map((p) => ({ loc: `${base}/page/${encodeURIComponent(p.slug)}`, lastmod: p.updatedAt })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n  </url>`
      )
      .join('\n')}\n</urlset>`;

    res.type('application/xml').send(xml);
  });

  // Safe uploaded assets serving
  app.get('/uploads/:filename', (req, res) => {
    const safePath = resolveSafeUploadPath(req.params.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).send('Not found');
      return;
    }
    res.sendFile(safePath);
  });

  // Public Storefront Bootstrap
  app.get('/api/store/bootstrap', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const settings = storeDb.getSettings();
    const products = storeDb.getProducts().filter((p) => p.visible);
    const customPages = storeDb.getCustomPages().filter((p) => p.published);
    const likes = storeDb.getLikes();

    const likeCounts: Record<string, number> = {};
    for (const evt of likes) {
      likeCounts[evt.productId] = (likeCounts[evt.productId] || 0) + 1;
    }

    res.json({
      settings,
      products,
      customPages,
      likeCounts,
    });
  });

  // Create Moroccan Cash-on-Delivery Order
  app.post('/api/orders', async (req, res) => {
    try {
      const settings = storeDb.getSettings();
      if (!settings.acceptOrders) {
        res.status(403).json({ error: 'استقبال الطلبات متوقف مؤقتاً في إعدادات المتجر.' });
        return;
      }

      const body = req.body as {
        customerName?: string;
        phone?: string;
        city?: string;
        address?: string;
        notes?: string;
        items?: Array<{ productId: string; quantity: number }>;
      };

      const customerName = String(body.customerName || '').trim();
      const phone = String(body.phone || '').trim();
      const city = String(body.city || '').trim();
      const address = String(body.address || '').trim();
      const notes = String(body.notes || '').trim().slice(0, 500);
      const rawItems = Array.isArray(body.items) ? body.items : [];

      if (customerName.length < 2 || customerName.length > 120) {
        res.status(400).json({ error: 'يرجى إدخال الاسم الكامل بشكل صحيح.' });
        return;
      }
      if (!/^(?:\+?212|0)[5-7]\d{8}$/.test(phone.replace(/[\s\-()]/g, ''))) {
        res.status(400).json({ error: 'يرجى إدخال رقم هاتف مغربي صحيح (مثال: 06XXXXXXXX).' });
        return;
      }
      if (city.length < 2 || address.length < 4) {
        res.status(400).json({ error: 'يرجى إدخال المدينة وعنوان التوصيل بدقة.' });
        return;
      }
      if (rawItems.length === 0) {
        res.status(400).json({ error: 'سلة التسوق فارغة.' });
        return;
      }

      const catalog = storeDb.getProducts();
      const orderItems: StoreOrder['items'] = [];
      let subtotal = 0;

      for (const reqItem of rawItems) {
        const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.quantity) || 1)));
        const product = catalog.find((p) => p.id === reqItem.productId && p.visible);
        if (!product) {
          res.status(400).json({ error: 'أحد المنتجات المختارة غير متوفر حالياً.' });
          return;
        }
        if (settings.trackInventory && product.stock < qty) {
          res.status(400).json({ error: `الكمية المطلوبة غير متوفرة للمنتج: ${product.name}` });
          return;
        }
        orderItems.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: qty,
          image: product.image,
        });
        subtotal += product.price * qty;
      }

      const shippingFee = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
      const total = subtotal + shippingFee;

      if (settings.trackInventory) {
        const updatedCatalog = catalog.map((prod) => {
          const ordered = orderItems.find((i) => i.productId === prod.id);
          if (!ordered) return prod;
          return {
            ...prod,
            stock: Math.max(0, prod.stock - ordered.quantity),
            updatedAt: new Date().toISOString(),
          };
        });
        storeDb.saveProducts(updatedCatalog);
      }

      const existingOrders = storeDb.getOrders();
      const nextNum = 1001 + existingOrders.length;
      const now = new Date().toISOString();
      const newOrder: StoreOrder = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: `ORD-${nextNum}`,
        customerName,
        phone,
        city,
        address,
        notes,
        status: 'قيد الانتظار',
        subtotal,
        shippingFee,
        total,
        items: orderItems,
        source: 'storefront',
        createdAt: now,
        updatedAt: now,
      };

      storeDb.saveOrders([newOrder, ...existingOrders]);

      // Fire background notifications & Apps Script webhook without blocking response
      void dispatchOrderNotifications(newOrder).catch(() => undefined);

      const sheetsCfg = storeDb.getSheetsConfig();
      if (sheetsCfg.appsScriptUrl?.trim()) {
        try {
          const safeUrl = assertSafeExternalUrl(sheetsCfg.appsScriptUrl);
          void fetch(safeUrl.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'upsert_order', order: newOrder }),
          }).catch(() => undefined);
        } catch {
          // Ignore invalid URL
        }
      }

      res.status(201).json({ order: newOrder });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'تعذر إنشاء الطلب.' });
    }
  });

  // Track Wishlist Like
  app.post('/api/likes', (req, res) => {
    const body = req.body as { productId?: string; visitorId?: string; liked?: boolean };
    const productId = String(body.productId || '').trim();
    const visitorId = String(body.visitorId || '').trim();
    if (!productId || !visitorId) {
      res.status(400).json({ error: 'بيانات غير مكتملة.' });
      return;
    }

    const likes = storeDb.getLikes();
    const filtered = likes.filter((l) => !(l.productId === productId && l.visitorId === visitorId));
    if (body.liked !== false) {
      filtered.push({
        id: `like-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId,
        visitorId,
        createdAt: new Date().toISOString(),
      });
    }
    storeDb.saveLikes(filtered);
    res.json({ ok: true });
  });

  // Track Anonymous Visitor Telemetry (Real Geo + Device)
  app.post('/api/visitors', (req, res) => {
    const body = req.body as {
      id?: string;
      visitorId?: string;
      city?: string;
      country?: string;
      device?: 'desktop' | 'mobile' | 'tablet';
      page?: string;
    };
    const visitorId = String(body.visitorId || '').trim().slice(0, 80);
    if (!visitorId) {
      res.status(400).json({ error: 'visitorId required' });
      return;
    }

    const ua = String(req.headers['user-agent'] || '').toLowerCase();
    const detectedDevice: 'desktop' | 'mobile' | 'tablet' =
      /ipad|tablet|playbook|silk/.test(ua)
        ? 'tablet'
        : /mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(ua)
        ? 'mobile'
        : 'desktop';

    const device: 'desktop' | 'mobile' | 'tablet' =
      body.device === 'mobile' || body.device === 'tablet' || body.device === 'desktop'
        ? body.device
        : detectedDevice;

    const headerCity = decodeURIComponent(
      String(
        req.headers['x-appengine-city'] ||
          req.headers['x-vercel-ip-city'] ||
          req.headers['cf-ipcity'] ||
          ''
      )
    ).trim();

    const headerCountry = decodeURIComponent(
      String(
        req.headers['x-appengine-country'] ||
          req.headers['x-vercel-ip-country'] ||
          req.headers['cf-ipcountry'] ||
          ''
      )
    ).trim();

    const city = String(body.city || headerCity || 'غير محدد').slice(0, 80);
    const country = String(body.country || headerCountry || 'غير محدد').slice(0, 80);
    const visitId =
      body.id && /^[a-zA-Z0-9_-]{4,128}$/.test(body.id)
        ? body.id
        : `vis-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const visit = {
      id: visitId,
      visitorId,
      city,
      country,
      device,
      page: String(body.page || '/').slice(0, 200),
      createdAt: new Date().toISOString(),
    };

    const visitors = storeDb.getVisitors();
    visitors.push(visit);
    storeDb.saveVisitors(visitors);
    res.json({ ok: true, visit });
  });

  // ==================== ADMIN AUTH ====================
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    next();
  });

  app.get('/api/admin/auth/status', (req, res) => {
    const session = getAdminSessionFromRequest(req);
    const authState = storeDb.getAuthState();
    const envManaged = isEnvPasscodeConfigured();
    res.json({
      authenticated: Boolean(session),
      actor: session?.actor || null,
      email: session?.email || null,
      role: session?.role || null,
      expiresAt: session?.exp || null,
      setupRequired: !envManaged && !authState.setupCompleted,
      envManaged,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'مصدر الطلب غير مصرح به.' });
      return;
    }
    if (isEnvPasscodeConfigured()) {
      res.status(400).json({ error: 'تم تعيين كلمة المرور عبر متغيرات البيئة مسبقاً.' });
      return;
    }
    const authState = storeDb.getAuthState();
    if (authState.setupCompleted && authState.passcodeHash) {
      res.status(409).json({ error: 'تم إعداد كلمة مرور الإدارة مسبقاً.' });
      return;
    }

    const passcode = String((req.body as { passcode?: string }).passcode || '').trim();
    if (passcode.length < 6) {
      res.status(400).json({ error: 'يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.' });
      return;
    }

    const recoveryCode = `LILAC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    storeDb.saveAuthState({
      passcodeHash: hashSecret(passcode),
      recoveryHash: hashSecret(recoveryCode),
      setupCompleted: true,
      updatedAt: new Date().toISOString(),
    });

    const { token, expiresAt } = createAdminSession({
      actor: 'المشرف العام',
      email: 'mac.apps.1990@gmail.com',
      role: 'super_admin',
    });
    setSessionCookie(req, res, token, expiresAt);
    storeDb.appendAuditLog('المشرف العام', 'super_admin', 'إعداد كلمة المرور الأولي', 'تم تأمين لوحة التحكم.');

    res.json({ ok: true, role: 'super_admin', recoveryCode, token, expiresAt });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'مصدر الطلب غير مصرح به.' });
      return;
    }
    const body = req.body as { passcode?: string; email?: string };
    const passcode = String(body.passcode || '').trim();
    if (!passcode || !verifyPasscodeOrHash(passcode)) {
      res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
      return;
    }

    const admins = storeDb.getAdmins();
    const requestedEmail = String(body.email || '').trim().toLowerCase();
    const member = requestedEmail
      ? admins.find((a) => a.active && a.email.toLowerCase() === requestedEmail)
      : admins.find((a) => a.active && a.role === 'super_admin') || admins[0];

    const role = member?.role || 'super_admin';
    const actor = member?.name || 'المشرف العام';
    const email = member?.email || 'mac.apps.1990@gmail.com';

    const { token, expiresAt } = createAdminSession({ actor, email, role });
    setSessionCookie(req, res, token, expiresAt);
    storeDb.appendAuditLog(actor, role, 'تسجيل دخول إداري', `دخول ناجح بصلاحية ${role}`);

    res.json({ ok: true, actor, email, role, token, expiresAt });
  });

  app.post('/api/admin/auth/recover', (req, res) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'مصدر الطلب غير مصرح به.' });
      return;
    }
    if (isEnvPasscodeConfigured()) {
      res.status(400).json({ error: 'كلمة المرور تُدار من إعدادات الخادم (ADMIN_PASSCODE).' });
      return;
    }

    const body = req.body as { recoveryCode?: string; newPasscode?: string };
    const recoveryCode = String(body.recoveryCode || '').trim();
    const newPasscode = String(body.newPasscode || '').trim();
    const authState = storeDb.getAuthState();

    if (!authState.recoveryHash || !verifySecretHash(recoveryCode, authState.recoveryHash)) {
      res.status(401).json({ error: 'رمز الاسترداد غير صحيح.' });
      return;
    }
    if (newPasscode.length < 6) {
      res.status(400).json({ error: 'يجب أن تكون كلمة المرور الجديدة 6 أحرف على الأقل.' });
      return;
    }

    const nextRecoveryCode = `LILAC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    storeDb.saveAuthState({
      passcodeHash: hashSecret(newPasscode),
      recoveryHash: hashSecret(nextRecoveryCode),
      setupCompleted: true,
      updatedAt: new Date().toISOString(),
    });

    const { token, expiresAt } = createAdminSession({
      actor: 'المشرف العام',
      email: 'mac.apps.1990@gmail.com',
      role: 'super_admin',
    });
    setSessionCookie(req, res, token, expiresAt);
    storeDb.appendAuditLog('المشرف العام', 'super_admin', 'استرداد كلمة المرور', 'تم تعيين كلمة مرور جديدة برمز الاسترداد.');

    res.json({ ok: true, recoveryCode: nextRecoveryCode, token, expiresAt });
  });

  app.post('/api/admin/auth/google-session', async (req, res) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'مصدر الطلب غير مصرح به.' });
      return;
    }
    const body = req.body as { idToken?: string; silentRestore?: boolean };
    const idToken = String(body.idToken || '').trim();
    const verified = await verifyGoogleIdTokenForAdmin(idToken, {
      enforceRecentLogin24h: Boolean(body.silentRestore),
    });
    if (!verified) {
      res.status(body.silentRestore ? 401 : 403).json({
        error: body.silentRestore
          ? 'انتهت صلاحية الجلسة (24 ساعة). يرجى تسجيل الدخول مجدداً.'
          : 'هذا الحساب غير مخول للوصول الإداري.',
      });
      return;
    }

    const { token, expiresAt } = createAdminSession({
      actor: verified.name,
      email: verified.email,
      role: verified.role,
    });
    setSessionCookie(req, res, token, expiresAt);
    if (!body.silentRestore) {
      storeDb.appendAuditLog(verified.name, verified.role, 'دخول عبر Google', `ربط جلسة السحابة للبريد ${verified.email}`);
    }
    res.json({ ok: true, ...verified, token, expiresAt });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    if (!verifyRequestOrigin(req)) {
      res.status(403).json({ error: 'مصدر الطلب غير مصرح به.' });
      return;
    }
    revokeSessionFromRequest(req);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ==================== ADMIN PROTECTED DATA ====================
  app.get('/api/admin/dashboard', requireAdminRole(), (req: AuthenticatedRequest, res) => {
    const role = req.adminSession!.role;
    const isSuper = role === 'super_admin';
    res.json({
      role,
      settings: storeDb.getSettings(),
      products: storeDb.getProducts(),
      orders: role === 'editor' ? [] : storeDb.getOrders(),
      likes: storeDb.getLikes(),
      visitors: storeDb.getVisitors(),
      customPages: storeDb.getCustomPages(),
      notifications: isSuper || role === 'manager' ? storeDb.getNotifications() : [],
      notificationLogs: isSuper || role === 'manager' ? storeDb.getNotificationLogs() : [],
      sheetsConfig: isSuper || role === 'manager' ? storeDb.getSheetsConfig() : null,
      admins: isSuper ? storeDb.getAdmins() : [],
      auditLogs: isSuper ? storeDb.getAuditLogs() : [],
    });
  });

  // Upload Image
  app.post(
    '/api/admin/upload',
    requireAdminRole(['super_admin', 'manager', 'editor']),
    (req: AuthenticatedRequest, res) => {
      try {
        const body = req.body as { dataUrl?: string; filename?: string };
        const saved = saveUploadedImageBase64(String(body.dataUrl || ''), String(body.filename || 'image'));
        storeDb.appendAuditLog(
          req.adminSession!.actor,
          req.adminSession!.role,
          'رفع صورة',
          `تم رفع الملف ${saved.filename}`
        );
        res.json(saved);
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'فشل رفع الصورة.' });
      }
    }
  );

  // Products CRUD
  app.post(
    '/api/admin/products',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const payload = req.body as Partial<StoreProduct>;
      const now = new Date().toISOString();
      const newProduct: StoreProduct = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: String(payload.name || 'منتج تجميل جديد').trim(),
        brand: String(payload.brand || 'LILAC MAROC').trim(),
        category: (payload.category as StoreProduct['category']) || 'العناية بالوجه',
        price: Math.max(0, Number(payload.price) || 0),
        compareAtPrice: payload.compareAtPrice ? Math.max(0, Number(payload.compareAtPrice)) : undefined,
        stock: Math.max(0, Math.floor(Number(payload.stock) || 0)),
        rating: Math.min(5, Math.max(1, Number(payload.rating) || 4.9)),
        reviewCount: Math.max(0, Math.floor(Number(payload.reviewCount) || 12)),
        visible: payload.visible !== false,
        featured: Boolean(payload.featured),
        showOnHome: payload.showOnHome !== false,
        image: String(payload.image || '/src/assets/images/product_argan_serum_1796160199887.jpg'),
        gallery: Array.isArray(payload.gallery) && payload.gallery.length > 0 ? payload.gallery : [String(payload.image || '/src/assets/images/product_argan_serum_1796160199887.jpg')],
        shortDescription: String(payload.shortDescription || '').trim(),
        description: String(payload.description || '').trim(),
        benefits: Array.isArray(payload.benefits) ? payload.benefits.filter(Boolean) : [],
        ingredients: Array.isArray(payload.ingredients) ? payload.ingredients.filter(Boolean) : [],
        howToUse: String(payload.howToUse || '').trim(),
        skinType: String(payload.skinType || 'جميع أنواع البشرة').trim(),
        sizeLabel: String(payload.sizeLabel || '50 مل').trim(),
        relatedIds: Array.isArray(payload.relatedIds) ? payload.relatedIds : [],
        createdAt: now,
        updatedAt: now,
      };

      const products = [newProduct, ...storeDb.getProducts()];
      storeDb.saveProducts(products);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'إضافة منتج', newProduct.name);
      res.status(201).json({ product: newProduct, products });
    }
  );

  app.put(
    '/api/admin/products/:id',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const products = storeDb.getProducts();
      const idx = products.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'المنتج غير موجود.' });
        return;
      }
      const patch = req.body as Partial<StoreProduct>;
      const updated: StoreProduct = {
        ...products[idx],
        ...patch,
        id: products[idx].id,
        updatedAt: new Date().toISOString(),
      };
      products[idx] = updated;
      storeDb.saveProducts(products);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث منتج', updated.name);
      res.json({ product: updated, products });
    }
  );

  app.delete(
    '/api/admin/products/:id',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const products = storeDb.getProducts();
      const target = products.find((p) => p.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'المنتج غير موجود.' });
        return;
      }
      const next = products.filter((p) => p.id !== req.params.id);
      storeDb.saveProducts(next);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'حذف منتج', target.name);
      res.json({ ok: true, products: next });
    }
  );

  // Orders Management
  app.patch(
    '/api/admin/orders/:id',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const orders = storeDb.getOrders();
      const idx = orders.findIndex((o) => o.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'الطلب غير موجود.' });
        return;
      }
      const patch = req.body as Partial<StoreOrder>;
      if (patch.status && !ORDER_STATUSES.includes(patch.status)) {
        res.status(400).json({ error: 'حالة الطلب غير صالحة.' });
        return;
      }
      const updated: StoreOrder = {
        ...orders[idx],
        ...patch,
        id: orders[idx].id,
        orderNumber: orders[idx].orderNumber,
        updatedAt: new Date().toISOString(),
      };
      orders[idx] = updated;
      storeDb.saveOrders(orders);
      storeDb.appendAuditLog(
        req.adminSession!.actor,
        req.adminSession!.role,
        'تحديث طلب',
        `${updated.orderNumber} → ${updated.status}`
      );
      res.json({ order: updated, orders });
    }
  );

  app.post(
    '/api/admin/orders/bulk-status',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const body = req.body as { ids?: string[]; status?: OrderStatus };
      if (!Array.isArray(body.ids) || !body.status || !ORDER_STATUSES.includes(body.status)) {
        res.status(400).json({ error: 'بيانات التحديث الجماعي غير صالحة.' });
        return;
      }
      const idSet = new Set(body.ids);
      const now = new Date().toISOString();
      const orders = storeDb.getOrders().map((o) =>
        idSet.has(o.id) ? { ...o, status: body.status!, updatedAt: now } : o
      );
      storeDb.saveOrders(orders);
      storeDb.appendAuditLog(
        req.adminSession!.actor,
        req.adminSession!.role,
        'تحديث جماعي للطلبات',
        `تم تحويل ${body.ids.length} طلب إلى "${body.status}"`
      );
      res.json({ ok: true, orders });
    }
  );

  app.delete(
    '/api/admin/orders/:id',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const orders = storeDb.getOrders();
      const target = orders.find((o) => o.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'الطلب غير موجود.' });
        return;
      }
      const next = orders.filter((o) => o.id !== req.params.id);
      storeDb.saveOrders(next);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'حذف طلب', target.orderNumber);
      res.json({ ok: true, orders: next });
    }
  );

  // Settings & Theme & Page Builder
  app.put(
    '/api/admin/settings',
    requireAdminRole(['super_admin', 'editor']),
    (req: AuthenticatedRequest, res) => {
      const current = storeDb.getSettings();
      const next = storeDb.saveSettings({ ...current, ...req.body });
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث إعدادات المتجر والتصميم', next.storeName);
      res.json({ settings: next });
    }
  );

  // Custom Pages CRUD
  app.post(
    '/api/admin/custom-pages',
    requireAdminRole(['super_admin', 'editor']),
    (req: AuthenticatedRequest, res) => {
      const payload = req.body as { title?: string; slug?: string; metaDescription?: string; published?: boolean; sections?: unknown[] };
      const cleanSlug = String(payload.slug || payload.title || 'custom-page')
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || `page-${Date.now()}`;

      const pages = storeDb.getCustomPages();
      if (pages.some((p) => p.slug === cleanSlug)) {
        res.status(409).json({ error: 'يوجد صفحة أخرى بنفس الرابط المختصر.' });
        return;
      }

      const newPage = {
        id: `cpage-${Date.now()}`,
        slug: cleanSlug,
        title: String(payload.title || 'صفحة جديدة').trim(),
        metaDescription: String(payload.metaDescription || '').trim(),
        published: Boolean(payload.published),
        sections: Array.isArray(payload.sections) ? (payload.sections as StoreOrder['items'] & never) : [],
        updatedAt: new Date().toISOString(),
      };
      const next = [newPage, ...pages];
      storeDb.saveCustomPages(next);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'إنشاء صفحة مخصصة', `/page/${cleanSlug}`);
      res.status(201).json({ page: newPage, customPages: next });
    }
  );

  app.put(
    '/api/admin/custom-pages/:id',
    requireAdminRole(['super_admin', 'editor']),
    (req: AuthenticatedRequest, res) => {
      const pages = storeDb.getCustomPages();
      const idx = pages.findIndex((p) => p.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'الصفحة غير موجودة.' });
        return;
      }
      pages[idx] = {
        ...pages[idx],
        ...req.body,
        id: pages[idx].id,
        updatedAt: new Date().toISOString(),
      };
      storeDb.saveCustomPages(pages);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث صفحة مخصصة', pages[idx].title);
      res.json({ page: pages[idx], customPages: pages });
    }
  );

  app.delete(
    '/api/admin/custom-pages/:id',
    requireAdminRole(['super_admin', 'editor']),
    (req: AuthenticatedRequest, res) => {
      const pages = storeDb.getCustomPages();
      const next = pages.filter((p) => p.id !== req.params.id);
      storeDb.saveCustomPages(next);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'حذف صفحة مخصصة', req.params.id);
      res.json({ ok: true, customPages: next });
    }
  );

  // Server-side Gemini AI Assistants
  app.post(
    '/api/ai/analyze-product',
    requireAdminRole(['super_admin', 'manager', 'editor']),
    async (req, res) => {
      try {
        const body = req.body as { notes?: string; imageDataUrl?: string };
        const data = await analyzeProductWithGemini({
          notes: String(body.notes || ''),
          imageDataUrl: body.imageDataUrl,
        });
        res.json({ result: data });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'تعذر تحليل المنتج عبر Gemini.' });
      }
    }
  );

  app.post(
    '/api/ai/generate-copy',
    requireAdminRole(['super_admin', 'manager', 'editor']),
    async (req, res) => {
      try {
        const body = req.body as { brief?: string; sectionType?: string; imageDataUrl?: string };
        const data = await generateAdCopyWithGemini({
          brief: String(body.brief || ''),
          sectionType: String(body.sectionType || 'banner'),
          imageDataUrl: body.imageDataUrl,
        });
        res.json({ result: data });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'تعذر توليد النص الإعلاني.' });
      }
    }
  );

  // Notifications
  app.put(
    '/api/admin/notifications',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const channels = Array.isArray(req.body.channels) ? req.body.channels : [];
      const saved = storeDb.saveNotifications(channels);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث قنوات التنبيهات', `${saved.length} قنوات`);
      res.json({ notifications: saved });
    }
  );

  app.post(
    '/api/admin/notifications/test',
    requireAdminRole(['super_admin', 'manager']),
    async (req, res) => {
      const log = await testNotificationChannel(req.body.channel);
      res.json({ log, notificationLogs: storeDb.getNotificationLogs() });
    }
  );

  app.post(
    '/api/admin/notifications/telegram-detect',
    requireAdminRole(['super_admin', 'manager']),
    async (req, res) => {
      try {
        const chats = await detectTelegramChatIds(String((req.body as { botToken?: string }).botToken || ''));
        res.json({ chats });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'فشل اكتشاف معرف المحادثة.' });
      }
    }
  );

  // Google Sheets Config + Apps Script Sync
  app.put(
    '/api/admin/sheets/config',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const current = storeDb.getSheetsConfig();
      const next = storeDb.saveSheetsConfig({ ...current, ...req.body });
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث إعدادات Google Sheets', next.spreadsheetId || 'Apps Script');
      res.json({ sheetsConfig: next });
    }
  );

  app.post(
    '/api/admin/sheets/apps-script-sync',
    requireAdminRole(['super_admin', 'manager']),
    async (req: AuthenticatedRequest, res) => {
      try {
        const cfg = storeDb.getSheetsConfig();
        const urlInput = String((req.body as { appsScriptUrl?: string }).appsScriptUrl || cfg.appsScriptUrl || '').trim();
        const safeUrl = assertSafeExternalUrl(urlInput);

        const orders = storeDb.getOrders();
        const products = storeDb.getProducts();
        const response = await fetch(safeUrl.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'bidirectional_sync', orders, products }),
        });

        let pulledUpdates: Array<{ orderNumber: string; status: OrderStatus }> = [];
        if (response.ok) {
          try {
            const payload = (await response.json()) as {
              updatedOrders?: Array<{ orderNumber?: string; status?: string }>;
            };
            if (Array.isArray(payload.updatedOrders)) {
              const now = new Date().toISOString();
              const merged = orders.map((o) => {
                const match = payload.updatedOrders!.find((u) => u.orderNumber === o.orderNumber);
                if (match?.status && ORDER_STATUSES.includes(match.status as OrderStatus)) {
                  pulledUpdates.push({ orderNumber: o.orderNumber, status: match.status as OrderStatus });
                  return { ...o, status: match.status as OrderStatus, updatedAt: now };
                }
                return o;
              });
              if (pulledUpdates.length > 0) {
                storeDb.saveOrders(merged);
              }
            }
          } catch {
            // Non-JSON Apps Script response accepted cleanly
          }
        }

        const updatedCfg = storeDb.saveSheetsConfig({
          ...cfg,
          appsScriptUrl: safeUrl.toString(),
          lastSyncedAt: new Date().toISOString(),
          lastSyncStatus: response.ok
            ? `تمت المزامنة (${pulledUpdates.length} تحديث مستلم)`
            : `خطأ HTTP ${response.status}`,
        });

        res.json({
          ok: response.ok,
          sheetsConfig: updatedCfg,
          orders: storeDb.getOrders(),
          pulledCount: pulledUpdates.length,
        });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'فشلت مزامنة Apps Script.' });
      }
    }
  );

  // Merge orders pulled from Google OAuth client directly into server DB
  app.post(
    '/api/admin/sheets/apply-pulled-statuses',
    requireAdminRole(['super_admin', 'manager']),
    (req: AuthenticatedRequest, res) => {
      const updates = Array.isArray(req.body.updates)
        ? (req.body.updates as Array<{ orderNumber: string; status: OrderStatus }>)
        : [];
      const orders = storeDb.getOrders();
      const now = new Date().toISOString();
      let changed = 0;

      const nextOrders = orders.map((o) => {
        const match = updates.find((u) => u.orderNumber === o.orderNumber);
        if (match && ORDER_STATUSES.includes(match.status) && match.status !== o.status) {
          changed += 1;
          return { ...o, status: match.status, updatedAt: now };
        }
        return o;
      });

      if (changed > 0) {
        storeDb.saveOrders(nextOrders);
        storeDb.appendAuditLog(
          req.adminSession!.actor,
          req.adminSession!.role,
          'مزامنة عكسية من Google Sheets',
          `تم تحديث حالة ${changed} طلب`
        );
      }

      res.json({ changed, orders: nextOrders });
    }
  );

  // Admins & Security & Full JSON Backup / Selective Restore
  app.put(
    '/api/admin/admins',
    requireAdminRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const admins = Array.isArray(req.body.admins) ? req.body.admins : [];
      const saved = storeDb.saveAdmins(admins);
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تحديث قائمة المشرفين', `${saved.length} مشرفين`);
      res.json({ admins: saved });
    }
  );

  app.post(
    '/api/admin/security/rotate-recovery',
    requireAdminRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const authState = storeDb.getAuthState();
      const recoveryCode = `LILAC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      storeDb.saveAuthState({
        ...authState,
        recoveryHash: hashSecret(recoveryCode),
      });
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'توليد رمز استرداد جديد', 'تم تدوير رمز الطوارئ');
      res.json({ recoveryCode });
    }
  );

  app.get(
    '/api/admin/backup/export',
    requireAdminRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      storeDb.appendAuditLog(req.adminSession!.actor, req.adminSession!.role, 'تصدير نسخة احتياطية كاملة', 'JSON Backup');
      res.json(storeDb.exportAll());
    }
  );

  app.post(
    '/api/admin/backup/import',
    requireAdminRole(['super_admin']),
    (req: AuthenticatedRequest, res) => {
      const body = req.body as {
        backup?: Partial<ReturnType<typeof storeDb.exportAll>>;
        sections?: string[];
      };
      const backup = body.backup;
      const sections = new Set(Array.isArray(body.sections) ? body.sections : []);
      if (!backup) {
        res.status(400).json({ error: 'ملف النسخة الاحتياطية غير صالح.' });
        return;
      }

      if (sections.has('settings') && backup.settings) storeDb.saveSettings(backup.settings);
      if (sections.has('products') && Array.isArray(backup.products)) storeDb.saveProducts(backup.products);
      if (sections.has('orders') && Array.isArray(backup.orders)) storeDb.saveOrders(backup.orders);
      if (sections.has('customPages') && Array.isArray(backup.customPages)) storeDb.saveCustomPages(backup.customPages);
      if (sections.has('notifications') && Array.isArray(backup.notifications)) storeDb.saveNotifications(backup.notifications);
      if (sections.has('sheetsConfig') && backup.sheetsConfig) storeDb.saveSheetsConfig(backup.sheetsConfig);
      if (sections.has('admins') && Array.isArray(backup.admins)) storeDb.saveAdmins(backup.admins);

      if (sections.has('uploadedAssets') && backup.uploadedAssets && typeof backup.uploadedAssets === 'object') {
        for (const [name, b64] of Object.entries(backup.uploadedAssets)) {
          const safePath = resolveSafeUploadPath(name);
          if (safePath && typeof b64 === 'string') {
            try {
              const buf = Buffer.from(b64, 'base64');
              if (buf.byteLength > 0 && buf.byteLength <= 5 * 1024 * 1024) {
                fs.writeFileSync(safePath, buf);
              }
            } catch {
              // Skip invalid asset
            }
          }
        }
      }

      storeDb.appendAuditLog(
        req.adminSession!.actor,
        req.adminSession!.role,
        'استيراد نسخة احتياطية',
        `الأقسام المسترجعة: ${Array.from(sections).join(', ')}`
      );

      res.json({ ok: true });
    }
  );

  // Protect API unknown paths from HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Expose uploads path cleanly in case static handler needs it
  app.locals.uploadsDir = path.resolve(UPLOADS_DIR);

  return app;
}
