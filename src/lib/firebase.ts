import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  CustomPage,
  ProductLikeEvent,
  StoreOrder,
  StoreProduct,
  StoreSettings,
  VisitorStatEvent,
} from '../types/store';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const dbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = dbId ? getFirestore(app, dbId) : getFirestore(app);
export const auth = getAuth(app);

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = dbId || '(default)';

const googleCloudProvider = new GoogleAuthProvider();
googleCloudProvider.setCustomParameters({ prompt: 'select_account' });

const googleWorkspaceProvider = new GoogleAuthProvider();
googleWorkspaceProvider.addScope('https://www.googleapis.com/auth/spreadsheets');
googleWorkspaceProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleWorkspaceProvider.setCustomParameters({ prompt: 'select_account' });

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function formatFirebaseErrorArabic(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const code = (error as { code?: string })?.code || '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain' || raw.includes('auth/unauthorized-domain')) {
    return `النطاق الحالي (${host}) غير مضاف ضمن النطاقات المصرح بها (Authorized domains) في Firebase Authentication. أضيفيه في Firebase Console ثم أعيدي المحاولة.`;
  }
  if (code === 'auth/popup-blocked' || raw.includes('auth/popup-blocked')) {
    return 'تم حظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة في المتصفح أو فتح لوحة التحكم في علامة تبويب جديدة.';
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    raw.includes('popup-closed-by-user')
  ) {
    return 'تم إغلاق نافذة تسجيل دخول Google قبل إتمام الربط.';
  }
  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return 'مزود تسجيل الدخول عبر Google غير مفعّل في إعدادات Firebase Authentication.';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('permission')) {
    const email = auth.currentUser?.email || 'الحساب الحالي';
    return `الحساب (${email}) لا يملك صلاحية الكتابة السحابية في Firestore. يرجى الربط باستخدام البريد المخول (mac.apps.1990@gmail.com).`;
  }
  return raw || 'تعذر الاتصال بخدمات Google Cloud.';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(formatFirebaseErrorArabic(error));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

void testFirestoreConnection();

export function subscribeFirebaseAuthUser(
  onUserChanged: (user: User | null) => void
): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    if (!user && !isSigningIn) {
      cachedAccessToken = null;
    }
    onUserChanged(user);
  });
}

export function initGoogleWorkspaceAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleCloud(): Promise<{
  user: User;
  idToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleCloudProvider);
    const idToken = await result.user.getIdToken();
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, idToken };
  } catch (err) {
    throw new Error(formatFirebaseErrorArabic(err));
  } finally {
    isSigningIn = false;
  }
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string;
  idToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleWorkspaceProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('تعذر الحصول على رمز الوصول إلى Google Workspace (Sheets / Drive).');
    }
    const idToken = await result.user.getIdToken();
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken, idToken };
  } catch (err) {
    throw new Error(formatFirebaseErrorArabic(err));
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleAccessToken(): string | null {
  return cachedAccessToken;
}

export async function logoutGoogleWorkspace(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

// Offline pending Firestore sync queue
interface PendingSyncTask {
  op: 'write' | 'delete';
  col: string;
  id: string;
  data?: Record<string, unknown>;
}

const QUEUE_KEY = 'veloura_firestore_pending_queue_v2';

function loadPendingQueue(): PendingSyncTask[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingSyncTask[]) : [];
  } catch {
    return [];
  }
}

function savePendingQueue(tasks: PendingSyncTask[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(tasks.slice(-100)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPendingSyncCount(): number {
  return loadPendingQueue().length;
}

export async function safeFirestoreWrite(
  col: string,
  id: string,
  data: Record<string, unknown>
): Promise<boolean> {
  const cleanData = stripUndefined(data);
  if (!navigator.onLine) {
    const q = loadPendingQueue();
    q.push({ op: 'write', col, id, data: cleanData });
    savePendingQueue(q);
    return false;
  }
  try {
    await setDoc(doc(db, col, id), cleanData, { merge: true });
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.WRITE, `${col}/${id}`);
    }
    const q = loadPendingQueue();
    q.push({ op: 'write', col, id, data: cleanData });
    savePendingQueue(q);
    return false;
  }
}

export async function safeFirestoreDelete(col: string, id: string): Promise<boolean> {
  if (!navigator.onLine) {
    const q = loadPendingQueue();
    q.push({ op: 'delete', col, id });
    savePendingQueue(q);
    return false;
  }
  try {
    await deleteDoc(doc(db, col, id));
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.DELETE, `${col}/${id}`);
    }
    const q = loadPendingQueue();
    q.push({ op: 'delete', col, id });
    savePendingQueue(q);
    return false;
  }
}

