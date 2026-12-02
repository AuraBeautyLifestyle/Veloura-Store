import { adminFetch } from '../../lib/adminFetch';
import type {
  AdminMember,
  AdminRole,
  AuditLogEntry,
  CustomPage,
  GoogleSheetsConfig,
  NotificationChannelConfig,
  NotificationLogEntry,
  ProductLikeEvent,
  StoreOrder,
  StoreProduct,
  StoreSettings,
  VisitorStatEvent,
} from '../../types/store';

export type AdminTabId =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'customers'
  | 'theme'
  | 'builder'
  | 'notifications'
  | 'settings'
  | 'security';

export interface AdminDashboardState {
  role: AdminRole;
  settings: StoreSettings;
  products: StoreProduct[];
  orders: StoreOrder[];
  likes: ProductLikeEvent[];
  visitors: VisitorStatEvent[];
  customPages: CustomPage[];
  notifications: NotificationChannelConfig[];
  notificationLogs: NotificationLogEntry[];
  sheetsConfig: GoogleSheetsConfig | null;
  admins: AdminMember[];
  auditLogs: AuditLogEntry[];
}

export const ADMIN_TABS: Array<{
  id: AdminTabId;
  label: string;
  roles: AdminRole[];
}> = [
  { id: 'dashboard', label: 'لوحة المؤشرات', roles: ['super_admin', 'manager', 'editor'] },
  { id: 'orders', label: 'إدارة الطلبات', roles: ['super_admin', 'manager'] },
  { id: 'products', label: 'إدارة المنتجات', roles: ['super_admin', 'manager'] },
  { id: 'customers', label: 'إدارة العملاء', roles: ['super_admin', 'manager'] },
  { id: 'theme', label: 'التصاميم والخطوط', roles: ['super_admin', 'editor'] },
  { id: 'builder', label: 'باني الصفحات', roles: ['super_admin', 'editor'] },
  { id: 'notifications', label: 'التنبيهات وGoogle Sheets', roles: ['super_admin', 'manager'] },
  { id: 'settings', label: 'إعدادات المتجر', roles: ['super_admin', 'editor'] },
  { id: 'security', label: 'الأمان والنسخ الاحتياطي', roles: ['super_admin'] },
];

export const ORDER_STATUS_BADGE_MAP: Record<string, string> = {
  'قيد الانتظار': 'bg-amber-50 text-amber-800 border-amber-300',
  'تم الاتصال': 'bg-sky-50 text-sky-800 border-sky-300',
  'لم يرد': 'bg-orange-50 text-orange-800 border-orange-300',
  'طلب مكرر': 'bg-neutral-100 text-neutral-700 border-neutral-300',
  'تم التأكيد': 'bg-emerald-50 text-emerald-800 border-emerald-300',
  'قيد التحضير': 'bg-indigo-50 text-indigo-800 border-indigo-300',
  'تم الشحن': 'bg-cyan-50 text-cyan-800 border-cyan-300',
  'قيد التوصيل': 'bg-blue-50 text-blue-800 border-blue-300',
  'وصل للمدينة': 'bg-teal-50 text-teal-800 border-teal-300',
  'تم التسليم': 'bg-green-100 text-green-900 border-green-400',
  'تأجيل الموعد': 'bg-yellow-50 text-yellow-800 border-yellow-300',
  'رفض الاستلام': 'bg-red-50 text-red-700 border-red-300',
  'ملغى من العميلة': 'bg-rose-50 text-rose-700 border-rose-300',
  'مرتجع': 'bg-red-100 text-red-900 border-red-400',
  'مسترد': 'bg-stone-100 text-stone-800 border-stone-300',
};

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('تعذر قراءة الملف المحدد.'));
    reader.readAsDataURL(file);
  });
}

async function maybeCompressRasterImage(file: File): Promise<string> {
  const rawDataUrl = await readFileAsDataUrl(file);
  const isSvgOrIcon =
    file.type === 'image/svg+xml' ||
    file.type.includes('icon') ||
    file.name.toLowerCase().endsWith('.svg') ||
    file.name.toLowerCase().endsWith('.ico');
  if (isSvgOrIcon || file.size <= 1.2 * 1024 * 1024) {
    return rawDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outMime, 0.86);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export async function uploadImageToServer(file: File): Promise<string> {
  const dataUrl = await maybeCompressRasterImage(file);
  const res = await adminFetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataUrl, filename: file.name }),
  });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'فشل رفع الصورة إلى الخادم.');
  }
  return data.url;
}
