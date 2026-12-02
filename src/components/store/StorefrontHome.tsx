import { Heart, ShieldCheck, ShoppingBag, Sparkles, Star, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CLEANSER_IMAGE,
  CREAM_IMAGE,
  HAIR_ELIXIR_IMAGE,
  HERO_BANNER_IMAGE,
  SERUM_IMAGE,
  SPF_IMAGE,
} from '../../data/seedStore';
import { useStore } from '../../lib/storeContext';
import { PRODUCT_CATEGORIES, type ProductCategory } from '../../types/store';
import { PageSectionRenderer } from './PageSectionRenderer';
import { ProductCard } from './ProductCard';

const JOURNAL_ENTRIES = [
  {
    id: 'art-1',
    dateLabel: '14 ماي 2026',
    tag: 'روتين صباحي · إشراقة البشرة',
    title: 'كيف تضاعفين فعالية سيروم الأركان في 3 خطوات',
    excerpt:
      'استعملي السيروم على بشرة رطبة بعد غسول الورد مباشرة لحبس الرطوبة ومنح وجهك نضارة طبيعية تدوم طوال اليوم.',
    image: SERUM_IMAGE,
    url: '/page/morning-routine',
  },
  {
    id: 'art-2',
    dateLabel: '09 ماي 2026',
    tag: 'مكونات نقية · خالٍ من السلفات',
    title: 'صابون وغسول طبيعي لطيف على البشرة الحساسة',
    excerpt:
      'الزيوت المعصورة على البارد وماء ورد قلعة مكونة تحافظ على الحاجز الطبيعي للبشرة وتمنحها نعومة فائقة.',
    image: CLEANSER_IMAGE,
    url: '/about',
  },
  {
    id: 'art-3',
    dateLabel: '02 ماي 2026',
    tag: 'ترطيب عميق · لجميع أنواع البشرة',
    title: 'كريم عضوي ناعم لتجديد حيوية الوجه واليدين',
    excerpt:
      'تركيبة مخملية سريعة الامتصاص تمنحك ملمساً حريرياً مع شحن مجاني 100% لجميع مدن المملكة.',
    image: CREAM_IMAGE,
    url: '/shipping',
  },
];

const IG_GALLERY = [
  SERUM_IMAGE,
  CLEANSER_IMAGE,
  CREAM_IMAGE,
  HAIR_ELIXIR_IMAGE,
  SPF_IMAGE,
  HERO_BANNER_IMAGE,
];

