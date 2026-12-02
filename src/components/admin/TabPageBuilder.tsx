import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_HOME_SECTIONS, HERO_BANNER_IMAGE } from '../../data/seedStore';
import { adminFetch } from '../../lib/adminFetch';
import { pushCustomPageToFirestore, pushSettingsToFirestore } from '../../lib/firebase';
import {
  PAGE_SECTION_TYPES,
  PRODUCT_CATEGORIES,
  type CustomPage,
  type PageSection,
  type PageSectionItem,
  type PageSectionType,
  type StoreSettings,
} from '../../types/store';
import { PageSectionRenderer } from '../store/PageSectionRenderer';
import { uploadImageToServer, type AdminDashboardState } from './adminTypes';

const SECTION_LABELS: Record<PageSectionType, string> = {
  hero: 'Hero (واجهة رئيسية)',
  brand_hero: 'Brand Hero (واجهة العلامة)',
  offers: 'عروض وتخفيضات حصرية (Offers)',
  supplements_showcase: 'مكملات الجمال والصحة (Supplements)',
  product_spotlight: 'Product Spotlight (تسليط الضوء على منتج)',
  banner: 'Banner (بانر إعلاني)',
  announcement: 'Announcement (شريط إعلاني)',
  trending_bento: 'شبكة المنتجات الرائجة (Bento)',
  carousel: 'Carousel (شريط منتجات)',
  grid: 'Grid (شبكة منتجات)',
  care_collections: 'مجموعات العناية والتبويبات',
  quick_buy: 'بطاقة الشراء السريع (Quick Buy)',
  brands_bar: 'شريط العلامات الفاخرة',
  catalog: 'كتالوج المتجر الكامل (#catalog)',
  journal: 'مجلة الجمال والمقالات',
  instagram_strip: 'شريط صور إنستغرام',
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

const SECTIONS_WITH_ITEMS = new Set<PageSectionType>([
  'offers',
  'supplements_showcase',
  'features_icons',
  'testimonials',
  'faq',
  'list',
  'journal',
  'instagram_strip',
  'brands_bar',
]);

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
  const [newSectionType, setNewSectionType] = useState<PageSectionType>('offers');

  // Custom page state
  const [activeCustomId, setActiveCustomId] = useState<string>(data.customPages[0]?.id || '');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');

  // Gemini & Upload state
  const [aiBrief, setAiBrief] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraftSections(data.settings.homeDraftSections);
    setPdpLayout(data.settings.pdpLayout);
  }, [data.settings.updatedAt, data.settings.homeDraftSections, data.settings.pdpLayout]);

  const activeCustomPage = data.customPages.find((p) => p.id === activeCustomId) || null;
  const currentSections =
    subTab === 'custom' && activeCustomPage ? activeCustomPage.sections : draftSections;
  const selectedSection =
    currentSections.find((s) => s.id === selectedSectionId) || currentSections[0] || null;

  const hasUnpublishedChanges =
    subTab === 'home' &&
    JSON.stringify(draftSections) !== JSON.stringify(data.settings.homePublishedSections);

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

  const buildDefaultSection = (type: PageSectionType): PageSection => {
    const firstProd = data.products[0];
    if (type === 'offers') {
      return {
        id: `sec-offers-${Date.now()}`,
        type: 'offers',
        visible: true,
        title: 'عروض وباقات حصرية',
        subtitle: 'تخفيضات محدودة على الباقات المختارة',
        body: 'استفيدي من باقاتنا الحالية بأسعار تفضيلية وتوفير فوري.',
        backgroundTone: 'white',
        items: [
          {
            id: `offer-${Date.now()}`,
            title: firstProd ? `عرض خاص: ${firstProd.name}` : 'باقة العناية الحصرية',
            subtitle: 'عرض محدود · توفير فوري',
            badge: 'خصم خاص',
            description:
              firstProd?.shortDescription || 'استمتعي بهذا العرض الحصري والتركيبة الفاخرة.',
            image: firstProd?.image || HERO_BANNER_IMAGE,
            productId: firstProd?.id,
            offerPrice: firstProd?.price || 199,
            originalPrice: firstProd?.compareAtPrice || 260,
            ctaLabel: 'عرض تفاصيل العرض',
          },
        ],
      };
    }

    if (type === 'supplements_showcase') {
      const suppProd =
        data.products.find((p) => p.category === 'المكملات الغذائية') || firstProd;
      return {
        id: `sec-supplements-${Date.now()}`,
        type: 'supplements_showcase',
        visible: true,
        title: 'مكملات VELOURA الغذائية',
        subtitle: 'الجمال من الداخل',
        body: '',
        ctaLabel: 'تصفحي الكل',
        ctaUrl: '#catalog',
        backgroundTone: 'champagne',
        items: [
          {
            id: `supp-${Date.now()}`,
            title: suppProd?.name || 'مكمل الجمال المتكامل',
            subtitle: suppProd?.sizeLabel || '30 يوماً',
            image: suppProd?.image || HERO_BANNER_IMAGE,
            productId: suppProd?.id,
            offerPrice: suppProd?.price || 249,
            originalPrice: suppProd?.compareAtPrice || 310,
            ctaLabel: 'التفاصيل',
          },
        ],
      };
    }

    return {
      id: `sec-${Date.now()}`,
      type,
      visible: true,
      title: SECTION_LABELS[type].split('(')[0].trim() || 'قسم جديد',
      subtitle: data.settings.storeName,
      body: 'أضيفي النص التسويقي المناسب لهوية متجرك المغربي.',
      ctaLabel: 'تسوقي الآن',
      ctaUrl: '#catalog',
      productId: firstProd?.id,
      category: 'الكل',
      backgroundTone: type === 'hero' || type === 'product_spotlight' ? 'champagne' : 'white',
      align: 'right',
    };
  };

  const addSection = (explicitType?: PageSectionType) => {
    const sec = buildDefaultSection(explicitType || newSectionType);
    const next = [...currentSections, sec];
    setCurrentSections(next);
    setSelectedSectionId(sec.id);
    setNotice({
      type: 'ok',
      text: `تمت إضافة "${sec.title}". لا تنسي الضغط على "نشر على المتجر" لاعتماده للزوار.`,
    });
  };

  const duplicateSection = (sec: PageSection) => {
    const copy: PageSection = {
      ...structuredClone(sec),
      id: `sec-${Date.now()}`,
      title: `${sec.title} (نسخة)`,
    };
    const idx = currentSections.findIndex((s) => s.id === sec.id);
    const next = [...currentSections];
    next.splice(idx + 1, 0, copy);
    setCurrentSections(next);
    setSelectedSectionId(copy.id);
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
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { settings?: StoreSettings; error?: string };
      if (!res.ok || !json.settings) {
        throw new Error(json.error || 'تعذر حفظ التغييرات على الخادم.');
      }
      onUpdate({ settings: json.settings });
      void pushSettingsToFirestore(json.settings).catch(() => undefined);
      setNotice({ type: 'ok', text: message });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل حفظ التعديلات.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRevertDraft = () => {
    setDraftSections(data.settings.homePublishedSections);
    setNotice({
      type: 'ok',
      text: 'تم التراجع عن تعديلات المسودة واستعادة النسخة المنشورة حالياً.',
    });
  };

  const handleRestoreFullTemplate = () => {
    setDraftSections(structuredClone(DEFAULT_HOME_SECTIONS));
    setSelectedSectionId(DEFAULT_HOME_SECTIONS[0].id);
    setNotice({
      type: 'ok',
      text: 'تم تحميل القالب الكامل (مع قسم العروض وجميع أقسام الرئيسية). اضغطي "نشر على المتجر" للتطبيق.',
    });
  };

  const handleUploadSectionImage = async (file: File) => {
    setUploadingKey('section');
    setNotice(null);
    try {
      const url = await uploadImageToServer(file);
      updateSelectedSection({ image: url });
      setNotice({
        type: 'ok',
        text: 'تم رفع صورة القسم بنجاح! اضغطي "نشر على المتجر" لظهورها للزوار.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل رفع الصورة.',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const handleUploadItemImage = async (itemId: string, file: File) => {
    if (!selectedSection) return;
    setUploadingKey(itemId);
    setNotice(null);
    try {
      const url = await uploadImageToServer(file);
      const nextItems = (selectedSection.items || []).map((it) =>
        it.id === itemId ? { ...it, image: url } : it
      );
      updateSelectedSection({ items: nextItems });
      setNotice({
        type: 'ok',
        text: 'تم رفع صورة العنصر/العرض بنجاح! اضغطي "نشر على المتجر" للحفظ.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل رفع الصورة.',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const addItemToSelected = () => {
    if (!selectedSection) return;
    const firstProd = data.products[0];
    const items = selectedSection.items || [];
    let newItem: PageSectionItem;
    if (selectedSection.type === 'offers' || selectedSection.type === 'supplements_showcase') {
      const isSupp = selectedSection.type === 'supplements_showcase';
      const candidate =
        (isSupp ? data.products.find((p) => p.category === 'المكملات الغذائية') : null) ||
        firstProd;
      newItem = {
        id: `${isSupp ? 'supp' : 'offer'}-${Date.now()}`,
        title: candidate
          ? isSupp
            ? candidate.name
            : `عرض خاص: ${candidate.name}`
          : isSupp
          ? 'مكمل غذائي جديد'
          : 'عرض جديد حصري',
        subtitle: candidate?.sizeLabel || 'عرض محدود · توفير فوري',
        badge: isSupp ? 'جرعة يومية متوازنة' : 'تخفيض حصري',
        tag: isSupp ? 'نقي ومختبر' : undefined,
        description:
          candidate?.shortDescription || 'تركيبة فاخرة بعناية مغربية نقية.',
        image: candidate?.image || HERO_BANNER_IMAGE,
        productId: candidate?.id,
        offerPrice: candidate?.price || 199,
        originalPrice: candidate?.compareAtPrice || 260,
        ctaLabel: isSupp ? 'عرض تفاصيل المكمل' : 'عرض تفاصيل العرض',
      };
    } else if (selectedSection.type === 'testimonials') {
      newItem = {
        id: `rev-${Date.now()}`,
        title: 'تجربة رائعة مع منتجات VELOURA',
        description: 'جودة ممتازة ونتائج واضحة منذ الأسابيع الأولى.',
        author: 'عميلة جديدة',
        city: 'الدار البيضاء',
        rating: 5,
      };
    } else if (selectedSection.type === 'faq') {
      newItem = {
        id: `faq-${Date.now()}`,
        title: 'سؤال شائع جديد؟',
        description: 'الإجابة التفصيلية هنا.',
      };
    } else if (selectedSection.type === 'journal') {
      newItem = {
        id: `art-${Date.now()}`,
        tag: 'جديد 2026',
        subtitle: 'نصائح العناية',
        title: 'عنوان المقال الجديد',
        description: 'مقدمة المقال...',
        image: HERO_BANNER_IMAGE,
        ctaLabel: 'اقرئي المزيد',
        ctaUrl: '/about',
      };
    } else {
      newItem = {
        id: `item-${Date.now()}`,
        title: 'عنصر جديد',
        description: '',
        image: HERO_BANNER_IMAGE,
      };
    }
    updateSelectedSection({ items: [...items, newItem] });
  };

  const updateItemInSelected = (itemId: string, patch: Partial<PageSectionItem>) => {
    if (!selectedSection) return;
    const items = selectedSection.items || [];
    updateSelectedSection({
      items: items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    });
  };

  const removeItemFromSelected = (itemId: string) => {
    if (!selectedSection) return;
    updateSelectedSection({
      items: (selectedSection.items || []).filter((it) => it.id !== itemId),
    });
  };

  const handleGenerateCopyWithAi = async () => {
    if (!selectedSection || !aiBrief.trim()) {
      setNotice({ type: 'err', text: 'حددي القسم وأدخلي الفكرة الإعلانية لتوليد النص.' });
      return;
    }
    setAiBusy(true);
    setNotice(null);
    try {
      const res = await adminFetch('/api/ai/generate-copy', {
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
      setNotice({ type: 'ok', text: 'تم توليد الفقرة الإعلانية وتعبئة حقول القسم بنجاح.' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر توليد النص عبر Gemini.',
      });
    } finally {
      setAiBusy(false);
    }
  };

  const handleCreateCustomPage = async () => {
    if (!newPageTitle.trim()) return;
    const res = await adminFetch('/api/admin/custom-pages', {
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
      setNotice({ type: 'ok', text: 'تم إنشاء الصفحة المخصصة وحفظها بنجاح.' });
    }
  };

  const handleSaveCustomPage = async () => {
    if (!activeCustomPage) return;
    const res = await adminFetch(`/api/admin/custom-pages/${activeCustomPage.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(activeCustomPage),
    });
    const json = (await res.json()) as { page?: CustomPage; customPages?: CustomPage[] };
    if (res.ok && json.customPages) {
      onUpdate({ customPages: json.customPages });
      void pushCustomPageToFirestore(json.page || activeCustomPage).catch(() => undefined);
      setNotice({ type: 'ok', text: `تم حفظ الصفحة /page/${activeCustomPage.slug} ونشرها بنجاح.` });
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
            أقسام الرئيسية والعروض (مسودة/نشر)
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => addSection('offers')}
              className="inline-flex items-center gap-1 border border-[#8B6E43] bg-[#FFF8EB] px-3 py-2 font-semibold text-[#6E532C] hover:bg-[#F4EBD9]"
            >
              <Tag className="h-3.5 w-3.5" />
              + إضافة قسم عروض
            </button>
            <button
              type="button"
              onClick={() => addSection('supplements_showcase')}
              className="inline-flex items-center gap-1 border border-[#1E1C1A] bg-[#FAF6EE] px-3 py-2 font-semibold text-[#1E1C1A] hover:bg-[#EDE4D5]"
            >
              <Plus className="h-3.5 w-3.5" />
              + إضافة قسم مكملات
            </button>
            <button
              type="button"
              onClick={handleRestoreFullTemplate}
              className="inline-flex items-center gap-1 border border-[#E5DDD0] px-3 py-2 hover:bg-[#FAF6EE]"
              title="تحميل كل أقسام القالب الافتراضي لإدارتها بحرية"
            >
              استعادة كل الأقسام
            </button>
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
                  'تم حفظ المسودة بنجاح (لم تُنشر للزوار بعد).'
                )
              }
              className="border border-[#1E1C1A] bg-[#F4EBD9] px-3.5 py-2 font-semibold disabled:opacity-50"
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
                  'تم نشر الصفحة الرئيسية والعروض وتحديثها فوراً للزوار!'
                )
              }
              className="inline-flex items-center gap-1 bg-[#1E1C1A] px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'جاري النشر...' : 'نشر على المتجر'}
            </button>
          </div>
        )}
      </div>

      {hasUnpublishedChanges && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
          <span>يوجد تعديلات في المسودة لم تُنشر بعد على واجهة المتجر.</span>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              saveSettingsPartial(
                {
                  homeDraftSections: draftSections,
                  homePublishedSections: draftSections,
                },
                'تم نشر التعديلات وتحديث المتجر بنجاح!'
              )
            }
            className="bg-[#1E1C1A] px-3 py-1 text-[11px] font-bold text-white"
          >
            نشر الآن
          </button>
        </div>
      )}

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
          {/* Sections List + Section Editor */}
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
                onClick={() => addSection()}
                className="inline-flex items-center gap-1 bg-[#1E1C1A] px-3 py-2 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                إضافة قسم
              </button>
            </div>

            <div className="max-h-[300px] space-y-2 overflow-y-auto">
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
                    <p className="truncate font-bold">
                      {sec.title || SECTION_LABELS[sec.type]}
                    </p>
                    <p className="text-[10px] text-[#6C645B]">
                      {SECTION_LABELS[sec.type]}
                      {!sec.visible ? ' · (مخفي)' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      title="نقل لأعلى"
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
                      title="نقل لأسفل"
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
                      title="تكرار القسم"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateSection(sec);
                      }}
                      className="p-1 hover:bg-white"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title={sec.visible ? 'إخفاء' : 'إظهار'}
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
                      title="حذف القسم"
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
                      placeholder="مثال: عرض خاص على باقة الأركان والورد..."
                      className="flex-1 border border-[#E5DDD0] bg-white px-2.5 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={aiBusy}
                      onClick={handleGenerateCopyWithAi}
                      className="bg-[#8B6E43] px-3 py-1.5 font-semibold text-white disabled:opacity-50"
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
                    <label className="mb-1 block font-semibold">رابط الزر (URL)</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="#catalog أو /product/..."
                      value={selectedSection.ctaUrl || ''}
                      onChange={(e) => updateSelectedSection({ ctaUrl: e.target.value })}
                      className="w-full border border-[#E5DDD0] px-2.5 py-1.5 text-left"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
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

                  {(selectedSection.type === 'product_spotlight' ||
                    selectedSection.type === 'quick_buy') && (
                    <div>
                      <label className="mb-1 block font-semibold">المنتج المرتبط</label>
                      <select
                        value={selectedSection.productId || ''}
                        onChange={(e) => updateSelectedSection({ productId: e.target.value })}
                        className="w-full border border-[#E5DDD0] px-2.5 py-1.5"
                      >
                        {data.products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.price} {data.settings.currency})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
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

                {selectedSection.type === 'video' && (
                  <div>
                    <label className="mb-1 block font-semibold">رابط الفيديو (MP4)</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={selectedSection.videoUrl || ''}
                      onChange={(e) => updateSelectedSection({ videoUrl: e.target.value })}
                      className="w-full border border-[#E5DDD0] px-2.5 py-1.5 text-left"
                    />
                  </div>
                )}

                {/* Section Main Image + Upload + Thumbnail */}
                <div className="space-y-2">
                  <label className="block font-semibold">صورة القسم</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={selectedSection.image || ''}
                      onChange={(e) => updateSelectedSection({ image: e.target.value })}
                      className="flex-1 border border-[#E5DDD0] px-2.5 py-1.5 text-left"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-1.5 font-semibold hover:bg-[#F3ECE0]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingKey === 'section' ? 'جاري...' : 'رفع'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void handleUploadSectionImage(f);
                        }}
                      />
                    </label>
                  </div>
                  {selectedSection.image && (
                    <div className="flex items-center justify-between border border-[#EFEAE0] bg-[#FAF8F4] p-2">
                      <img
                        src={selectedSection.image}
                        alt="معاينة"
                        referrerPolicy="no-referrer"
                        className="h-12 w-20 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => updateSelectedSection({ image: '' })}
                        className="text-[11px] font-semibold text-red-700 hover:underline"
                      >
                        مسح الصورة
                      </button>
                    </div>
                  )}
                </div>

                {/* Full Visual Items Editor (Offers, Testimonials, Features, Journal, Instagram, FAQ, etc.) */}
                {SECTIONS_WITH_ITEMS.has(selectedSection.type) && (
                  <div className="space-y-3 border-t border-[#E5DDD0] pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1E1C1A]">
                        {selectedSection.type === 'offers'
                          ? `بطاقات العروض (${selectedSection.items?.length || 0})`
                          : selectedSection.type === 'supplements_showcase'
                          ? `بطاقات المكملات (${selectedSection.items?.length || 0})`
                          : `عناصر القسم (${selectedSection.items?.length || 0})`}
                      </span>
                      <button
                        type="button"
                        onClick={addItemToSelected}
                        className="inline-flex items-center gap-1 bg-[#8B6E43] px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        <Plus className="h-3 w-3" />
                        {selectedSection.type === 'offers'
                          ? 'إضافة عرض'
                          : selectedSection.type === 'supplements_showcase'
                          ? 'إضافة مكمل'
                          : 'إضافة عنصر'}
                      </button>
                    </div>

                    <div className="max-h-[420px] space-y-3 overflow-y-auto pr-0.5">
                      {(selectedSection.items || []).map((item, i) => (
                        <div
                          key={item.id}
                          className="space-y-2 border border-[#E5DDD0] bg-[#FAF8F4] p-3"
                        >
                          <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-1.5">
                            <span className="font-bold text-[#8B6E43]">
                              {selectedSection.type === 'offers'
                                ? `عرض #${i + 1}`
                                : selectedSection.type === 'supplements_showcase'
                                ? `مكمل #${i + 1}`
                                : `عنصر #${i + 1}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeItemFromSelected(item.id)}
                              className="inline-flex items-center gap-1 text-[11px] text-red-700 hover:underline"
                            >
                              <Trash2 className="h-3 w-3" />
                              حذف
                            </button>
                          </div>

                          {(selectedSection.type === 'offers' ||
                            selectedSection.type === 'supplements_showcase') && (
                            <div>
                              <label className="mb-0.5 block font-semibold">
                                ربط البطاقة بصفحة المنتج (/product/:id)
                              </label>
                              <select
                                value={item.productId || ''}
                                onChange={(e) => {
                                  const prod = data.products.find(
                                    (p) => p.id === e.target.value
                                  );
                                  updateItemInSelected(item.id, {
                                    productId: e.target.value,
                                    ...(prod
                                      ? {
                                          offerPrice: prod.price,
                                          originalPrice: prod.compareAtPrice || prod.price,
                                          image: item.image || prod.image,
                                        }
                                      : {}),
                                  });
                                }}
                                className="w-full border border-[#E5DDD0] bg-white px-2 py-1.5"
                              >
                                <option value="">-- اختاري المنتج --</option>
                                {data.products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} ({p.price} {data.settings.currency})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <input
                            type="text"
                            placeholder="العنوان"
                            value={item.title}
                            onChange={(e) =>
                              updateItemInSelected(item.id, { title: e.target.value })
                            }
                            className="w-full border border-[#E5DDD0] bg-white px-2.5 py-1.5"
                          />

                          {(selectedSection.type === 'offers' ||
                            selectedSection.type === 'supplements_showcase' ||
                            selectedSection.type === 'journal') && (
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder={
                                  selectedSection.type === 'offers'
                                    ? 'الوسم (مثال: خصم 25%)'
                                    : selectedSection.type === 'supplements_showcase'
                                    ? 'التركيز / الميزة (مثال: 5000 ملغ كولاجين)'
                                    : 'التاريخ (مثال: 14 ماي 2026)'
                                }
                                value={
                                  selectedSection.type === 'offers'
                                    ? item.badge || ''
                                    : item.tag || ''
                                }
                                onChange={(e) =>
                                  updateItemInSelected(
                                    item.id,
                                    selectedSection.type === 'offers'
                                      ? { badge: e.target.value }
                                      : { tag: e.target.value }
                                  )
                                }
                                className="border border-[#E5DDD0] bg-white px-2 py-1.5"
                              />
                              <input
                                type="text"
                                placeholder="عنوان فرعي (مثال: 60 كبسولة)"
                                value={item.subtitle || ''}
                                onChange={(e) =>
                                  updateItemInSelected(item.id, { subtitle: e.target.value })
                                }
                                className="border border-[#E5DDD0] bg-white px-2 py-1.5"
                              />
                            </div>
                          )}

                          {selectedSection.type === 'supplements_showcase' && (
                            <input
                              type="text"
                              placeholder="الجرعة أو الملاحظة (مثال: جرعة الصباح: مكيال واحد)"
                              value={item.badge || ''}
                              onChange={(e) =>
                                updateItemInSelected(item.id, { badge: e.target.value })
                              }
                              className="w-full border border-[#E5DDD0] bg-white px-2.5 py-1.5"
                            />
                          )}

                          {(selectedSection.type === 'offers' ||
                            selectedSection.type === 'supplements_showcase') && (
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="block text-[10px] text-[#6C645B]">
                                  السعر
                                </label>
                                <input
                                  type="number"
                                  value={item.offerPrice ?? ''}
                                  onChange={(e) =>
                                    updateItemInSelected(item.id, {
                                      offerPrice: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full border border-[#E5DDD0] bg-white px-2 py-1"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[#6C645B]">
                                  السعر قبل
                                </label>
                                <input
                                  type="number"
                                  value={item.originalPrice ?? ''}
                                  onChange={(e) =>
                                    updateItemInSelected(item.id, {
                                      originalPrice: Number(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full border border-[#E5DDD0] bg-white px-2 py-1"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-[#6C645B]">نص الزر</label>
                                <input
                                  type="text"
                                  value={
                                    item.ctaLabel ||
                                    (selectedSection.type === 'supplements_showcase'
                                      ? 'عرض تفاصيل المكمل'
                                      : 'عرض تفاصيل العرض')
                                  }
                                  onChange={(e) =>
                                    updateItemInSelected(item.id, { ctaLabel: e.target.value })
                                  }
                                  className="w-full border border-[#E5DDD0] bg-white px-2 py-1"
                                />
                              </div>
                            </div>
                          )}

                          {selectedSection.type === 'testimonials' && (
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="اسم العميلة"
                                value={item.author || ''}
                                onChange={(e) =>
                                  updateItemInSelected(item.id, { author: e.target.value })
                                }
                                className="border border-[#E5DDD0] bg-white px-2 py-1.5"
                              />
                              <input
                                type="text"
                                placeholder="المدينة"
                                value={item.city || ''}
                                onChange={(e) =>
                                  updateItemInSelected(item.id, { city: e.target.value })
                                }
                                className="border border-[#E5DDD0] bg-white px-2 py-1.5"
                              />
                            </div>
                          )}

                          {selectedSection.type !== 'brands_bar' &&
                            selectedSection.type !== 'instagram_strip' &&
                            selectedSection.type !== 'list' && (
                              <textarea
                                rows={2}
                                placeholder="الوصف / التفاصيل"
                                value={item.description || ''}
                                onChange={(e) =>
                                  updateItemInSelected(item.id, { description: e.target.value })
                                }
                                className="w-full border border-[#E5DDD0] bg-white px-2.5 py-1.5"
                              />
                            )}

                          {(selectedSection.type === 'offers' ||
                            selectedSection.type === 'supplements_showcase' ||
                            selectedSection.type === 'testimonials' ||
                            selectedSection.type === 'journal' ||
                            selectedSection.type === 'instagram_strip') && (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                dir="ltr"
                                placeholder="رابط الصورة"
                                value={item.image || ''}
                                onChange={(e) =>
                                  updateItemInSelected(item.id, { image: e.target.value })
                                }
                                className="flex-1 border border-[#E5DDD0] bg-white px-2 py-1 text-left"
                              />
                              <label className="inline-flex cursor-pointer items-center gap-1 border border-[#E5DDD0] bg-white px-2.5 py-1 font-semibold hover:bg-[#F3ECE0]">
                                <Upload className="h-3 w-3" />
                                <span>{uploadingKey === item.id ? '...' : 'رفع'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    e.target.value = '';
                                    if (f) void handleUploadItemImage(item.id, f);
                                  }}
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Live Section Preview */}
          <div className="border border-[#E5DDD0] bg-white p-4 lg:col-span-7">
            <h3 className="font-heading mb-3 border-b border-[#E5DDD0] pb-2 text-xs font-bold text-[#6C645B]">
              معاينة حية للأقسام والعروض ({currentSections.length})
            </h3>
            <div className="max-h-[840px] overflow-y-auto border border-[#E5DDD0]">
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
