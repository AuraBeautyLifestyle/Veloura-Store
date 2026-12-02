import fs from 'fs';
import path from 'path';
import { DEFAULT_STORE_PAYLOAD } from '../src/data/seedStore.ts';
import type {
  AdminMember,
  AdminRole,
  AuditLogEntry,
  CustomPage,
  GoogleSheetsConfig,
  NotificationChannelConfig,
  NotificationLogEntry,
  ProductLikeEvent,
  StoreDatabasePayload,
  StoreOrder,
  StoreProduct,
  StoreSettings,
  VisitorStatEvent,
} from '../src/types/store.ts';

export interface AuthStateRecord {
  passcodeHash: string | null;
  recoveryHash: string | null;
  setupCompleted: boolean;
  updatedAt: string;
}

export interface AdminSessionRecord {
  id: string;
  tokenHash: string;
  actor: string;
  email: string;
  role: AdminRole;
  createdAt: number;
  expiresAt: number;
  revoked?: boolean;
}

const DATA_FOLDER_NAME = 'data';
const UPLOADS_FOLDER_NAME = 'uploads';
const TMP_DATA_DIR = '/tmp/lilac-store-data';
const TMP_UPLOADS_DIR = '/tmp/lilac-store-uploads';

function canWriteDirectory(dirPath: string): boolean {
  try {
    fs.mkdirSync(dirPath, { recursive: true });
    const probe = path.join(dirPath, '.write-probe');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveWritableDir(localName: string, tmpFallback: string): string {
  if (process.env.VERCEL === '1') {
    fs.mkdirSync(tmpFallback, { recursive: true });
    return tmpFallback;
  }
  const localPath = path.resolve(process.cwd(), localName);
  if (canWriteDirectory(localPath)) {
    return localPath;
  }
  fs.mkdirSync(tmpFallback, { recursive: true });
  return tmpFallback;
}

export const DATA_DIR = resolveWritableDir(DATA_FOLDER_NAME, TMP_DATA_DIR);
export const UPLOADS_DIR = resolveWritableDir(UPLOADS_FOLDER_NAME, TMP_UPLOADS_DIR);

function readJsonFile<T>(filename: string, fallback: T): T {
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filePath)) {
      writeJsonFile(filename, fallback);
      return structuredClone(fallback);
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeJsonFile<T>(filename: string, data: T): void {
  const filePath = path.join(DATA_DIR, filename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export const storeDb = {
  getSettings(): StoreSettings {
    return readJsonFile('settings.json', DEFAULT_STORE_PAYLOAD.settings);
  },
  saveSettings(settings: StoreSettings): StoreSettings {
    const next = { ...settings, updatedAt: new Date().toISOString() };
    writeJsonFile('settings.json', next);
    return next;
  },

  getProducts(): StoreProduct[] {
    return readJsonFile('products.json', DEFAULT_STORE_PAYLOAD.products);
  },
  saveProducts(products: StoreProduct[]): StoreProduct[] {
    writeJsonFile('products.json', products);
    return products;
  },

  getOrders(): StoreOrder[] {
    return readJsonFile('orders.json', DEFAULT_STORE_PAYLOAD.orders);
  },
  saveOrders(orders: StoreOrder[]): StoreOrder[] {
    writeJsonFile('orders.json', orders);
    return orders;
  },

  getLikes(): ProductLikeEvent[] {
    return readJsonFile('likes.json', DEFAULT_STORE_PAYLOAD.likes);
  },
  saveLikes(likes: ProductLikeEvent[]): ProductLikeEvent[] {
    writeJsonFile('likes.json', likes);
    return likes;
  },

  getVisitors(): VisitorStatEvent[] {
    return readJsonFile('visitors.json', DEFAULT_STORE_PAYLOAD.visitors);
  },
  saveVisitors(visitors: VisitorStatEvent[]): VisitorStatEvent[] {
    const trimmed = visitors.slice(-5000);
    writeJsonFile('visitors.json', trimmed);
    return trimmed;
  },

  getCustomPages(): CustomPage[] {
    return readJsonFile('customPages.json', DEFAULT_STORE_PAYLOAD.customPages);
  },
  saveCustomPages(pages: CustomPage[]): CustomPage[] {
    writeJsonFile('customPages.json', pages);
    return pages;
  },

  getNotifications(): NotificationChannelConfig[] {
    return readJsonFile('notifications.json', DEFAULT_STORE_PAYLOAD.notifications);
  },
  saveNotifications(channels: NotificationChannelConfig[]): NotificationChannelConfig[] {
    writeJsonFile('notifications.json', channels);
    return channels;
  },

  getNotificationLogs(): NotificationLogEntry[] {
    return readJsonFile('notificationLogs.json', DEFAULT_STORE_PAYLOAD.notificationLogs);
  },
  appendNotificationLog(entry: NotificationLogEntry): NotificationLogEntry[] {
    const current = this.getNotificationLogs();
    const next = [entry, ...current].slice(0, 200);
    writeJsonFile('notificationLogs.json', next);
    return next;
  },

  getSheetsConfig(): GoogleSheetsConfig {
    return readJsonFile('sheetsConfig.json', DEFAULT_STORE_PAYLOAD.sheetsConfig);
  },
  saveSheetsConfig(cfg: GoogleSheetsConfig): GoogleSheetsConfig {
    writeJsonFile('sheetsConfig.json', cfg);
    return cfg;
  },

  getAdmins(): AdminMember[] {
    return readJsonFile('admins.json', DEFAULT_STORE_PAYLOAD.admins);
  },
  saveAdmins(admins: AdminMember[]): AdminMember[] {
    writeJsonFile('admins.json', admins);
    return admins;
  },

  getAuditLogs(): AuditLogEntry[] {
    return readJsonFile('auditLogs.json', DEFAULT_STORE_PAYLOAD.auditLogs);
  },
  appendAuditLog(actor: string, role: AdminRole, action: string, details: string): AuditLogEntry {
    const entry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      actor,
      role,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    const current = this.getAuditLogs();
    const next = [entry, ...current].slice(0, 500);
    writeJsonFile('auditLogs.json', next);
    return entry;
  },

  getAuthState(): AuthStateRecord {
    return readJsonFile<AuthStateRecord>('authState.json', {
      passcodeHash: null,
      recoveryHash: null,
      setupCompleted: false,
      updatedAt: new Date().toISOString(),
    });
  },
  saveAuthState(state: AuthStateRecord): AuthStateRecord {
    const next = { ...state, updatedAt: new Date().toISOString() };
    writeJsonFile('authState.json', next);
    return next;
  },

  getAdminSessions(): AdminSessionRecord[] {
    const raw = readJsonFile<AdminSessionRecord[]>('adminSessions.json', []);
    const now = Date.now();
    return Array.isArray(raw) ? raw.filter((s) => s && typeof s.expiresAt === 'number' && s.expiresAt > now) : [];
  },
  saveAdminSessions(sessions: AdminSessionRecord[]): AdminSessionRecord[] {
    const now = Date.now();
    const active = sessions.filter((s) => s && typeof s.expiresAt === 'number' && s.expiresAt > now).slice(-50);
    writeJsonFile('adminSessions.json', active);
    return active;
  },

  exportAll(): StoreDatabasePayload & { uploadedAssets: Record<string, string> } {
    const uploadedAssets: Record<string, string> = {};
    try {
      for (const name of fs.readdirSync(UPLOADS_DIR)) {
        const fullPath = path.resolve(UPLOADS_DIR, name);
        if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) continue;
        const stat = fs.statSync(fullPath);
        if (stat.isFile() && stat.size <= 5 * 1024 * 1024) {
          uploadedAssets[name] = fs.readFileSync(fullPath).toString('base64');
        }
      }
    } catch {
      // Ignore empty uploads folder
    }

    return {
      settings: this.getSettings(),
      products: this.getProducts(),
      orders: this.getOrders(),
      likes: this.getLikes(),
      visitors: this.getVisitors(),
      customPages: this.getCustomPages(),
      notifications: this.getNotifications(),
      notificationLogs: this.getNotificationLogs(),
      sheetsConfig: this.getSheetsConfig(),
      admins: this.getAdmins(),
      auditLogs: this.getAuditLogs(),
      uploadedAssets,
    };
  },
};

export function saveUploadedImageBase64(
  dataUrl: string,
  requestedName: string
): { url: string; filename: string } {
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('صيغة الصورة غير مدعومة. المسموح: PNG, JPG, WEBP, AVIF, SVG, ICO.');
  }

  const mime = match[1].toLowerCase();
  const base64Body = match[2];
  let buffer = Buffer.from(base64Body, 'base64');

  if (buffer.byteLength === 0 || buffer.byteLength > 6 * 1024 * 1024) {
    throw new Error('حجم الصورة يجب ألا يتجاوز 6 ميغابايت.');
  }

  if (mime === 'image/svg+xml') {
    let svgText = buffer.toString('utf8');
    if (!/<svg[\s>]/i.test(svgText)) {
      throw new Error('محتوى الملف لا يطابق صورة SVG صالحة.');
    }
    svgText = svgText
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
    buffer = Buffer.from(svgText, 'utf8');
  } else {
    // Verify magic bytes for core raster formats
    const isPng =
      buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
    const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    const isAvif = buffer.subarray(4, 12).toString('ascii').includes('ftyp');
    const isIco = buffer[0] === 0x00 && buffer[1] === 0x00 && buffer[2] === 0x01 && buffer[3] === 0x00;

    if (!isPng && !isJpg && !isWebp && !isAvif && !isIco) {
      throw new Error('محتوى الملف لا يطابق صورة صالحة.');
    }
  }

  const extMap: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/avif': 'avif',
    'image/svg+xml': 'svg',
    'image/x-icon': 'ico',
    'image/vnd.microsoft.icon': 'ico',
  };
  const ext = extMap[mime] || 'png';

  const safeBase = path
    .basename(requestedName || 'upload')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 48) || 'asset';

  const filename = `${safeBase}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);

  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('مسار حفظ غير صالح.');
  }

  fs.writeFileSync(targetPath, buffer);
  return { url: `/uploads/${filename}`, filename };
}

export function resolveSafeUploadPath(requestedFilename: string): string | null {
  const cleanName = path.basename(requestedFilename || '');
  if (!/^[a-zA-Z0-9_.\-]+$/.test(cleanName)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, cleanName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}
