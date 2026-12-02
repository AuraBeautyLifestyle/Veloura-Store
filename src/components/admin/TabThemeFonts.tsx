import { Monitor, Save, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { adminFetch } from '../../lib/adminFetch';
import { pushSettingsToFirestore } from '../../lib/firebase';
import { ARABIC_FONTS, FONT_PAIRINGS, type StoreSettings } from '../../types/store';
import type { AdminDashboardState } from './adminTypes';

export function TabThemeFonts({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [draft, setDraft] = useState<StoreSettings>(data.settings);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(data.settings);
  }, [data.settings]);

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headingFont: draft.headingFont,
          bodyFont: draft.bodyFont,
          baseFontSize: draft.baseFontSize,
          buttonColor: draft.buttonColor,
          accentColor: draft.accentColor,
          backgroundColor: draft.backgroundColor,
          surfaceColor: draft.surfaceColor,
        }),
      });
      const json = (await res.json()) as { settings?: StoreSettings };
      if (res.ok && json.settings) {
        onUpdate({ settings: json.settings });
        void pushSettingsToFirestore(json.settings).catch(() => undefined);
        setNotice('تم حفظ التصميم والخطوط وتطبيقها على المتجر.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Controls */}
      <div className="space-y-5 border border-[#E5DDD0] bg-white p-5 lg:col-span-5">
        <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
          <h2 className="font-heading text-sm font-bold">إعدادات الهوية البصرية والخطوط</h2>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 bg-[#1E1C1A] px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>

        {notice && (
          <div className="border border-[#D8C29E] bg-[#F4EBD9] px-3 py-2 text-xs font-medium">
            {notice}
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-bold">أزواج خطوط جاهزة (الأناقة الغربية)</p>
          <div className="space-y-2">
            {FONT_PAIRINGS.map((pair) => {
              const active =
                draft.headingFont === pair.headingFont && draft.bodyFont === pair.bodyFont;
              return (
                <button
                  key={pair.id}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      headingFont: pair.headingFont,
                      bodyFont: pair.bodyFont,
                    })
                  }
                  className={`flex w-full items-center justify-between border px-3 py-2 text-right text-xs ${
                    active ? 'border-[#1E1C1A] bg-[#F4EBD9] font-bold' : 'border-[#E5DDD0] bg-[#FAF6EE]'
                  }`}
                >
                  <span>{pair.name}</span>
                  <span className="text-[11px] text-[#6C645B]" dir="ltr">
                    {pair.headingFont} / {pair.bodyFont}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold">خط العناوين (10 خطوط عربية)</label>
            <select
              value={draft.headingFont}
              onChange={(e) => setDraft({ ...draft, headingFont: e.target.value })}
              className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2"
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.category})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">خط النصوص والفقرات</label>
            <select
              value={draft.bodyFont}
              onChange={(e) => setDraft({ ...draft, bodyFont: e.target.value })}
              className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2"
            >
              {ARABIC_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.category})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs">
          <div className="mb-1 flex justify-between font-semibold">
            <span>حجم الخط الأساسي</span>
            <span className="tabular-nums-dh">{draft.baseFontSize} px</span>
          </div>
          <input
            type="range"
            min={14}
            max={19}
            step={1}
            value={draft.baseFontSize}
            onChange={(e) => setDraft({ ...draft, baseFontSize: Number(e.target.value) })}
            className="w-full accent-[#8B6E43]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold">لون الأزرار الرئيسي</label>
            <div className="flex items-center gap-2 border border-[#E5DDD0] p-1.5">
              <input
                type="color"
                value={draft.buttonColor}
                onChange={(e) => setDraft({ ...draft, buttonColor: e.target.value })}
                className="h-7 w-9 cursor-pointer border-0 bg-transparent"
              />
              <span dir="ltr" className="font-mono text-[11px]">
                {draft.buttonColor}
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">اللون التفاعلي الذهبي</label>
            <div className="flex items-center gap-2 border border-[#E5DDD0] p-1.5">
              <input
                type="color"
                value={draft.accentColor}
                onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                className="h-7 w-9 cursor-pointer border-0 bg-transparent"
              />
              <span dir="ltr" className="font-mono text-[11px]">
                {draft.accentColor}
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">لون خلفية المتجر</label>
            <div className="flex items-center gap-2 border border-[#E5DDD0] p-1.5">
              <input
                type="color"
                value={draft.backgroundColor}
                onChange={(e) => setDraft({ ...draft, backgroundColor: e.target.value })}
                className="h-7 w-9 cursor-pointer border-0 bg-transparent"
              />
              <span dir="ltr" className="font-mono text-[11px]">
                {draft.backgroundColor}
              </span>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">لون الأسطح الشامبانيا</label>
            <div className="flex items-center gap-2 border border-[#E5DDD0] p-1.5">
              <input
                type="color"
                value={draft.surfaceColor}
                onChange={(e) => setDraft({ ...draft, surfaceColor: e.target.value })}
                className="h-7 w-9 cursor-pointer border-0 bg-transparent"
              />
              <span dir="ltr" className="font-mono text-[11px]">
                {draft.surfaceColor}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Preview */}
      <div className="border border-[#E5DDD0] bg-white p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between border-b border-[#E5DDD0] pb-3">
          <h2 className="font-heading text-sm font-bold">معاينة حية للخطوط والألوان</h2>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`inline-flex items-center gap-1 border px-3 py-1 text-xs ${
                previewMode === 'desktop' ? 'bg-[#1E1C1A] text-white' : 'bg-[#FAF6EE]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              كمبيوتر
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`inline-flex items-center gap-1 border px-3 py-1 text-xs ${
                previewMode === 'mobile' ? 'bg-[#1E1C1A] text-white' : 'bg-[#FAF6EE]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              جوال
            </button>
          </div>
        </div>

        <div
          className={`mx-auto border border-[#E5DDD0] p-6 transition-all ${
            previewMode === 'mobile' ? 'max-w-[360px]' : 'w-full'
          }`}
          style={{
            backgroundColor: draft.backgroundColor,
            fontFamily: `'${draft.bodyFont}', sans-serif`,
            fontSize: `${draft.baseFontSize}px`,
          }}
        >
          <div
            className="border border-[#E5DDD0] p-6"
            style={{ backgroundColor: draft.surfaceColor }}
          >
            <p className="text-xs font-semibold" style={{ color: draft.accentColor }}>
              {draft.storeName} · {draft.tagline}
            </p>
            <h3
              className="mt-2 text-2xl font-bold leading-snug text-[#1E1C1A]"
              style={{ fontFamily: `'${draft.headingFont}', sans-serif` }}
            >
              سيروم الإشراقة الذهبي بزيت الأركان البكر
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6C645B]">
              تركيبة مغربية غنية بالفيتامين E وزهر النارنج تمنح بشرتك نعومة حريرية وترطيباً يدوم
              طوال اليوم مع خدمة الدفع عند الاستلام.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="tabular-nums-dh text-xl font-bold text-[#1E1C1A]">
                249 {draft.currency}
              </span>
              <button
                type="button"
                className="px-6 py-2.5 text-xs font-semibold text-white"
                style={{ backgroundColor: draft.buttonColor }}
              >
                أضيفي إلى السلة الآن
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