export async function flushPendingFirestoreQueue(): Promise<number> {
  if (!navigator.onLine) return 0;
  const q = loadPendingQueue();
  if (q.length === 0) return 0;

  const remaining: PendingSyncTask[] = [];
  let flushed = 0;
  for (const task of q) {
    try {
      if (task.op === 'delete') {
        await deleteDoc(doc(db, task.col, task.id));
      } else if (task.data) {
        await setDoc(doc(db, task.col, task.id), stripUndefined(task.data), { merge: true });
      }
      flushed += 1;
    } catch {
      remaining.push(task);
    }
  }
  savePendingQueue(remaining);
  return flushed;
}

export async function pushSettingsToFirestore(settings: StoreSettings): Promise<boolean> {
  if (!auth.currentUser) return false;
  return safeFirestoreWrite('storeSettings', 'main', {
    storeName: settings.storeName,
    tagline: settings.tagline,
    logoUrl: settings.logoUrl || '',
    faviconUrl: settings.faviconUrl || '',
    currency: settings.currency,
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingFee: settings.shippingFee,
    acceptOrders: settings.acceptOrders,
    trackInventory: settings.trackInventory,
    headingFont: settings.headingFont,
    bodyFont: settings.bodyFont,
    baseFontSize: settings.baseFontSize,
    buttonColor: settings.buttonColor,
    accentColor: settings.accentColor,
    backgroundColor: settings.backgroundColor,
    surfaceColor: settings.surfaceColor,
    announcementText: settings.announcementText,
    footerText: settings.footerText,
    contactPhone: settings.contactPhone,
    contactWhatsapp: settings.contactWhatsapp,
    contactEmail: settings.contactEmail,
    contactCity: settings.contactCity,
    socialInstagram: settings.socialInstagram,
    socialTikTok: settings.socialTikTok,
    socialFacebook: settings.socialFacebook,
    policies: settings.policies,
    homePublishedSections: settings.homePublishedSections,
    homeDraftSections: settings.homeDraftSections,
    pdpLayout: settings.pdpLayout,
    updatedAt: settings.updatedAt || new Date().toISOString(),
  });
}

export async function pushProductToFirestore(product: StoreProduct): Promise<boolean> {
  if (!auth.currentUser) return false;
  return safeFirestoreWrite('products', product.id, {
    id: product.id,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? null,
    stock: product.stock,
    rating: product.rating,
    reviewCount: product.reviewCount,
    visible: product.visible,
    featured: product.featured,
    showOnHome: product.showOnHome,
    image: product.image,
    gallery: product.gallery || [],
    shortDescription: product.shortDescription,
    description: product.description,
    benefits: product.benefits || [],
    ingredients: product.ingredients || [],
    howToUse: product.howToUse || '',
    skinType: product.skinType || '',
    sizeLabel: product.sizeLabel || '',
    relatedIds: product.relatedIds || [],
    createdAt: product.createdAt || product.updatedAt || new Date().toISOString(),
    updatedAt: product.updatedAt || new Date().toISOString(),
  });
}

export async function deleteProductFromFirestore(productId: string): Promise<boolean> {
  if (!auth.currentUser) return false;
  return safeFirestoreDelete('products', productId);
}

export async function pushCustomPageToFirestore(page: CustomPage): Promise<boolean> {
  if (!auth.currentUser) return false;
  return safeFirestoreWrite('customPages', page.id, {
    id: page.id,
    slug: page.slug,
    title: page.title,
    metaDescription: page.metaDescription || '',
    published: page.published,
    sections: page.sections || [],
    updatedAt: page.updatedAt || new Date().toISOString(),
  });
}

export async function deleteCustomPageFromFirestore(pageId: string): Promise<boolean> {
  if (!auth.currentUser) return false;
  return safeFirestoreDelete('customPages', pageId);
}

export async function syncStorefrontSnapshotToFirestore(payload: {
  settings: StoreSettings;
  products: StoreProduct[];
  customPages: CustomPage[];
}): Promise<{ synced: boolean; productsCount: number; pagesCount: number }> {
  if (!auth.currentUser) {
    return { synced: false, productsCount: 0, pagesCount: 0 };
  }
  await flushPendingFirestoreQueue();
  await pushSettingsToFirestore(payload.settings);
  let productsCount = 0;
  for (const product of payload.products) {
    const ok = await pushProductToFirestore(product);
    if (ok) productsCount += 1;
  }
  let pagesCount = 0;
  for (const page of payload.customPages) {
    const ok = await pushCustomPageToFirestore(page);
    if (ok) pagesCount += 1;
  }
  return { synced: true, productsCount, pagesCount };
}

