import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { pushCustomPageToFirestore, pushSettingsToFirestore } from '../../lib/firebase';
import {
  PAGE_SECTION_TYPES,
  PRODUCT_CATEGORIES,
  type CustomPage,
  type PageSection,
  type PageSectionType,
  type StoreSettings,
} from '../../types/store';
import { PageSectionRenderer } from '../store/PageSectionRenderer';
import { uploadImageToServer, type AdminDashboardState } from './adminTypes';

const SECTION_LABELS: Record<PageSectionType, string> = {
  hero: 'Hero (واجهة رئيسية)',
  brand_hero: 'Brand Hero (واجهة العلامة)',
  product_spotlight: 'Product Spotlight (تسليط الضوء على منتج)',
  banner: 'Banner (بانر إعلاني)',
  announcement: 'Announcement (إعلان)',
  carousel: 'Carousel (شريط منتجات)',
  grid: 'Grid (شبكة منتجات)',
  list: 'List (قائمة نقاط)',
  category_spotlight: 'Category Spotlight (تصنيف مميز)',
  features_icons: 'Features Icons (أيقونات المميزات)',
  text_image: 'Text + Image (نص مع صورة)',
  heading: 'Heading (عنوان بارز)',
  richtext: 'RichText (فقرة نصية)',
  image: 'Image (صورة كاملة)',
  cta: 'CTA (دعوة لاتخاذ إجراء)',
  testimonials: 'Testimonials (آراء العميلات)',
  video: 'Video (فيديو ترويجي)',
  faq: 'FAQ (أسئلة شائعة)',
  divider: 'Divider (فاصل هندسي)',
};