export function StorefrontHome() {
  const { settings, products, addToCart, toggleWishlist, wishlistIds, navigate } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('الكل');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [quickCat, setQuickCat] = useState<
    'الكل' | 'السيرومات' | 'ترطيب البشرة' | 'العناية بالجسم'
  >('الكل');
  const [featuredQty, setFeaturedQty] = useState(1);

  const allVisible = useMemo(() => products.filter((p) => p.visible), [products]);

  const visibleProducts = useMemo(() => {
    const byCat =
      selectedCategory === 'الكل'
        ? allVisible
        : allVisible.filter((p) => p.category === selectedCategory);

    const sorted = [...byCat];
    if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [allVisible, selectedCategory, sortBy]);

  const trendingProducts = allVisible.slice(0, 5);
  const studioShowcase = allVisible.slice(0, 4);
  const compactTabProducts = useMemo(() => {
    const list =
      quickCat === 'الكل' ? allVisible : allVisible.filter((p) => p.category === quickCat);
    return list.slice(0, 8);
  }, [allVisible, quickCat]);

  const quickBuyProduct = allVisible.find((p) => p.featured) || allVisible[0];
  const heroAndFeatures = settings.homePublishedSections.slice(0, 2);
  const spotlightSection = settings.homePublishedSections[2];
  const testimonialAndExtraSections = settings.homePublishedSections.slice(3);

  return (
    <main className="bg-white">
      {/* Bands 1–3: Full-Bleed Editorial Hero + Attached Trust Ribbon + 4-Column Botanical Guarantees */}
      {heroAndFeatures.map((section) => (
        <PageSectionRenderer key={section.id} section={section} />
      ))}

      {/* Band 4: Spotlight Section on Soft Warm Cream */}
      {spotlightSection && <PageSectionRenderer section={spotlightSection} />}

      {/* Band 5: Asymmetrical 2-Row "New & Trending Products" Bento Grid (exact screenshot composition) */}
      {trendingProducts.length >= 5 && (
        <section className="bg-white py-10 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 sm:mb-9 text-center">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                الأكثر اختياراً
              </p>
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                منتجات جديدة والأكثر رواجاً
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12 lg:grid-rows-2">
              {/* Top Small Image Tile 1 */}
              <button
                type="button"
                onClick={() => navigate(`/product/${trendingProducts[0].id}`)}
                className="group relative overflow-hidden bg-[#F7F5F0] text-right lg:col-span-3"
              >
                <img
                  src={trendingProducts[0].image}
                  alt={trendingProducts[0].name}
                  referrerPolicy="no-referrer"
                  className="h-36 sm:h-48 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/90 to-transparent p-3 sm:p-4">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    {trendingProducts[0].category}
                  </p>
                  <h3 className="mt-0.5 font-heading text-sm font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                    {trendingProducts[0].name}
                  </h3>
                  <p className="mt-1 text-[11px] text-[#6C645B] line-clamp-1">
                    {trendingProducts[0].shortDescription}
                  </p>
                </div>
              </button>

              {/* Top Small Image Tile 2 */}
              <button
                type="button"
                onClick={() => navigate(`/product/${trendingProducts[1].id}`)}
                className="group relative overflow-hidden bg-[#F7F5F0] text-right lg:col-span-3"
              >
                <img
                  src={trendingProducts[1].image}
                  alt={trendingProducts[1].name}
                  referrerPolicy="no-referrer"
                  className="h-36 sm:h-48 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/90 to-transparent p-3 sm:p-4">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    {trendingProducts[1].category}
                  </p>
                  <h3 className="mt-0.5 font-heading text-xs sm:text-sm font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                    {trendingProducts[1].name}
                  </h3>
                  <p className="mt-1 hidden sm:block text-[11px] text-[#6C645B] line-clamp-1">
                    {trendingProducts[1].shortDescription}
                  </p>
                </div>
              </button>

              {/* Tall 2-Row Featured Editorial Card */}
              <button
                type="button"
                onClick={() => navigate(`/product/${trendingProducts[2].id}`)}
                className="col-span-2 group relative min-h-[240px] sm:min-h-[280px] overflow-hidden bg-[#F4EFE6] text-right lg:col-span-6 lg:row-span-2"
              >
                <img
                  src={trendingProducts[2].image}
                  alt={trendingProducts[2].name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#FAF8F4]/92 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    إصدار مميز · شحن مجاني
                  </p>
                  <h3 className="mt-1 font-heading text-base sm:text-lg font-bold text-[#1E1C1A] underline decoration-[#8B6E43] underline-offset-4">
                    {trendingProducts[2].name}
                  </h3>
                </div>
              </button>

              {/* Bottom Pure Typographic Tile 3 */}
              <button
                type="button"
                onClick={() => navigate(`/product/${trendingProducts[3].id}`)}
                className="flex flex-col justify-end bg-[#FAF8F4] p-4 sm:p-6 text-right transition-colors hover:bg-[#F3ECE0] lg:col-span-3"
              >
                <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                  نباتي · {trendingProducts[3].category}
                </p>
                <h3 className="mt-1 font-heading text-sm sm:text-base font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                  {trendingProducts[3].name}
                </h3>
                <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-[#6C645B] line-clamp-2">
                  {trendingProducts[3].shortDescription}
                </p>
              </button>

              {/* Bottom Pure Typographic Tile 4 */}
              <button
                type="button"
                onClick={() => navigate(`/product/${trendingProducts[4].id}`)}
                className="flex flex-col justify-end bg-[#FAF8F4] p-4 sm:p-6 text-right transition-colors hover:bg-[#F3ECE0] lg:col-span-3"
              >
                <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                  خالٍ من الكيماويات · {trendingProducts[4].category}
                </p>
                <h3 className="mt-1 font-heading text-sm sm:text-base font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                  {trendingProducts[4].name}
                </h3>
                <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-[#6C645B] line-clamp-2">
                  {trendingProducts[4].shortDescription}
                </p>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Band 6: Slim Warm Sand Promo Ticker Strip (matching Screenshot Band 6) */}
      <div className="bg-[#EDE4D5] px-3 py-2.5 text-center text-[10px] sm:text-[11px] font-semibold tracking-[0.1em] sm:tracking-[0.14em] text-[#4C4238]">
        شحن مجاني 100% لجميع الطلبات · الدفع عند الاستلام · VELOURA · شحن مجاني لجميع المدن
      </div>

      {/* Band 7: 4-Column Minimalist Studio Showcase (exact match to Screenshot Band 7) */}
      {studioShowcase.length > 0 && (
        <section className="bg-white py-11 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 sm:mb-9 text-center">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                الأكثر طلباً
              </p>
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                منتجات VELOURA المختارة
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
              {studioShowcase.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 8 & Band 12 (+ any extra builder sections): Visual Reviews + Quote Carousel */}
      {testimonialAndExtraSections.map((section) => (
        <PageSectionRenderer key={section.id} section={section} />
      ))}

      {/* Band 9: Care Collections Editorial Portrait + 2-Column Borderless Quick Grid */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Editorial Collection Card */}
          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[420px] overflow-hidden bg-[#F3ECE0]">
              <img
                src={HERO_BANNER_IMAGE}
                alt="مجموعات العناية VELOURA"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#1E1C1A]/65 via-transparent to-transparent p-6 text-white">
                <div className="max-w-xs bg-[#3F342A]/55 p-6 backdrop-blur-xs">
                  <h2 className="font-heading text-2xl font-bold">مجموعات العناية</h2>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-100">
                    روتين متكامل لبشرة ناعمة ومشرقة مستوحى من أسرار الجمال المغربي الأصيل.
                  </p>
                  <p
                    className="mt-4 text-xl tracking-[0.2em] text-[#F3ECE0]"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    {settings.storeName}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/#catalog')}
                    className="mt-4 bg-[#E3CCA6] px-6 py-2 text-[11px] font-bold tracking-wider text-[#1E1C1A] transition-colors hover:bg-white"
                  >
                    عرض الكل
                  </button>
                </div>
                <p className="text-[10px] font-medium tracking-wider text-[#F3ECE0]">
                  شحن مجاني 100% لجميع المدن المغربية · الدفع عند الاستلام
                </p>
              </div>
            </div>
          </div>

          {/* Minimalist Filter Tabs + 2-Column Compact Product Grid */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center gap-5 border-b border-[#EFEAE0] pb-3">
              {(['الكل', 'السيرومات', 'ترطيب البشرة', 'العناية بالجسم'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQuickCat(cat)}
                  className={`inline-flex items-center gap-1.5 border-b-2 pb-1 text-xs font-semibold transition-colors ${
                    quickCat === cat
                      ? 'border-[#1E1C1A] text-[#1E1C1A]'
                      : 'border-transparent text-[#7A7167] hover:text-[#1E1C1A]'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-[#8B6E43]" />
                  <span>{cat}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {compactTabProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center gap-3.5 bg-[#FAF8F4] p-2.5 transition-colors hover:bg-[#F3ECE0]"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/product/${prod.id}`)}
                    className="h-16 w-16 shrink-0 overflow-hidden bg-white"
                  >
                    <img
                      src={prod.image}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${prod.id}`)}
                      className="block w-full truncate text-right font-heading text-xs font-bold text-[#1E1C1A] hover:text-[#8B6E43]"
                    >
                      {prod.name}
                    </button>
                    <div className="mt-1 flex items-center gap-0.5 text-[#D99B38]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="h-2.5 w-2.5 fill-current" />
                      ))}
                    </div>
                    <p className="tabular-nums-dh mt-1 text-xs font-semibold text-[#1E1C1A]">
                      {prod.price} {settings.currency}{' '}
                      <span className="font-normal text-[10px] text-[#8B6E43]">· شحن مجاني</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Band 10: Signature Quick-Buy Spotlight (2x2 Borderless Studio Grid + Clean White Card) */}
      {quickBuyProduct && (
        <section className="bg-[#F3ECE0] py-14 sm:py-16">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              {(quickBuyProduct.gallery.length >= 2
                ? quickBuyProduct.gallery.slice(0, 4)
                : [quickBuyProduct.image, HERO_BANNER_IMAGE]
              ).map((img, i) => (
                <div key={i} className="aspect-square overflow-hidden bg-[#FAF8F4]">
                  <img
                    src={img}
                    alt={`${quickBuyProduct.name} ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>

            <div className="bg-white p-7 sm:p-10 lg:col-span-6">
              <p className="text-[11px] font-semibold tracking-wider text-[#8B6E43]">
                {quickBuyProduct.brand} · الأكثر مبيعاً
              </p>
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A]">
                {quickBuyProduct.name}
              </h2>
              <div className="mt-2.5 flex items-center gap-3">
                <span className="tabular-nums-dh text-xl font-bold text-[#1E1C1A]">
                  {quickBuyProduct.price} {settings.currency}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[#6C645B]">
                  <Star className="h-3.5 w-3.5 fill-[#D99B38] text-[#D99B38]" />
                  {quickBuyProduct.rating} ({quickBuyProduct.reviewCount})
                </span>
              </div>
              <p className="mt-3.5 text-xs leading-relaxed text-[#6C645B]">
                {quickBuyProduct.shortDescription}
              </p>

              <div className="mt-6 flex flex-wrap items-stretch gap-3">
                <div className="flex items-center bg-[#FAF8F4]">
                  <button
                    type="button"
                    onClick={() => setFeaturedQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2.5 text-sm font-bold text-[#1E1C1A]"
                  >
                    −
                  </button>
                  <span className="tabular-nums-dh min-w-[2rem] text-center text-xs font-bold">
                    {featuredQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFeaturedQty((q) => Math.min(20, q + 1))}
                    className="px-3.5 py-2.5 text-sm font-bold text-[#1E1C1A]"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => addToCart(quickBuyProduct.id, featuredQty, true)}
                  className="inline-flex flex-1 items-center justify-center gap-2 bg-[#E3CCA6] px-6 py-3 text-xs font-bold text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
                >
                  <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
                  أضيفي إلى السلة
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(quickBuyProduct.id)}
                  aria-label="المفضلة"
                  className="bg-[#FAF8F4] px-3.5 hover:bg-[#EDE4D5]"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      wishlistIds.includes(quickBuyProduct.id)
                        ? 'fill-[#8B6E43] text-[#8B6E43]'
                        : 'text-[#1E1C1A]'
                    }`}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  addToCart(quickBuyProduct.id, featuredQty, false);
                  navigate('/checkout');
                }}
                className="mt-3 w-full bg-[#1E1C1A] py-3 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                اشتري الآن — شحن مجاني 100%
              </button>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3ECE0] pt-4 text-[11px] text-[#6C645B]">
                <span className="inline-flex items-center gap-1.5 text-[#1E1C1A]">
                  <Truck className="h-3.5 w-3.5 text-[#8B6E43]" />
                  شحن مجاني لجميع المدن المغربية
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#1E1C1A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8B6E43]" />
                  الدفع نقداً عند الاستلام
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Band 11: Editorial Brand Wordmark Row */}
      <section className="bg-white py-8 sm:py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div
            className="grid grid-cols-3 items-center gap-4 text-center text-sm sm:text-lg tracking-[0.16em] text-[#5C5349] lg:grid-cols-6"
            style={{ fontFamily: "'Cormorant Garamond', 'IBM Plex Sans Arabic', serif" }}
          >
            <span className="font-semibold">VELOURA</span>
            <span className="italic">Argan Pur</span>
            <span className="font-semibold">BOTANICA</span>
            <span className="italic">Pure Rose</span>
            <span className="font-semibold">ATLAS LAB</span>
            <span className="italic">100% Clean</span>
          </div>
        </div>
      </section>

      {/* Complete 9-Category Filterable Storefront Catalog (#catalog) */}
      <section id="catalog" className="border-t border-[#EFEAE0] bg-white py-11 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE0] pb-5 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                متجر VELOURA
              </p>
              <h2 className="font-heading mt-1 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                التشكيلة الكاملة للعناية المغربية
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="catalog-sort" className="text-xs font-medium text-[#6C645B]">
                ترتيب:
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
                className="border border-[#EAE2D4] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1E1C1A] focus:border-[#8B6E43] focus:outline-none"
              >
                <option value="featured">الأكثر طلباً والمختارات</option>
                <option value="price_asc">السعر: من الأقل إلى الأعلى</option>
                <option value="price_desc">السعر: من الأعلى إلى الأقل</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {PRODUCT_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 px-3.5 sm:px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#1E1C1A] text-white'
                      : 'bg-[#FAF8F4] text-[#4C4238] hover:bg-[#EDE4D5]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {visibleProducts.length === 0 ? (
            <div className="mt-10 bg-[#FAF8F4] px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#6C645B]">
                لا توجد منتجات متاحة في هذا التصنيف حالياً.
              </p>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Band 13: Beauty Journal with Vertical Date Accent (exact match to Screenshot Blog Strip) */}
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">مجلة الجمال</p>
            <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
              دليل VELOURA للعناية اليومية
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {JOURNAL_ENTRIES.map((post) => (
              <article key={post.id} className="group flex flex-col justify-between">
                <div>
                  <div className="flex items-stretch gap-2.5">
                    <span
                      className="shrink-0 select-none text-[10px] font-medium tracking-wider text-[#8C8276]"
                      style={{ writingMode: 'vertical-rl' }}
                    >
                      {post.dateLabel}
                    </span>
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7F5F0]">
                      <img
                        src={post.image}
                        alt={post.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                  <p className="mt-3.5 text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    {post.tag}
                  </p>
                  <h3 className="font-heading mt-1.5 text-base font-bold leading-snug text-[#1E1C1A]">
                    {post.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#6C645B]">{post.excerpt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(post.url)}
                  className="mt-4 w-fit border-b border-[#BDB1A0] pb-0.5 text-[10px] font-semibold tracking-wider text-[#1E1C1A] hover:border-[#8B6E43] hover:text-[#8B6E43]"
                >
                  اقرئي المزيد
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Band 14: Instagram Tag Visual Strip right above Footer */}
      <section className="border-t border-[#EFEAE0] bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-4 items-center gap-3 md:grid-cols-7 md:gap-4">
            <div className="col-span-4 mb-2 text-center md:col-span-3 md:order-2 md:mb-0 md:px-4">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                @VELOURA.MAROC
              </p>
              <h3 className="font-heading mt-1 text-lg font-bold text-[#1E1C1A]">
                شاركينا إطلالتك على إنستغرام
              </h3>
              <p className="mt-1 text-xs text-[#6C645B]">
                تألقي بروتينك اليومي مع منتجات VELOURA واستمتعي بشحن مجاني لكل طلباتك.
              </p>
            </div>

            <div className="col-span-2 grid grid-cols-2 gap-2.5 sm:gap-3 md:col-span-2 md:order-1">
              {IG_GALLERY.slice(0, 2).map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => navigate('/#catalog')}
                  className="aspect-square overflow-hidden bg-[#F7F5F0]"
                >
                  <img
                    src={img}
                    alt={`VELOURA gallery ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </button>
              ))}
            </div>

            <div className="col-span-2 grid grid-cols-2 gap-2.5 sm:gap-3 md:col-span-2 md:order-3">
              {IG_GALLERY.slice(2, 4).map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => navigate('/#catalog')}
                  className="aspect-square overflow-hidden bg-[#F7F5F0]"
                >
                  <img
                    src={img}
                    alt={`VELOURA gallery ${i + 3}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
