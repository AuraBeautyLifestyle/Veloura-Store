export type AdminRole = 'super_admin' | 'manager' | 'editor';

export const ORDER_STATUSES = [
  'قيد الانتظار',
  'تم الاتصال',
  'لم يرد',
  'طلب مكرر',
  'تم التأكيد',
  'قيد التحضير',
  'تم الشحن',
  'قيد التوصيل',
  'وصل للمدينة',
  'تم التسليم',
  'تأجيل الموعد',
  'رفض الاستلام',
  'ملغى من العميلة',
  'مرتجع',
  'مسترد',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRODUCT_CATEGORIES = [
  'الكل',
  'المكملات الغذائية',
  'العناية بالوجه',
  'تنظيف البشرة',
  'ترطيب البشرة',
  'السيرومات',
  'واقي الشمس',
  'العناية بالجسم',
  'العناية بالشعر',
  'مجموعات العناية',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const ARABIC_FONTS = [
  { id: 'IBM Plex Sans Arabic', label: 'IBM Plex Sans Arabic', category: 'هندسي أنيق' },
  { id: 'Readex Pro', label: 'Readex Pro', category: 'عصري واضح' },
  { id: 'Alexandria', label: 'Alexandria', category: 'عناوين فاخرة' },
  { id: 'Tajawal', label: 'Tajawal', category: 'انسيابي ناعم' },
  { id: 'Almarai', label: 'Almarai', category: 'تحريري متوازن' },
  { id: 'Rubik', label: 'Rubik', category: 'هندسي دائري' },
  { id: 'Noto Kufi Arabic', label: 'Noto Kufi Arabic', category: 'كوفي حديث' },
  { id: 'Noto Sans Arabic', label: 'Noto Sans Arabic', category: 'قراءة مريحة' },
  { id: 'Cairo', label: 'Cairo', category: 'كلاسيكي عصري' },
  { id: 'Amiri', label: 'Amiri', category: 'تراثي فاخر' },
] as const;

export const FONT_PAIRINGS = [
  {
    id: 'western-elegance',
    name: 'الأناقة الغربية (الافتراضي)',
    headingFont: 'IBM Plex Sans Arabic',
    bodyFont: 'Readex Pro',
  },
  {
    id: 'marrakech-editorial',
    name: 'دار مراكش الفاخرة',
    headingFont: 'Amiri',
    bodyFont: 'Readex Pro',
  },
  {
    id: 'modern-atelier',
    name: 'أتيليه الإسكندرية العصري',
    headingFont: 'Alexandria',
    bodyFont: 'Tajawal',
  },
  {
    id: 'clean-kufi',
    name: 'الخط الكوفي المتوازن',
    headingFont: 'Noto Kufi Arabic',
    bodyFont: 'Noto Sans Arabic',
  },
  {
    id: 'maison-cairo',
    name: 'دار القاهرة النقية',
    headingFont: 'Cairo',
    bodyFont: 'Almarai',
  },
] as const;

export const PAGE_SECTION_TYPES = [
  'hero',
  'brand_hero',
  'offers',
  'supplements_showcase',
  'product_spotlight',
  'banner',
  'announcement',
  'trending_bento',
  'carousel',
  'grid',
  'care_collections',
  'quick_buy',
  'brands_bar',
  'catalog',
  'journal',
  'instagram_strip',
  'list',
  'category_spotlight',
  'features_icons',
  'text_image',
  'heading',
  'richtext',
  'image',
  'cta',
  'testimonials',
  'video',
  'faq',
  'divider',
] as const;

export type PageSectionType = (typeof PAGE_SECTION_TYPES)[number];

export interface PageSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  image?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  productId?: string;
  category?: string;
  badge?: string;
  tag?: string;
  offerPrice?: number;
  originalPrice?: number;
  icon?: string;
  rating?: number;
  author?: string;
  city?: string;
}

export interface PageSection {
  id: string;
  type: PageSectionType;
  visible: boolean;
  title: string;
  subtitle?: string;
  body?: string;
  image?: string;
  secondaryImage?: string;
  videoUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  productId?: string;
  category?: string;
  backgroundTone?: 'white' | 'champagne' | 'sand' | 'dark';
  align?: 'right' | 'center';
  items?: PageSectionItem[];
}

export type PdpBlockId =
  | 'gallery'
  | 'header'
  | 'price_stock'
  | 'actions'
  | 'shipping_box'
  | 'benefits'
  | 'ingredients'
  | 'how_to_use'
  | 'skin_type'
  | 'related_products';

export interface PdpBlockConfig {
  id: PdpBlockId;
  label: string;
  visible: boolean;
}

export interface CustomPage {
  id: string;
  slug: string;
  title: string;
  metaDescription: string;
  published: boolean;
  sections: PageSection[];
  updatedAt: string;
}

export interface StoreProduct {
  id: string;
  name: string;
  brand: string;
  category: Exclude<ProductCategory, 'الكل'>;
  price: number;
  compareAtPrice?: number;
  stock: number;
  rating: number;
  reviewCount: number;
  visible: boolean;
  featured: boolean;
  showOnHome: boolean;
  image: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  benefits: string[];
  ingredients: string[];
  howToUse: string;
  skinType: string;
  sizeLabel: string;
  relatedIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface StoreOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  items: OrderItem[];
  source?: 'storefront' | 'admin' | 'sheets';
  createdAt: string;
  updatedAt: string;
}

export interface ProductLikeEvent {
  id: string;
  productId: string;
  visitorId: string;
  createdAt: string;
}

export interface VisitorStatEvent {
  id: string;
  visitorId: string;
  city: string;
  country: string;
  device: 'desktop' | 'mobile' | 'tablet';
  page: string;
  createdAt: string;
}

export type NotificationChannelType =
  | 'ntfy'
  | 'telegram'
  | 'discord'
  | 'callmebot'
  | 'meta_whatsapp'
  | 'ultramsg'
  | 'twilio';

export interface NotificationChannelConfig {
  id: string;
  type: NotificationChannelType;
  label: string;
  enabled: boolean;
  config: Record<string, string>;
}

export interface NotificationLogEntry {
  id: string;
  channelId: string;
  channelType: NotificationChannelType;
  channelLabel: string;
  event: string;
  success: boolean;
  message: string;
  createdAt: string;
}

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  appsScriptUrl: string;
  autoSyncEnabled: boolean;
  syncIntervalSeconds: number;
  lastSyncedAt?: string;
  lastSyncStatus?: string;
}

