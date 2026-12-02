import { Save, Trash2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminFetch } from '../../lib/adminFetch';
import { pushSettingsToFirestore } from '../../lib/firebase';
import type { StoreSettings } from '../../types/store';
import { uploadImageToServer, type AdminDashboardState } from './adminTypes';

export function TabStoreSettings({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [draft, setDraft] = useState<StoreSettings>(data.settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logoUrl' | 'faviconUrl' | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(data.settings);
  }, [data.settings]);

  const buildGeneralSettingsPayload = (source: StoreSettings): Partial<StoreSettings> => ({
    storeName: source.storeName,
    tagline: source.tagline,
    logoUrl: source.logoUrl,
    faviconUrl: source.faviconUrl,
    currency: source.currency,
    freeShippingThreshold: source.freeShippingThreshold,
    shippingFee: source.shippingFee,
    trackInventory: source.trackInventory,
    acceptOrders: source.acceptOrders,
    announcementText: source.announcementText,
    footerText: source.footerText,
    contactPhone: source.contactPhone,
    contactWhatsapp: source.contactWhatsapp,
    contactEmail: source.contactEmail,
    contactCity: source.contactCity,
    socialInstagram: source.socialInstagram,
    socialTikTok: source.socialTikTok,
    socialFacebook: source.socialFacebook,
    policies: source.policies,
  });

  const persistPartial = async (patch: Partial<StoreSettings>, successMsg: string) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok || !json.settings) {
        throw new Error(json.error || 'تعذر حفظ الإعدادات على الخادم.');
      }
      onUpdate({ settings: json.settings });
      void pushSettingsToFirestore(json.settings).catch(() => undefined);
      setNotice({ type: 'ok', text: successMsg });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل حفظ الإعدادات.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    await persistPartial(
      buildGeneralSettingsPayload(draft),
      'تم حفظ إعدادات المتجر والشعار والسياسات وتطبيقها فوراً على المتجر.'
    );
  };

  const handleUploadAsset = async (field: 'logoUrl' | 'faviconUrl', file: File) => {
    setUploadingField(field);
    setNotice(null);
    try {
      const url = await uploadImageToServer(file);
      const nextDraft = { ...draft, [field]: url };
      setDraft(nextDraft);
      await persistPartial(
        { [field]: url },
        field === 'logoUrl'
          ? 'تم رفع شعار المتجر وحفظه فوراً في المتجر!'
          : 'تم رفع أيقونة المتصفح وحفظها بنجاح!'
      );
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر رفع الصورة.',
      });
    } finally {
      setUploadingField(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5DDD0] bg-white p-4">
        <div>
          <h2 className="font-heading text-sm font-bold">الإعدادات العامة والسياسات القانونية</h2>
          <p className="text-xs text-[#6C645B]">اسم المتجر، الشعار، الشحن، التواصل، والسياسات الخمس.</p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات'}
        </button>
      </div>

      {notice && (
        <div
          className={`border px-4 py-2.5 text-xs font-semibold ${
            notice.type === 'err'
              ? 'border-red-300 bg-red-50 text-red-700'
              : 'border-[#D8C29E] bg-[#F4EBD9] text-[#1E1C1A]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Brand, Logo & Favicon */}
      <div className="grid grid-cols-1 gap-5 border border-[#E5DDD0] bg-white p-5 text-xs sm:grid-cols-2">
        <div>
          <label className="mb-1 block font-semibold">اسم المتجر</label>
          <input
            type="text"
            value={draft.storeName}
            onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">الشعار التسويقي (Tagline)</label>
          <input
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>

        {/* Logo URL + Upload + Preview */}
        <div className="space-y-2">
          <label className="block font-semibold">رابط / رفع شعار المتجر (Logo PNG / SVG / WEBP)</label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              placeholder="https://... أو ارفعي صورة"
              value={draft.logoUrl}
              onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
              className="flex-1 border border-[#E5DDD0] px-3 py-2 text-left"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 font-semibold hover:bg-[#F3ECE0]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingField === 'logoUrl' ? 'جاري الرفع...' : 'رفع Logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/avif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleUploadAsset('logoUrl', f);
                }}
              />
            </label>
          </div>
          {draft.logoUrl && (
            <div className="flex items-center justify-between border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2">
              <img
                src={draft.logoUrl}
                alt="معاينة الشعار"
                referrerPolicy="no-referrer"
                className="h-9 max-w-[160px] object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, logoUrl: '' });
                  void persistPartial({ logoUrl: '' }, 'تمت إزالة الشعار والعودة للاسم النصي.');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                إزالة الشعار
              </button>
            </div>
          )}
        </div>

        {/* Favicon URL + Upload + Preview */}
        <div className="space-y-2">
          <label className="block font-semibold">أيقونة المتصفح (Favicon)</label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              placeholder="https://... أو ارفعي أيقونة"
              value={draft.faviconUrl}
              onChange={(e) => setDraft({ ...draft, faviconUrl: e.target.value })}
              className="flex-1 border border-[#E5DDD0] px-3 py-2 text-left"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 font-semibold hover:bg-[#F3ECE0]">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadingField === 'faviconUrl' ? 'جاري الرفع...' : 'رفع Favicon'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleUploadAsset('faviconUrl', f);
                }}
              />
            </label>
          </div>
          {draft.faviconUrl && (
            <div className="flex items-center justify-between border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2">
              <img
                src={draft.faviconUrl}
                alt="معاينة الأيقونة"
                referrerPolicy="no-referrer"
                className="h-7 w-7 object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...draft, faviconUrl: '' });
                  void persistPartial({ faviconUrl: '' }, 'تمت إزالة أيقونة المتصفح.');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                إزالة
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Shipping, Currency & Operational Toggles */}
      <div className="grid grid-cols-1 gap-4 border border-[#E5DDD0] bg-white p-5 text-xs sm:grid-cols-3">
        <div>
          <label className="mb-1 block font-semibold">العملة المعروضة</label>
          <input
            type="text"
            value={draft.currency}
            onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">حد الشحن المجاني (DH)</label>
          <input
            type="number"
            value={draft.freeShippingThreshold}
            onChange={(e) =>
              setDraft({ ...draft, freeShippingThreshold: Number(e.target.value) })
            }
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">رسوم الشحن الافتراضية (DH)</label>
          <input
            type="number"
            value={draft.shippingFee}
            onChange={(e) => setDraft({ ...draft, shippingFee: Number(e.target.value) })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block font-semibold">نص الشريط الإعلاني العلوي</label>
          <input
            type="text"
            value={draft.announcementText}
            onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div className="flex flex-wrap gap-6 sm:col-span-3 pt-1">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.trackInventory}
              onChange={(e) => setDraft({ ...draft, trackInventory: e.target.checked })}
            />
            تفعيل تتبع المخزون التلقائي
          </label>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.acceptOrders}
              onChange={(e) => setDraft({ ...draft, acceptOrders: e.target.checked })}
            />
            قبول الطلبات من المتجر
          </label>
        </div>
      </div>

      {/* Contact, Socials & Footer */}
      <div className="grid grid-cols-1 gap-4 border border-[#E5DDD0] bg-white p-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block font-semibold">الهاتف</label>
          <input
            type="text"
            dir="ltr"
            value={draft.contactPhone}
            onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">واتساب</label>
          <input
            type="text"
            dir="ltr"
            value={draft.contactWhatsapp}
            onChange={(e) => setDraft({ ...draft, contactWhatsapp: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">البريد الإلكتروني</label>
          <input
            type="email"
            dir="ltr"
            value={draft.contactEmail}
            onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">المدينة</label>
          <input
            type="text"
            value={draft.contactCity}
            onChange={(e) => setDraft({ ...draft, contactCity: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">إنستغرام</label>
          <input
            type="url"
            dir="ltr"
            value={draft.socialInstagram}
            onChange={(e) => setDraft({ ...draft, socialInstagram: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">تيك توك</label>
          <input
            type="url"
            dir="ltr"
            value={draft.socialTikTok}
            onChange={(e) => setDraft({ ...draft, socialTikTok: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">فيسبوك</label>
          <input
            type="url"
            dir="ltr"
            value={draft.socialFacebook}
            onChange={(e) => setDraft({ ...draft, socialFacebook: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2 text-left"
          />
        </div>
        <div>
          <label className="mb-1 block font-semibold">نص التذييل (Footer)</label>
          <input
            type="text"
            value={draft.footerText}
            onChange={(e) => setDraft({ ...draft, footerText: e.target.value })}
            className="w-full border border-[#E5DDD0] px-3 py-2"
          />
        </div>
      </div>

      {/* 5 Policies Editors */}
      <div className="space-y-4 border border-[#E5DDD0] bg-white p-5 text-xs">
        <h3 className="font-heading text-sm font-bold">نصوص الصفحات التعريفية والسياسات الخمس</h3>
        {(
          [
            { key: 'about', label: '1. من نحن (/about)' },
            { key: 'shipping', label: '2. سياسة الشحن والتوصيل (/shipping)' },
            { key: 'returns', label: '3. سياسة الاسترجاع والاستبدال (/returns)' },
            { key: 'privacy', label: '4. سياسة الخصوصية (/privacy)' },
            { key: 'terms', label: '5. الشروط والأحكام (/terms)' },
          ] as const
        ).map((item) => (
          <div key={item.key}>
            <label className="mb-1 block font-semibold">{item.label}</label>
            <textarea
              rows={3}
              value={draft.policies[item.key]}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  policies: { ...draft.policies, [item.key]: e.target.value },
                })
              }
              className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
