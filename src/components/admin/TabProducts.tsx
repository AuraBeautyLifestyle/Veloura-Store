import { Edit3, Eye, EyeOff, Plus, Sparkles, Star, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { SERUM_IMAGE } from '../../data/seedStore';
import { adminFetch } from '../../lib/adminFetch';
import { deleteProductFromFirestore, pushProductToFirestore } from '../../lib/firebase';
import { PRODUCT_CATEGORIES, type StoreProduct } from '../../types/store';
import { readFileAsDataUrl, uploadImageToServer, type AdminDashboardState } from './adminTypes';

const CATEGORY_OPTIONS = PRODUCT_CATEGORIES.filter((c) => c !== 'الكل') as Array<
  StoreProduct['category']
>;

const EMPTY_PRODUCT: Partial<StoreProduct> = {
  name: '',
  brand: 'LILAC MAROC',
  category: 'العناية بالوجه',
  price: 220,
  compareAtPrice: 280,
  stock: 25,
  visible: true,
  featured: false,
  showOnHome: true,
  image: SERUM_IMAGE,
  gallery: [SERUM_IMAGE],
  shortDescription: '',
  description: '',
  benefits: [],
  ingredients: [],
  howToUse: '',
  skinType: 'جميع أنواع البشرة',
  sizeLabel: '50 مل',
  relatedIds: [],
};

export function TabProducts({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<StoreProduct>>(EMPTY_PRODUCT);
  const [aiNotes, setAiNotes] = useState('');
  const [aiImageDataUrl, setAiImageDataUrl] = useState<string | undefined>(undefined);
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const openCreate = () => {
    setEditing({ ...EMPTY_PRODUCT });
    setAiNotes('');
    setAiImageDataUrl(undefined);
    setStatusMsg(null);
    setModalOpen(true);
  };

  const openEdit = (prod: StoreProduct) => {
    setEditing({ ...prod });
    setAiNotes('');
    setAiImageDataUrl(undefined);
    setStatusMsg(null);
    setModalOpen(true);
  };

  const handleUploadMainImage = async (file: File) => {
    try {
      const url = await uploadImageToServer(file);
      const dataUrl = await readFileAsDataUrl(file);
      setAiImageDataUrl(dataUrl);
      setEditing((prev) => ({
        ...prev,
        image: url,
        gallery: prev.gallery?.includes(url) ? prev.gallery : [url, ...(prev.gallery || [])],
      }));
      setStatusMsg('تم رفع الصورة بنجاح.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'فشل رفع الصورة.');
    }
  };

  const handleAnalyzeWithAi = async () => {
    if (!aiNotes.trim() && !aiImageDataUrl) {
      setStatusMsg('أدخلي وصفاً أولياً أو ارفعي صورة ليقوم المساعد بتحليلها.');
      return;
    }
    setAiBusy(true);
    setStatusMsg(null);
    try {
      const res = await adminFetch('/api/ai/analyze-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: aiNotes, imageDataUrl: aiImageDataUrl }),
      });
      const json = (await res.json()) as {
        result?: {
          name?: string;
          brand?: string;
          category?: StoreProduct['category'];
          suggestedPrice?: number;
          shortDescription?: string;
          description?: string;
          benefits?: string[];
          ingredients?: string[];
          howToUse?: string;
          skinType?: string;
          sizeLabel?: string;
        };
        error?: string;
      };
      if (!res.ok || !json.result) throw new Error(json.error || 'فشل تحليل Gemini.');
      const r = json.result;
      setEditing((prev) => ({
        ...prev,
        name: r.name || prev.name,
        brand: r.brand || prev.brand,
        category: CATEGORY_OPTIONS.includes(r.category as StoreProduct['category'])
          ? r.category
          : prev.category,
        price: r.suggestedPrice || prev.price,
        shortDescription: r.shortDescription || prev.shortDescription,
        description: r.description || prev.description,
        benefits: r.benefits?.length ? r.benefits : prev.benefits,
        ingredients: r.ingredients?.length ? r.ingredients : prev.ingredients,
        howToUse: r.howToUse || prev.howToUse,
        skinType: r.skinType || prev.skinType,
        sizeLabel: r.sizeLabel || prev.sizeLabel,
      }));
      setStatusMsg('تمت تعبئة بيانات المنتج التسويقية بالذكاء الاصطناعي.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'تعذر الاتصال بخدمة Gemini.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSave = async () => {
    if (!editing.name?.trim()) {
      setStatusMsg('يرجى إدخال اسم المنتج.');
      return;
    }
    setSaving(true);
    try {
      const isEdit = Boolean(editing.id);
      const url = isEdit ? `/api/admin/products/${editing.id}` : '/api/admin/products';
      const res = await adminFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      });
      const json = (await res.json()) as { product?: StoreProduct; products?: StoreProduct[] };
      if (res.ok && json.products) {
        onUpdate({ products: json.products });
        if (json.product) void pushProductToFirestore(json.product).catch(() => undefined);
        setModalOpen(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (
    product: StoreProduct,
    field: 'visible' | 'featured' | 'showOnHome'
  ) => {
    const res = await adminFetch(`/api/admin/products/${product.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: !product[field] }),
    });
    const json = (await res.json()) as { product?: StoreProduct; products?: StoreProduct[] };
    if (res.ok && json.products) {
      onUpdate({ products: json.products });
      if (json.product) void pushProductToFirestore(json.product).catch(() => undefined);
    }
  };

  const handleDelete = async (product: StoreProduct) => {
    const res = await adminFetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { products?: StoreProduct[] };
    if (res.ok && json.products) {
      onUpdate({ products: json.products });
      void deleteProductFromFirestore(product.id).catch(() => undefined);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5DDD0] bg-white p-4">
        <div>
          <h2 className="font-heading text-sm font-bold">كتالوج المنتجات ({data.products.length})</h2>
          <p className="text-xs text-[#6C645B]">أضيفي أو عدلي المنتجات مع مساعد الذكاء الاصطناعي.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-[#1E1C1A] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          إضافة منتج جديد
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.products.map((prod) => (
          <div key={prod.id} className="flex flex-col border border-[#E5DDD0] bg-white">
            <div className="relative aspect-[4/3] bg-[#FAF6EE]">
              <img
                src={prod.image}
                alt={prod.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {!prod.visible && (
                <span className="absolute right-2 top-2 bg-[#1E1C1A] px-2 py-0.5 text-[11px] text-white">
                  مخفي
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col justify-between p-4 text-xs">
              <div>
                <p className="text-[11px] font-semibold text-[#8B6E43]">{prod.category}</p>
                <h3 className="mt-0.5 font-heading text-sm font-bold text-[#1E1C1A]">
                  {prod.name}
                </h3>
                <div className="mt-2 flex items-center justify-between">
                  <span className="tabular-nums-dh font-bold">
                    {prod.price} {data.settings.currency}
                  </span>
                  <span className="tabular-nums-dh text-[#6C645B]">المخزون: {prod.stock}</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DDD0] pt-3">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => quickToggle(prod, 'visible')}
                    className={`border px-2 py-1 ${
                      prod.visible ? 'border-[#E5DDD0] bg-[#FAF6EE]' : 'border-red-300 bg-red-50 text-red-700'
                    }`}
                    title={prod.visible ? 'إخفاء' : 'إظهار'}
                  >
                    {prod.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => quickToggle(prod, 'featured')}
                    className={`border px-2 py-1 ${
                      prod.featured ? 'border-[#8B6E43] bg-[#F4EBD9] text-[#8B6E43]' : 'border-[#E5DDD0]'
                    }`}
                    title="تمييز كمختار"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(prod)}
                    className="border border-[#E5DDD0] px-2.5 py-1 hover:border-[#8B6E43]"
                  >
                    <Edit3 className="inline h-3.5 w-3.5 ml-1" />
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(prod)}
                    className="border border-[#E5DDD0] px-2 py-1 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Product CRUD + Gemini AI Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-[#E5DDD0] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
              <h3 className="font-heading text-base font-bold">
                {editing.id ? 'تعديل المنتج' : 'إضافة منتج جديد'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {statusMsg && (
              <div className="mt-3 border border-[#D8C29E] bg-[#F4EBD9] px-3 py-2 text-xs font-medium">
                {statusMsg}
              </div>
            )}

            {/* Gemini AI Assistant Box */}
            <div className="mt-4 border border-[#D8C29E] bg-[#FAF6EE] p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#8B6E43]">
                <Sparkles className="h-4 w-4" />
                <span>مساعد تعبئة المنتج الذكي (Gemini Multimodal)</span>
              </div>
              <p className="mt-1 text-[11px] text-[#6C645B]">
                اكتبي ملاحظات مختصرة عن المنتج أو ارفعي صورته ليقترح المساعد الاسم والوصف والمكونات
                والسعر بالدرهم.
              </p>
              <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  placeholder="مثال: مقشر طبيعي للجسم بزيت الأركان والسكر البني 250 غ..."
                  className="flex-1 border border-[#E5DDD0] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleAnalyzeWithAi}
                  className="inline-flex items-center justify-center gap-1.5 bg-[#8B6E43] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiBusy ? 'جاري التحليل...' : 'تحليل وتعبئة تلقائية'}
                </button>
              </div>
            </div>

            {/* Form Fields */}
            <div className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">اسم المنتج *</label>
                <input
                  type="text"
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">العلامة التجارية</label>
                <input
                  type="text"
                  value={editing.brand || ''}
                  onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">التصنيف</label>
                <select
                  value={editing.category || CATEGORY_OPTIONS[0]}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      category: e.target.value as StoreProduct['category'],
                    })
                  }
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-semibold">السعر (DH)</label>
                  <input
                    type="number"
                    value={editing.price ?? 0}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">قبل الخصم</label>
                  <input
                    type="number"
                    value={editing.compareAtPrice ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        compareAtPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full border border-[#E5DDD0] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">المخزون</label>
                  <input
                    type="number"
                    value={editing.stock ?? 0}
                    onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold">الصورة الرئيسية ورفع ملف محلي</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={editing.image || ''}
                    onChange={(e) => setEditing({ ...editing, image: e.target.value })}
                    className="flex-1 border border-[#E5DDD0] px-3 py-2 text-left"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 font-semibold hover:border-[#8B6E43]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>رفع صورة</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadMainImage(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold">وصف مختصر</label>
                <input
                  type="text"
                  value={editing.shortDescription || ''}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold">الوصف الكامل</label>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">الفوائد (سطر لكل فائدة)</label>
                <textarea
                  rows={3}
                  value={(editing.benefits || []).join('\n')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      benefits: e.target.value.split('\n').filter((x) => x.trim()),
                    })
                  }
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">المكونات (مفصولة بفاصلة)</label>
                <textarea
                  rows={3}
                  value={(editing.ingredients || []).join('، ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      ingredients: e.target.value
                        .split(/[،,]/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold">طريقة الاستخدام</label>
                <input
                  type="text"
                  value={editing.howToUse || ''}
                  onChange={(e) => setEditing({ ...editing, howToUse: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-semibold">نوع البشرة</label>
                  <input
                    type="text"
                    value={editing.skinType || ''}
                    onChange={(e) => setEditing({ ...editing, skinType: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">الحجم</label>
                  <input
                    type="text"
                    value={editing.sizeLabel || ''}
                    onChange={(e) => setEditing({ ...editing, sizeLabel: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 sm:col-span-2 pt-1">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editing.visible !== false}
                    onChange={(e) => setEditing({ ...editing, visible: e.target.checked })}
                  />
                  ظاهر في المتجر
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.featured)}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  منتج مختار
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editing.showOnHome !== false}
                    onChange={(e) => setEditing({ ...editing, showOnHome: e.target.checked })}
                  />
                  عرض في الرئيسية
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#E5DDD0] pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border border-[#E5DDD0] px-4 py-2 text-xs"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="bg-[#1E1C1A] px-6 py-2 text-xs font-semibold text-white"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ المنتج'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