export interface StoreLegalPolicies {
  about: string;
  shipping: string;
  returns: string;
  privacy: string;
  terms: string;
  faq: { q: string; a: string }[];
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  currency: string;
  freeShippingThreshold: number;
  shippingFee: number;
  trackInventory: boolean;
  acceptOrders: boolean;
  headingFont: string;
  bodyFont: string;
  baseFontSize: number;
  buttonColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  announcementText: string;
  footerText: string;
  contactPhone: string;
  contactWhatsapp: string;
  contactEmail: string;
  contactCity: string;
  socialInstagram: string;
  socialTikTok: string;
  socialFacebook: string;
  policies: StoreLegalPolicies;
  pdpLayout: PdpBlockConfig[];
  homeDraftSections: PageSection[];
  homePublishedSections: PageSection[];
  updatedAt: string;
}

export interface AdminMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: AdminRole;
  action: string;
  details: string;
  createdAt: string;
}

export interface StoreDatabasePayload {
  settings: StoreSettings;
  products: StoreProduct[];
  orders: StoreOrder[];
  likes: ProductLikeEvent[];
  visitors: VisitorStatEvent[];
  customPages: CustomPage[];
  notifications: NotificationChannelConfig[];
  notificationLogs: NotificationLogEntry[];
  sheetsConfig: GoogleSheetsConfig;
  admins: AdminMember[];
  auditLogs: AuditLogEntry[];
}
