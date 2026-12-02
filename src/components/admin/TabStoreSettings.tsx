import { Save, Upload } from 'lucide-react';
import { useState } from 'react';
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
  const [notice, setNotice] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const json = (await res.json()) as { settings?: StoreSettings };
      if (res.ok && json.settings) {
        onUpdate({ settings: json.settings });
        void pushSettingsToFirestore(json.settings).catch(() => undefined);
        setNotice('تم حفظ إعدادات المتجر والسياسات بنجاح.');
      }
    } finally {
      setSaving(false);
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
          className="inline-flex items-center gap-2 bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'جاري الحفظ...' : 'حفظ جميع الإعدادات'}
        </button>
      </div>

      {notice && (
        <div className="border border-[#D8C29E] bg-[#F4EBD9] px-4 py-2.5 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* Brand, Logo & Favicon */}
      <div className="grid grid-cols-1 gap-4 border border-[#E5DDD0] bg-white p-5 text-xs sm:grid-cols-2">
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
        <div>
          <label className="mb-1 block font-semibold">رابط/رفع شعار المتجر (Logo PNG)</label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={draft.logoUrl}
              onChange={(e) => setDraft({ ...draft, logoUrl: e.target.value })}
              className="flex-1 border border-[#E5DDD0] px-3 py-2 text-left"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 font-semibold">
              <Upload className="h-3.5 w-3.5" />
              رفع Logo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await uploadImageToServer(f);
                    setDraft({ ...draft, logoUrl: url });
                  }
                }}
              />
            </label>
          </div>
        </div>
        <div>
          <label className="mb-1 block font-semibold">أيقونة المتصفح (Favicon)</label>
          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              value={draft.faviconUrl}
              onChange={(e) => setDraft({ ...draft, faviconUrl: e.target.value })}
              className="flex-1 border border-[#E5DDD0] px-3 py-2 text-left"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 font-semibold">
              <Upload className="h-3.5 w-3.5" />
              رفع Favicon
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await uploadImageToServer(f);
                    setDraft({ ...draft, faviconUrl: url });
                  }
                }}
              />
            </label>
          </div>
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