export async function loadPublicStorefrontFromFirestore(): Promise<{
  settings: Partial<StoreSettings> | null;
  products: StoreProduct[];
  customPages: CustomPage[];
}> {
  let cloudSettings: Partial<StoreSettings> | null = null;
  const cloudProducts: StoreProduct[] = [];
  const cloudPages: CustomPage[] = [];

  try {
    const settingsSnap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (settingsSnap.exists()) {
      cloudSettings = settingsSnap.data() as Partial<StoreSettings>;
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.GET, 'storeSettings/main');
    }
  }

  try {
    const productsSnap = await getDocs(
      query(collection(db, 'products'), where('visible', '==', true))
    );
    productsSnap.forEach((docSnap) => {
      cloudProducts.push(docSnap.data() as StoreProduct);
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.LIST, 'products');
    }
  }

  try {
    const pagesSnap = await getDocs(
      query(collection(db, 'customPages'), where('published', '==', true))
    );
    pagesSnap.forEach((docSnap) => {
      const data = docSnap.data() as CustomPage;
      cloudPages.push({ ...data, id: data.id || docSnap.id });
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      handleFirestoreError(err, OperationType.LIST, 'customPages');
    }
  }

  return {
    settings: cloudSettings,
    products: cloudProducts,
    customPages: cloudPages,
  };
}

export async function pushOrderToFirestore(order: StoreOrder): Promise<void> {
  await safeFirestoreWrite('orders', order.id, {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    phone: order.phone,
    city: order.city,
    address: order.address,
    notes: order.notes || '',
    status: order.status,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    total: order.total,
    items: order.items,
    source: order.source || 'storefront',
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  });
}

export async function pushProductLikeToFirestore(like: {
  id: string;
  productId: string;
  visitorId: string;
  createdAt: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'productLikes', like.id), {
      productId: like.productId,
      visitorId: like.visitorId,
      createdAt: like.createdAt,
    });
  } catch {
    // Silent non-blocking public telemetry failure
  }
}

export async function pushVisitorStatToFirestore(visit: VisitorStatEvent): Promise<void> {
  try {
    await setDoc(doc(db, 'visitorStats', visit.id), {
      visitorId: visit.visitorId,
      city: visit.city,
      country: visit.country,
      device: visit.device,
      page: visit.page,
      createdAt: visit.createdAt,
    });
  } catch {
    // Silent non-blocking public telemetry failure
  }
}

function toIsoTimestamp(value: unknown): string {
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : new Date().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
  }
  return new Date().toISOString();
}

function logFirestoreListenerError(
  error: unknown,
  operationType: OperationType,
  path: string
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Listener Warning:', JSON.stringify(errInfo));
}

export function subscribeAuthenticatedOrders(
  onOrdersUpdate: (orders: StoreOrder[]) => void
): Unsubscribe | null {
  if (!auth.currentUser) return null;
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const list: StoreOrder[] = [];
      snap.forEach((docSnap) => {
        const raw = docSnap.data() as Partial<StoreOrder>;
        list.push({
          ...raw,
          id: raw.id || docSnap.id,
          orderNumber: raw.orderNumber || docSnap.id,
          customerName: raw.customerName || '',
          phone: raw.phone || '',
          city: raw.city || '',
          address: raw.address || '',
          status: raw.status || 'قيد الانتظار',
          subtotal: Number(raw.subtotal) || 0,
          shippingFee: Number(raw.shippingFee) || 0,
          total: Number(raw.total) || 0,
          items: Array.isArray(raw.items) ? raw.items : [],
          createdAt: toIsoTimestamp(raw.createdAt),
          updatedAt: toIsoTimestamp(raw.updatedAt ?? raw.createdAt),
        } as StoreOrder);
      });
      onOrdersUpdate(list);
    },
    (error) => {
      logFirestoreListenerError(error, OperationType.LIST, 'orders');
    }
  );
}

export function subscribeAuthenticatedAnalytics(
  onVisitorsUpdate: (visitors: VisitorStatEvent[]) => void,
  onLikesUpdate: (likes: ProductLikeEvent[]) => void
): Unsubscribe | null {
  if (!auth.currentUser) return null;
  const unsubVisitors = onSnapshot(
    collection(db, 'visitorStats'),
    (snap) => {
      const list: VisitorStatEvent[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Partial<VisitorStatEvent>;
        list.push({
          id: docSnap.id,
          visitorId: d.visitorId || docSnap.id,
          city: d.city || 'غير محدد',
          country: d.country || 'غير محدد',
          device: d.device || 'desktop',
          page: d.page || '/',
          createdAt: toIsoTimestamp(d.createdAt),
        });
      });
      onVisitorsUpdate(list);
    },
    (error) => {
      logFirestoreListenerError(error, OperationType.LIST, 'visitorStats');
    }
  );
  const unsubLikes = onSnapshot(
    collection(db, 'productLikes'),
    (snap) => {
      const list: ProductLikeEvent[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Partial<ProductLikeEvent>;
        list.push({
          id: docSnap.id,
          productId: d.productId || '',
          visitorId: d.visitorId || '',
          createdAt: toIsoTimestamp(d.createdAt),
        });
      });
      onLikesUpdate(list);
    },
    (error) => {
      logFirestoreListenerError(error, OperationType.LIST, 'productLikes');
    }
  );
  return () => {
    unsubVisitors();
    unsubLikes();
  };
}