export function TabPageBuilder({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [subTab, setSubTab] = useState<'home' | 'pdp' | 'custom'>('home');
  const [draftSections, setDraftSections] = useState<PageSection[]>(
    data.settings.homeDraftSections
  );
  const [pdpLayout, setPdpLayout] = useState(data.settings.pdpLayout);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    data.settings.homeDraftSections[0]?.id || ''
  );
  const [newSectionType, setNewSectionType] = useState<PageSectionType>('banner');

  // Custom page state
  const [activeCustomId, setActiveCustomId] = useState<string>(data.customPages[0]?.id || '');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  // Gemini ad copy generator
  const [aiBrief, setAiBrief] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeCustomPage = data.customPages.find((p) => p.id === activeCustomId) || null;
  const currentSections =
    subTab === 'custom' && activeCustomPage ? activeCustomPage.sections : draftSections;
  const selectedSection =
    currentSections.find((s) => s.id === selectedSectionId) || currentSections[0] || null;

  const setCurrentSections = (next: PageSection[]) => {
    if (subTab === 'custom' && activeCustomPage) {
      const updated = data.customPages.map((cp) =>
        cp.id === activeCustomPage.id ? { ...cp, sections: next } : cp
      );
      onUpdate({ customPages: updated });
    } else {
      setDraftSections(next);
    }
  };

  const addSection = () => {
    const newSec: PageSection = {
      id: `sec-${Date.now()}`,
      type: newSectionType,
      visible: true,
      title: 'عنوان القسم الجديد',
      subtitle: 'قسم مخصص',
      body: 'أضيفي النص التسويقي المناسب لهوية متجرك المغربي.',
      ctaLabel: 'تسوقي الآن',
      ctaUrl: '#catalog',
      backgroundTone: 'champagne',
      align: 'right',
    };
    const next = [...currentSections, newSec];
    setCurrentSections(next);
    setSelectedSectionId(newSec.id);
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= currentSections.length) return;
    const copy = [...currentSections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setCurrentSections(copy);
  };

  const updateSelectedSection = (patch: Partial<PageSection>) => {
    if (!selectedSection) return;
    setCurrentSections(
      currentSections.map((s) => (s.id === selectedSection.id ? { ...s, ...patch } : s))
    );
  };

  const saveSettingsPartial = async (patch: Partial<StoreSettings>, message: string) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { settings?: StoreSettings };
      if (res.ok && json.settings) {
        onUpdate({ settings: json.settings });
        void pushSettingsToFirestore(json.settings).catch(() => undefined);
        setNotice(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleRevertDraft = () => {
    setDraftSections(data.settings.homePublishedSections);
    setNotice('تم التراجع عن تعديلات المسودة واستعادة النسخة المنشورة.');
  };

  const handleGenerateCopyWithAi = async () => {
    if (!selectedSection || !aiBrief.trim()) {
      setNotice('حددي القسم وأدخلي الفكرة الإعلانية لتوليد النص.');
      return;
    }
    setAiBusy(true);
    try {
      const res = await fetch('/api/ai/generate-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brief: aiBrief,
          sectionType: selectedSection.type,
        }),
      });
      const json = (await res.json()) as {
        result?: { title?: string; subtitle?: string; body?: string; ctaLabel?: string };
        error?: string;
      };
      if (!res.ok || !json.result) throw new Error(json.error || 'فشل التوليد');
      updateSelectedSection({
        title: json.result.title || selectedSection.title,
        subtitle: json.result.subtitle || selectedSection.subtitle,
        body: json.result.body || selectedSection.body,
        ctaLabel: json.result.ctaLabel || selectedSection.ctaLabel,
      });
      setNotice('تم توليد الفقرة الإعلانية وتعبئة حقول القسم بنجاح.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'تعذر توليد النص عبر Gemini.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleCreateCustomPage = async () => {
    if (!newPageTitle.trim()) return;
    const res = await fetch('/api/admin/custom-pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newPageTitle,
        slug: newPageSlug || newPageTitle,
        published: true,
        sections: [
          {
            id: `csec-${Date.now()}`,
            type: 'banner',
            visible: true,
            title: newPageTitle,
            subtitle: data.settings.storeName,
            body: 'صفحة مخصصة جاهزة للتعديل وإضافة الأقسام.',
            ctaLabel: 'تسوقي المنتجات',
            ctaUrl: '/#catalog',
            backgroundTone: 'champagne',
          },
        ],
      }),
    });
    const json = (await res.json()) as { page?: CustomPage; customPages?: CustomPage[] };
    if (res.ok && json.customPages) {
      onUpdate({ customPages: json.customPages });
      if (json.page) {
        setActiveCustomId(json.page.id);
        void pushCustomPageToFirestore(json.page).catch(() => undefined);
      }
      setNewPageTitle('');
      setNewPageSlug('');
      setNotice('تم إنشاء الصفحة المخصصة وحفظها بنجاح.');
    }
  };

  const handleSaveCustomPage = async () => {
    if (!activeCustomPage) return;
    const res = await fetch(`/api/admin/custom-pages/${activeCustomPage.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activeCustomPage),
    });
    const json = (await res.json()) as { page?: CustomPage; customPages?: CustomPage[] };
    if (res.ok && json.customPages) {
      onUpdate({ customPages: json.customPages });
      void pushCustomPageToFirestore(json.page || activeCustomPage).catch(() => undefined);
      setNotice(`تم حفظ الصفحة /page/${activeCustomPage.slug} ونشرها بنجاح.`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation + Draft/Publish Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5DDD0] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('home')}
            className={`border px-3.5 py-2 text-xs font-semibold ${
              subTab === 'home' ? 'border-[#1E1C1A] bg-[#1E1C1A] text-white' : 'bg-[#FAF6EE]'
            }`}
          >
            أقسام الرئيسية (مسودة/نشر)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pdp')}
            className={`border px-3.5 py-2 text-xs font-semibold ${
              subTab === 'pdp' ? 'border-[#1E1C1A] bg-[#1E1C1A] text-white' : 'bg-[#FAF6EE]'
            }`}
          >
            ترتيب صفحة المنتج (PDP)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('custom')}
            className={`border px-3.5 py-2 text-xs font-semibold ${
              subTab === 'custom' ? 'border-[#1E1C1A] bg-[#1E1C1A] text-white' : 'bg-[#FAF6EE]'
            }`}
          >
            صفحات مخصصة (/page/:slug)
          </button>
        </div>

        {subTab === 'home' && (
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={handleRevertDraft}
              className="inline-flex items-center gap-1 border border-[#E5DDD0] px-3 py-2 hover:bg-[#FAF6EE]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              تراجع عن المسودة
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                saveSettingsPartial(
                  { homeDraftSections: draftSections },
                  'تم حفظ المسودة بنجاح (لم تُنشر بعد).'
                )
              }
              className="border border-[#1E1C1A] bg-[#F4EBD9] px-3.5 py-2 font-semibold"
            >
              حفظ كمسودة
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                saveSettingsPartial(
                  {
                    homeDraftSections: draftSections,
                    homePublishedSections: draftSections,
                  },
                  'تم نشر الصفحة الرئيسية وتحديثها للزوار!'
                )
              }
              className="inline-flex items-center gap-1 bg-[#1E1C1A] px-4 py-2 font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              نشر على المتجر
            </button>
          </div>
        )}
      </div>

      {notice && (
        <div className="border border-[#D8C29E] bg-[#F4EBD9] px-4 py-2.5 text-xs font-semibold">
          {notice}
        </div>
      )}

      {subTab === 'pdp' ? (
        <div className="border border-[#E5DDD0] bg-white p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#E5DDD0] pb-3">
            <div>
              <h2 className="font-heading text-sm font-bold">
                ترتيب وإخفاء عناصر صفحة المنتج (/product/:id)
              </h2>
              <p className="text-xs text-[#6C645B]">
                تحكمي في ترتيب ظهور المعرض والسعر والمكونات والفوائد والمنتجات المشابهة.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                saveSettingsPartial({ pdpLayout }, 'تم حفظ تخطيط صفحة المنتج بنجاح.')
              }
              className="bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white"
            >
              حفظ الترتيب
            </button>
          </div>

          <div className="space-y-2">
            {pdpLayout.map((block, idx) => (
              <div
                key={block.id}
                className="flex items-center justify-between border border-[#E5DDD0] bg-[#FAF6EE] px-4 py-3 text-xs"
              >
                <span className="font-semibold">{block.label}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      const next = [...pdpLayout];
                      [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                      setPdpLayout(next);
                    }}
                    className="border border-[#E5DDD0] bg-white p-1.5 disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === pdpLayout.length - 1}
                    onClick={() => {
                      const next = [...pdpLayout];
                      [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                      setPdpLayout(next);
                    }}
                    className="border border-[#E5DDD0] bg-white p-1.5 disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPdpLayout(
                        pdpLayout.map((b) =>
                          b.id === block.id ? { ...b, visible: !b.visible } : b
                        )
                      )
                    }
                    className={`border px-2.5 py-1.5 ${
                      block.visible ? 'bg-white' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {block.visible ? 'ظاهر' : 'مخفي'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sections List + Custom Page Selector */}
          <div className="space-y-4 border border-[#E5DDD0] bg-white p-4 lg:col-span-5">
            {subTab === 'custom' && (
              <div className="space-y-3 border-b border-[#E5DDD0] pb-4 text-xs">
                <div className="flex gap-2">
                  <select
                    value={activeCustomId}
                    onChange={(e) => setActiveCustomId(e.target.value)}
                    className="flex-1 border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2"
                  >
                    {data.customPages.map((cp) => (
                      <option key={cp.id} value={cp.id}>
                        {cp.title} (/page/{cp.slug})
                      </option>
                    ))}
                  </select>
                  {activeCustomPage && (
                    <button
                      type="button"
                      onClick={handleSaveCustomPage}
                      className="bg-[#1E1C1A] px-3 py-2 font-semibold text-white"
                    >
                      حفظ الصفحة
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="عنوان صفحة جديدة"
                    value={newPageTitle}
                    onChange={(e) => setNewPageTitle(e.target.value)}
                    className="col-span-2 border border-[#E5DDD0] px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="slug"
                    value={newPageSlug}
                    onChange={(e) => setNewPageSlug(e.target.value)}
                    className="border border-[#E5DDD0] px-2.5 py-1.5 text-left"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateCustomPage}
                  className="w-full border border-[#8B6E43] bg-[#F4EBD9] py-1.5 font-semibold"
                >
                  + إنشاء صفحة مخصصة جديدة
                </button>
              </div>
            )}

            <div className="flex gap-2 text-xs">
              <select
                value={newSectionType}
                onChange={(e) => setNewSectionType(e.target.value as PageSectionType)}
                className="flex-1 border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2"
              >
                {PAGE_SECTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {SECTION_LABELS[t]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addSection}
                className="inline-flex items-center gap-1 bg-[#1E1C1A] px-3 py-2 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                إضافة قسم
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto">
              {currentSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`flex cursor-pointer items-center justify-between border px-3 py-2.5 text-xs ${
                    selectedSection?.id === sec.id
                      ? 'border-[#1E1C1A] bg-[#F4EBD9]'
                      : 'border-[#E5DDD0] bg-[#FAF6EE]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold">{sec.title || SECTION_LABELS[sec.type]}</p>
                    <p className="text-[10px] text-[#6C645B]">{SECTION_LABELS[sec.type]}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSection(idx, -1);
                      }}
                      className="p-1 hover:bg-white"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSection(idx, 1);
                      }}
                      className="p-1 hover:bg-white"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentSections(
                          currentSections.map((s) =>
                            s.id === sec.id ? { ...s, visible: !s.visible } : s
                          )
                        );
                      }}
                      className="p-1 hover:bg-white"
                    >
                      {sec.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentSections(currentSections.filter((s) => s.id !== sec.id));
                      }}
                      className="p-1 text-red-700 hover:bg-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {selectedSection && (
              <div className="space-y-3 border-t border-[#E5DDD0] pt-4 text-xs">
                <div className="border border-[#D8C29E] bg-[#FAF6EE] p-3">
                  <p className="flex items-center gap-1.5 font-bold text-[#8B6E43]">
                    <Sparkles className="h-3.5 w-3.5" />
                    مولد الفقرات الإعلانية (Gemini)
                  </p>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={aiBrief}
                      onChange={(e) => setAiBrief(e.target.value)}
                      placeholder="مثال: عرض رمضان على مجموعة الأركان والورد..."
                      className="flex-1 border border-[#E5DDD0] bg-white px-2.5 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={handleGenerateCopyWithAi}
                      className="bg-[#8B6E43] px-3 py-1.5 font-semibold text-white"
                    >
                      {aiBusy ? '...' : 'توليد'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-semibold">العنوان</label>
                  <input
                    type="text"
                    value={selectedSection.title}
                    onChange={(e) => updateSelectedSection({ title: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">العنوان الفرعي</label>
                  <input
                    type="text"
                    value={selectedSection.subtitle || ''}
                    onChange={(e) => updateSelectedSection({ subtitle: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">النص / المحتوى</label>
                  <textarea
                    rows={3}
                    value={selectedSection.body || ''}
                    onChange={(e) => updateSelectedSection({ body: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold">نص الزر (CTA)</label>
                    <input
                      type="text"
                      value={selectedSection.ctaLabel || ''}
                      onChange={(e) => updateSelectedSection({ ctaLabel: e.target.value })}
                      className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold">لون الخلفية</label>
                    <select
                      value={selectedSection.backgroundTone || 'white'}
                      onChange={(e) =>
                        updateSelectedSection({
                          backgroundTone: e.target.value as PageSection['backgroundTone'],
                        })
                      }
                      className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                    >
                      <option value="white">أبيض (#FFFFFF)</option>
                      <option value="champagne">شامبانيا (#F4EBD9)</option>
                      <option value="sand">رملي دافئ (#E6D5B8)</option>
                      <option value="dark">فحمي داكن (#1E1C1A)</option>
                    </select>
                  </div>
                </div>
                {(selectedSection.type === 'carousel' ||
                  selectedSection.type === 'grid' ||
                  selectedSection.type === 'category_spotlight') && (
                  <div>
                    <label className="mb-1 block font-semibold">التصنيف المعروض</label>
                    <select
                      value={selectedSection.category || 'الكل'}
                      onChange={(e) => updateSelectedSection({ category: e.target.value })}
                      className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                    >
                      {PRODUCT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-1 block font-semibold">صورة القسم</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={selectedSection.image || ''}
                      onChange={(e) => updateSelectedSection({ image: e.target.value })}
                      className="flex-1 border border-[#E5DDD0] px-2.5 py-1.5 text-left"
                    />
                    <label className="cursor-pointer border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-1.5 font-semibold">
                      رفع
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            const url = await uploadImageToServer(f);
                            updateSelectedSection({ image: url });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Live Section Preview */}
          <div className="border border-[#E5DDD0] bg-white p-4 lg:col-span-7">
            <h3 className="font-heading mb-3 border-b border-[#E5DDD0] pb-2 text-xs font-bold text-[#6C645B]">
              معاينة حية للأقسام ({currentSections.length})
            </h3>
            <div className="max-h-[760px] overflow-y-auto border border-[#E5DDD0]">
              {currentSections.map((sec) => (
                <PageSectionRenderer key={sec.id} section={sec} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
