import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Droplets,
  FlaskConical,
  Headset,
  Heart,
  Leaf,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BIOTIN_IMAGE,
  CLEANSER_IMAGE,
  COLLAGEN_IMAGE,
  CREAM_IMAGE,
  HAIR_ELIXIR_IMAGE,
  HERO_BANNER_IMAGE,
  OMEGA_ARGAN_IMAGE,
  SERUM_IMAGE,
  SPF_IMAGE,
} from '../../data/seedStore';
import { useStore } from '../../lib/storeContext';
import {
  PRODUCT_CATEGORIES,
  type PageSection,
  type PageSectionItem,
  type ProductCategory,
} from '../../types/store';
import { ProductCard } from './ProductCard';

function FeatureIcon({ name, index = 0 }: { name?: string; index?: number }) {
  const cls = 'h-9 w-9 text-[#1E1C1A]';
  switch (name) {
    case 'truck':
      return <FlaskConical className={cls} strokeWidth={1.15} />;
    case 'shield':
      return <ShieldCheck className={cls} strokeWidth={1.15} />;
    case 'heart':
      return <Droplets className={cls} strokeWidth={1.15} />;
    case 'sparkles':
      return index === 0 ? (
        <Leaf className={cls} strokeWidth={1.15} />
      ) : (
        <Sparkles className={cls} strokeWidth={1.15} />
      );
    default:
      return <Sparkles className={cls} strokeWidth={1.15} />;
  }
}

function getToneClass(tone?: PageSection['backgroundTone']): string {
  switch (tone) {
    case 'champagne':
      return 'bg-[#F3ECE0] text-[#1E1C1A]';
    case 'sand':
      return 'bg-[#EDE4D5] text-[#1E1C1A]';
    case 'dark':
      return 'bg-[#1E1C1A] text-white';
    case 'white':
    default:
      return 'bg-white text-[#1E1C1A]';
  }
}

export function PageSectionRenderer({ section }: { section: PageSection }) {
  const { products, settings, navigate, addToCart, toggleWishlist, wishlistIds } = useStore();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quickCat, setQuickCat] = useState<
    'الكل' | 'المكملات الغذائية' | 'السيرومات' | 'ترطيب البشرة' | 'العناية بالجسم'
  >('الكل');
  const [featuredQty, setFeaturedQty] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('الكل');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');

  useEffect(() => {
    const handler = (event: Event) => {
      const cat = (event as CustomEvent<ProductCategory>).detail;
      if (cat) setSelectedCategory(cat);
    };
    window.addEventListener('veloura:filter-category', handler);
    return () => window.removeEventListener('veloura:filter-category', handler);
  }, []);

  const allVisible = useMemo(() => products.filter((p) => p.visible), [products]);

  const catalogProducts = useMemo(() => {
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

  if (!section.visible) return null;
  const toneClass = getToneClass(section.backgroundTone);
  const isDark = section.backgroundTone === 'dark';

  switch (section.type) {
    case 'hero':
    case 'brand_hero': {
      return (
        <>
          <section className="relative flex min-h-[430px] items-center overflow-hidden bg-[#F4EFE6] text-[#1E1C1A] sm:min-h-[500px] lg:min-h-[550px]">
            {/* Full-Bleed Edge-to-Edge Editorial Campaign Image on ALL viewports */}
            {section.image && (
              <div className="pointer-events-none absolute inset-0">
                <img
                  src={section.image}
                  alt={section.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-left sm:object-center lg:object-left"
                />
                <div className="absolute inset-0 bg-gradient-to-l from-[#F6F1E8]/94 via-[#F6F1E8]/76 to-[#F6F1E8]/28 lg:from-[#F6F1E8]/95 lg:via-[#F6F1E8]/72 lg:to-transparent" />
              </div>
            )}

            <div className="relative mx-auto flex w-full max-w-7xl items-center px-5 py-12 sm:px-8 lg:py-20">
              <div className="max-w-[295px] sm:max-w-lg">
                {section.subtitle && (
                  <p className="text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                    {section.subtitle}
                  </p>
                )}
                <h1 className="font-heading mt-2.5 text-2xl font-bold leading-[1.24] text-[#1E1C1A] sm:mt-3 sm:text-4xl lg:text-[42px]">
                  {section.title}
                </h1>
                {section.body && (
                  <p className="mt-3 max-w-md text-xs leading-relaxed text-[#4C4238] sm:mt-4 sm:text-sm sm:text-[#5C5349]">
                    {section.body}
                  </p>
                )}
                {section.ctaLabel && (
                  <div className="mt-6 sm:mt-7">
                    <button
                      type="button"
                      onClick={() => navigate(section.ctaUrl || '#catalog')}
                      className="inline-flex min-h-[42px] sm:min-h-[44px] items-center justify-center bg-[#E3CCA6] px-6 sm:px-8 py-2.5 sm:py-3 text-xs font-bold tracking-wider text-[#1E1C1A] shadow-sm transition-colors hover:bg-[#1E1C1A] hover:text-white"
                    >
                      {section.ctaLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {section.type === 'hero' && (
            <section className="relative bg-[#EDE4D5] py-4 sm:py-5">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px -translate-y-1/2 bg-[#DACDBA] sm:block" />
              <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3 sm:gap-8">
                  <div className="flex items-center justify-start sm:justify-center gap-3 bg-[#EDE4D5] px-2 sm:px-4 py-1">
                    <Truck className="h-5 w-5 shrink-0 text-[#4C4238]" strokeWidth={1.3} />
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                        التوصيل السريع
                      </p>
                      <p className="font-heading font-semibold text-[#1E1C1A]">
                        شحن مجاني 100% لجميع المدن
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-start sm:justify-center gap-3 bg-[#EDE4D5] px-2 sm:px-4 py-1">
                    <Headset className="h-5 w-5 shrink-0 text-[#4C4238]" strokeWidth={1.3} />
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                        مرافقة متواصلة
                      </p>
                      <p className="font-heading font-semibold text-[#1E1C1A]">
                        استشارة ومساعدة 24/7
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-start sm:justify-center gap-3 bg-[#EDE4D5] px-2 sm:px-4 py-1">
                    <PackageCheck className="h-5 w-5 shrink-0 text-[#4C4238]" strokeWidth={1.3} />
                    <div>
                      <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                        ثقة وأمان
                      </p>
                      <p className="font-heading font-semibold text-[#1E1C1A]">
                        تغليف آمن والدفع عند الاستلام
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      );
    }

    case 'offers': {
      const items = section.items || [];
      if (items.length === 0) return null;
      const gridCols =
        items.length === 1
          ? 'grid-cols-1 max-w-4xl mx-auto'
          : items.length === 2
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

      return (
        <section className={`${toneClass} py-12 sm:py-16 border-b border-[#EFEAE0]`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 sm:mb-10 text-center">
              {section.subtitle && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  <Tag className="h-3.5 w-3.5" />
                  <span>{section.subtitle}</span>
                </p>
              )}
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                {section.title || 'عروضنا الحصرية'}
              </h2>
              {section.body && (
                <p className="mx-auto mt-2.5 max-w-2xl text-xs sm:text-sm leading-relaxed text-[#6C645B]">
                  {section.body}
                </p>
              )}
            </div>

            <div className={`grid gap-6 ${gridCols}`}>
              {items.map((offer) => {
                const linkedProduct =
                  products.find((p) => p.id === offer.productId) || products[0];
                const displayImage = offer.image || linkedProduct?.image || HERO_BANNER_IMAGE;
                const offerPrice =
                  typeof offer.offerPrice === 'number' && offer.offerPrice > 0
                    ? offer.offerPrice
                    : linkedProduct?.price || 0;
                const originalPrice =
                  typeof offer.originalPrice === 'number' && offer.originalPrice > 0
                    ? offer.originalPrice
                    : linkedProduct?.compareAtPrice || 0;
                const savings =
                  originalPrice > offerPrice ? Math.round(originalPrice - offerPrice) : 0;
                const pctOff =
                  originalPrice > offerPrice
                    ? Math.round(((originalPrice - offerPrice) / originalPrice) * 100)
                    : 0;
                const badgeText =
                  offer.badge?.trim() || (pctOff > 0 ? `خصم ${pctOff}%` : 'عرض خاص');
                const targetUrl = offer.productId
                  ? `/product/${offer.productId}`
                  : offer.ctaUrl || (linkedProduct ? `/product/${linkedProduct.id}` : '#catalog');

                return (
                  <article
                    key={offer.id}
                    className="group flex flex-col border border-[#E6DAC5] bg-[#FAF8F4] transition-all duration-300 hover:border-[#8B6E43] hover:shadow-[0_14px_34px_rgba(30,28,26,0.08)]"
                  >
                    {/* Visual Offer Frame */}
                    <button
                      type="button"
                      onClick={() => navigate(targetUrl)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3ECE0] text-right"
                    >
                      <img
                        src={displayImage}
                        alt={offer.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1E1C1A]/35 via-transparent to-transparent" />

                      {/* Gold Luxury Promo Ribbon */}
                      <span className="absolute top-3 right-3 bg-[#1E1C1A] px-3 py-1 text-[11px] font-bold tracking-wide text-[#F4EBD9]">
                        {badgeText}
                      </span>
                    </button>

                    {/* Offer Details Body */}
                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                      <div>
                        {offer.subtitle && (
                          <p className="text-[11px] font-semibold text-[#8B6E43]">
                            {offer.subtitle}
                          </p>
                        )}
                        <h3 className="font-heading mt-1 text-lg font-bold leading-snug text-[#1E1C1A]">
                          {offer.title}
                        </h3>
                        {offer.description && (
                          <p className="mt-2 text-xs leading-relaxed text-[#6C645B] line-clamp-3">
                            {offer.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 border-t border-[#E8DEC8] pt-4">
                        {offerPrice > 0 && (
                          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-baseline gap-2.5">
                              <span className="tabular-nums-dh text-xl font-bold text-[#1E1C1A]">
                                {offerPrice} {settings.currency}
                              </span>
                              {originalPrice > offerPrice && (
                                <span className="tabular-nums-dh text-xs text-[#8C8276] line-through">
                                  {originalPrice} {settings.currency}
                                </span>
                              )}
                            </div>
                            {savings > 0 && (
                              <span className="tabular-nums-dh bg-[#EDE4D5] px-2.5 py-0.5 text-[11px] font-bold text-[#6E532C]">
                                وفّري {savings} {settings.currency}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-stretch gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(targetUrl)}
                            className="inline-flex flex-1 min-h-[42px] items-center justify-center gap-2 bg-[#1E1C1A] px-4 py-2.5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#8B6E43]"
                          >
                            <span>{offer.ctaLabel || 'عرض تفاصيل العرض'}</span>
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>

                          {linkedProduct && (
                            <button
                              type="button"
                              onClick={() => addToCart(linkedProduct.id, 1, true)}
                              aria-label="أضيفي العرض إلى السلة"
                              title="أضيفي إلى السلة مباشرة"
                              className="inline-flex min-h-[42px] items-center justify-center border border-[#D4BA90] bg-[#E3CCA6]/60 px-3.5 text-[#1E1C1A] transition-colors hover:bg-[#E3CCA6]"
                            >
                              <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case 'supplements_showcase': {
      const supplementCatalog = allVisible.filter((p) => p.category === 'المكملات الغذائية');
      const items: PageSectionItem[] =
        section.items && section.items.length > 0
          ? section.items
          : supplementCatalog.map((prod, idx) => ({
              id: prod.id,
              title: prod.name,
              subtitle: prod.sizeLabel || prod.brand,
              image:
                prod.image ||
                [COLLAGEN_IMAGE, BIOTIN_IMAGE, OMEGA_ARGAN_IMAGE][idx % 3],
              productId: prod.id,
              offerPrice: prod.price,
              originalPrice: prod.compareAtPrice,
              ctaLabel: 'التفاصيل',
            }));

      const darkCanvas = section.backgroundTone === 'dark';
      const surfaceClass = darkCanvas
        ? 'bg-[#1E1C1A] text-[#FAF6EE] border-[#2E2923]'
        : section.backgroundTone === 'white'
        ? 'bg-white text-[#1E1C1A] border-[#ECE3D3]'
        : section.backgroundTone === 'sand'
        ? 'bg-[#F2EAE0] text-[#1E1C1A] border-[#E4D8C6]'
        : 'bg-[#FAF6EE] text-[#1E1C1A] border-[#ECE3D3]';

      return (
        <section className={`${surfaceClass} border-y py-14 sm:py-20`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Minimalist Editorial Header */}
            <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#8B6E43]">
                  {section.subtitle || 'الجمال من الداخل'}
                </p>
                <h2
                  className={`font-heading mt-1.5 text-2xl font-bold leading-snug sm:text-3xl [text-wrap:balance] ${
                    darkCanvas ? 'text-[#FAF5EC]' : 'text-[#1E1C1A]'
                  }`}
                >
                  {section.title || 'مكملات VELOURA الغذائية'}
                </h2>
                {section.body && (
                  <p
                    className={`mt-2 max-w-xl text-xs leading-relaxed sm:text-sm ${
                      darkCanvas ? 'text-[#C8BEB0]' : 'text-[#6C645B]'
                    }`}
                  >
                    {section.body}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent<ProductCategory>('veloura:filter-category', {
                      detail: 'المكملات الغذائية',
                    })
                  );
                  navigate(section.ctaUrl || '#catalog');
                }}
                className={`inline-flex shrink-0 items-center gap-2 border-b pb-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  darkCanvas
                    ? 'border-[#E3CCA6] text-[#E3CCA6] hover:border-white hover:text-white'
                    : 'border-[#1E1C1A] text-[#1E1C1A] hover:border-[#8B6E43] hover:text-[#8B6E43]'
                }`}
              >
                <span>{section.ctaLabel || 'تصفحي الكل'}</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Clean 3-Column Gallery Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {items.map((item, idx) => {
                const linkedProduct =
                  products.find((p) => p.id === item.productId) || supplementCatalog[idx];
                const displayImage =
                  item.image ||
                  linkedProduct?.image ||
                  [COLLAGEN_IMAGE, BIOTIN_IMAGE, OMEGA_ARGAN_IMAGE][idx % 3];
                const price =
                  typeof item.offerPrice === 'number' && item.offerPrice > 0
                    ? item.offerPrice
                    : linkedProduct?.price || 0;
                const compareAt =
                  typeof item.originalPrice === 'number' && item.originalPrice > 0
                    ? item.originalPrice
                    : linkedProduct?.compareAtPrice || 0;
                const detailUrl = item.productId
                  ? `/product/${item.productId}`
                  : linkedProduct
                  ? `/product/${linkedProduct.id}`
                  : '#catalog';
                const kicker = item.subtitle || item.tag || linkedProduct?.sizeLabel;

                return (
                  <article
                    key={item.id}
                    className={`group flex flex-col border transition-all duration-300 hover:-translate-y-0.5 ${
                      darkCanvas
                        ? 'border-[#332C24] bg-[#25201B] hover:border-[#C8A670]'
                        : 'border-[#EAE0CF] bg-white hover:border-[#C5AF8B]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7F3EB]">
                      <button
                        type="button"
                        onClick={() => navigate(detailUrl)}
                        className="block h-full w-full focus-visible:outline-2 focus-visible:outline-[#8B6E43]"
                      >
                        <img
                          src={displayImage}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </button>

                      {linkedProduct && (
                        <button
                          type="button"
                          onClick={() => addToCart(linkedProduct.id, 1, true)}
                          aria-label={`أضيفي ${item.title} إلى السلة`}
                          className="absolute inset-x-0 bottom-0 flex h-9 items-center justify-center gap-1.5 bg-[#E3CCA6]/95 text-[11px] font-semibold text-[#1E1C1A] opacity-100 transition-all duration-200 hover:bg-[#1E1C1A] hover:text-white lg:translate-y-full lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>أضيفي للسلة</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        {kicker && (
                          <p className="truncate text-[11px] font-medium text-[#8B6E43]">
                            {kicker}
                          </p>
                        )}
                        <h3
                          className={`font-heading mt-1 text-base font-bold leading-snug line-clamp-1 ${
                            darkCanvas ? 'text-[#FAF5EC]' : 'text-[#1E1C1A]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => navigate(detailUrl)}
                            className="text-right transition-colors hover:text-[#8B6E43]"
                          >
                            {item.title}
                          </button>
                        </h3>
                      </div>

                      <div
                        className={`mt-4 flex items-center justify-between gap-3 border-t pt-3.5 ${
                          darkCanvas ? 'border-[#332C24]' : 'border-[#F1EAE0]'
                        }`}
                      >
                        {price > 0 ? (
                          <div className="flex items-baseline gap-2">
                            <span
                              className={`tabular-nums-dh text-base font-bold ${
                                darkCanvas ? 'text-[#FAF5EC]' : 'text-[#1E1C1A]'
                              }`}
                            >
                              {price} {settings.currency}
                            </span>
                            {compareAt > price && (
                              <span className="tabular-nums-dh text-xs text-[#8C8276] line-through">
                                {compareAt} {settings.currency}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span />
                        )}

                        <button
                          type="button"
                          onClick={() => navigate(detailUrl)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            darkCanvas
                              ? 'text-[#E3CCA6] hover:text-white'
                              : 'text-[#1E1C1A] hover:text-[#8B6E43]'
                          }`}
                        >
                          <span>{item.ctaLabel || 'التفاصيل'}</span>
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case 'features_icons': {
      const items = section.items || [];
      return (
        <section className={`${toneClass} py-10 sm:py-16`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-6 sm:gap-10 lg:grid-cols-4">
              {items.map((item, idx) => (
                <div key={item.id} className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center">
                    <FeatureIcon name={item.icon} index={idx} />
                  </div>
                  <h3 className="mt-4 font-heading text-sm font-bold text-[#1E1C1A]">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-2 text-xs leading-relaxed text-[#7A7167]">
                      {item.description}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate(item.ctaUrl || '/about')}
                    className="mt-3.5 inline-block border-b border-[#BDB1A0] pb-0.5 text-[10px] font-semibold tracking-wider text-[#1E1C1A] transition-colors hover:border-[#8B6E43] hover:text-[#8B6E43]"
                  >
                    اقرئي المزيد
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case 'product_spotlight': {
      const targetProduct =
        products.find((p) => p.id === section.productId) || products[0];
      if (!targetProduct) return null;
      return (
        <section className="bg-[#F3ECE0] py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
            <div className="order-1 lg:col-span-6">
              <div className="relative mx-auto max-w-md bg-[#E7DAC5]/75 p-6 sm:p-8">
                <div className="aspect-[4/4] w-full overflow-hidden bg-[#F7F4EE]">
                  <img
                    src={section.image || targetProduct.image}
                    alt={targetProduct.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="order-2 lg:col-span-6">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                {section.subtitle || targetProduct.brand}
              </p>
              <h2 className="font-heading mt-2.5 text-2xl font-bold leading-snug text-[#1E1C1A] sm:text-3xl">
                {section.title || targetProduct.name}
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed text-[#6C645B]">
                {section.body || targetProduct.description}
              </p>

              <div className="mt-7 grid grid-cols-2 gap-4 text-xs font-medium text-[#1E1C1A]">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4C3A8] bg-[#FAF6EE]">
                    <Sparkles className="h-4 w-4 text-[#4C4238]" strokeWidth={1.3} />
                  </span>
                  <span>نتائج ناعمة ومشرقة</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4C3A8] bg-[#FAF6EE]">
                    <Droplets className="h-4 w-4 text-[#4C4238]" strokeWidth={1.3} />
                  </span>
                  <span>خالٍ من السلفات</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4C3A8] bg-[#FAF6EE]">
                    <ShieldCheck className="h-4 w-4 text-[#4C4238]" strokeWidth={1.3} />
                  </span>
                  <span>خالٍ من البارابين</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4C3A8] bg-[#FAF6EE]">
                    <Leaf className="h-4 w-4 text-[#4C4238]" strokeWidth={1.3} />
                  </span>
                  <span>نباتي مغربي 100%</span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => addToCart(targetProduct.id, 1, true)}
                  className="min-h-[44px] bg-[#E3CCA6] px-7 py-2.5 text-xs font-bold tracking-wide text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
                >
                  {section.ctaLabel || 'تسوقي VELOURA'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/product/${targetProduct.id}`)}
                  className="inline-flex items-center gap-1.5 border border-[#CBB692] bg-white/75 px-5 py-2.5 text-xs font-semibold text-[#1E1C1A] transition-colors hover:bg-white"
                >
                  <span>تفاصيل المنتج</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
                >
                  <MessageCircle className="h-4 w-4 text-[#4C4238]" strokeWidth={1.5} />
                  <span>تحدثي معنا</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      );
    }

    case 'trending_bento': {
      const trendingProducts = allVisible.slice(0, 5);
      if (trendingProducts.length < 3) return null;
      const p0 = trendingProducts[0];
      const p1 = trendingProducts[1] || p0;
      const p2 = trendingProducts[2] || p0;
      const p3 = trendingProducts[3] || p1;
      const p4 = trendingProducts[4] || p2;

      return (
        <section className={`${toneClass} py-10 sm:py-16`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 sm:mb-9 text-center">
              {section.subtitle && (
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  {section.subtitle}
                </p>
              )}
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                {section.title || 'منتجات جديدة والأكثر رواجاً'}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12 lg:grid-rows-2">
              <button
                type="button"
                onClick={() => navigate(`/product/${p0.id}`)}
                className="group relative overflow-hidden bg-[#F7F5F0] text-right lg:col-span-3"
              >
                <img
                  src={p0.image}
                  alt={p0.name}
                  referrerPolicy="no-referrer"
                  className="h-36 sm:h-48 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/90 to-transparent p-3 sm:p-4">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    {p0.category}
                  </p>
                  <h3 className="mt-0.5 font-heading text-xs sm:text-sm font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                    {p0.name}
                  </h3>
                  <p className="mt-1 hidden sm:block text-[11px] text-[#6C645B] line-clamp-1">
                    {p0.shortDescription}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/product/${p1.id}`)}
                className="group relative overflow-hidden bg-[#F7F5F0] text-right lg:col-span-3"
              >
                <img
                  src={p1.image}
                  alt={p1.name}
                  referrerPolicy="no-referrer"
                  className="h-36 sm:h-48 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/90 to-transparent p-3 sm:p-4">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    {p1.category}
                  </p>
                  <h3 className="mt-0.5 font-heading text-xs sm:text-sm font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                    {p1.name}
                  </h3>
                  <p className="mt-1 hidden sm:block text-[11px] text-[#6C645B] line-clamp-1">
                    {p1.shortDescription}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/product/${p2.id}`)}
                className="col-span-2 group relative min-h-[240px] sm:min-h-[280px] overflow-hidden bg-[#F4EFE6] text-right lg:col-span-6 lg:row-span-2"
              >
                <img
                  src={section.image || p2.image}
                  alt={p2.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#FAF8F4]/92 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                  <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                    إصدار مميز · {settings.storeName}
                  </p>
                  <h3 className="mt-1 font-heading text-base sm:text-lg font-bold text-[#1E1C1A] underline decoration-[#8B6E43] underline-offset-4">
                    {p2.name}
                  </h3>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/product/${p3.id}`)}
                className="flex flex-col justify-end bg-[#FAF8F4] p-4 sm:p-6 text-right transition-colors hover:bg-[#F3ECE0] lg:col-span-3"
              >
                <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                  نباتي · {p3.category}
                </p>
                <h3 className="mt-1 font-heading text-sm sm:text-base font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                  {p3.name}
                </h3>
                <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-[#6C645B] line-clamp-2">
                  {p3.shortDescription}
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigate(`/product/${p4.id}`)}
                className="flex flex-col justify-end bg-[#FAF8F4] p-4 sm:p-6 text-right transition-colors hover:bg-[#F3ECE0] lg:col-span-3"
              >
                <p className="text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                  خالٍ من الكيماويات · {p4.category}
                </p>
                <h3 className="mt-1 font-heading text-sm sm:text-base font-bold text-[#1E1C1A] underline decoration-[#D4BA90] underline-offset-4">
                  {p4.name}
                </h3>
                <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-[#6C645B] line-clamp-2">
                  {p4.shortDescription}
                </p>
              </button>
            </div>
          </div>
        </section>
      );
    }

    case 'care_collections': {
      const compactTabProducts = (
        quickCat === 'الكل' ? allVisible : allVisible.filter((p) => p.category === quickCat)
      ).slice(0, 8);
      return (
        <section className={`${toneClass} py-12 sm:py-16`}>
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[380px] sm:min-h-[420px] overflow-hidden bg-[#F3ECE0]">
                <img
                  src={section.image || HERO_BANNER_IMAGE}
                  alt={section.title || 'مجموعات العناية'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#1E1C1A]/65 via-transparent to-transparent p-6 text-white">
                  <div className="max-w-xs bg-[#3F342A]/60 p-6 backdrop-blur-xs">
                    <h2 className="font-heading text-2xl font-bold">
                      {section.title || 'مجموعات العناية'}
                    </h2>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-100">
                      {section.body ||
                        'روتين متكامل لبشرة ناعمة ومشرقة مستوحى من أسرار الجمال المغربي الأصيل.'}
                    </p>
                    <p
                      className="mt-4 text-xl tracking-[0.2em] text-[#F3ECE0]"
                      style={{ fontFamily: "'Cormorant Garamond', serif" }}
                    >
                      {section.subtitle || settings.storeName}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(section.ctaUrl || '#catalog')}
                      className="mt-4 bg-[#E3CCA6] px-6 py-2 text-[11px] font-bold tracking-wider text-[#1E1C1A] transition-colors hover:bg-white"
                    >
                      {section.ctaLabel || 'عرض الكل'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center gap-4 sm:gap-5 border-b border-[#EFEAE0] pb-3">
                {(
                  [
                    'الكل',
                    'المكملات الغذائية',
                    'السيرومات',
                    'ترطيب البشرة',
                    'العناية بالجسم',
                  ] as const
                ).map((cat) => (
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
                        {prod.price} {settings.currency}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case 'quick_buy': {
      const quickBuyProduct =
        allVisible.find((p) => p.id === section.productId) ||
        allVisible.find((p) => p.featured) ||
        allVisible[0];
      if (!quickBuyProduct) return null;

      return (
        <section className="bg-[#F3ECE0] py-12 sm:py-16">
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

            <div className="bg-white p-6 sm:p-10 lg:col-span-6">
              <p className="text-[11px] font-semibold tracking-wider text-[#8B6E43]">
                {quickBuyProduct.brand} · {section.subtitle || 'الأكثر مبيعاً'}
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
                {section.ctaLabel || 'اشتري الآن'}
              </button>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3ECE0] pt-4 text-[11px] text-[#6C645B]">
                <span className="inline-flex items-center gap-1.5 text-[#1E1C1A]">
                  <Truck className="h-3.5 w-3.5 text-[#8B6E43]" />
                  توصيل سريع خلال 24-48 ساعة
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#1E1C1A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#8B6E43]" />
                  الدفع نقداً عند الاستلام
                </span>
              </div>
            </div>
          </div>
        </section>
      );
    }

    case 'brands_bar': {
      const items =
        section.items && section.items.length > 0
          ? section.items
          : [
              { id: 'b1', title: 'VELOURA' },
              { id: 'b2', title: 'Argan Pur' },
              { id: 'b3', title: 'BOTANICA' },
              { id: 'b4', title: 'Pure Rose' },
              { id: 'b5', title: 'ATLAS LAB' },
              { id: 'b6', title: '100% Clean' },
            ];
      return (
        <section className={`${toneClass} py-8 sm:py-10`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div
              className="grid grid-cols-3 items-center gap-4 text-center text-sm sm:text-lg tracking-[0.16em] text-[#5C5349] lg:grid-cols-6"
              style={{ fontFamily: "'Cormorant Garamond', 'IBM Plex Sans Arabic', serif" }}
            >
              {items.map((item, idx) => (
                <span key={item.id} className={idx % 2 === 0 ? 'font-semibold' : 'italic'}>
                  {item.title}
                </span>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case 'catalog': {
      return (
        <section id="catalog" className="border-t border-[#EFEAE0] bg-white py-11 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#EFEAE0] pb-5 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  {section.subtitle || `متجر ${settings.storeName}`}
                </p>
                <h2 className="font-heading mt-1 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                  {section.title || 'التشكيلة الكاملة للعناية المغربية'}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <label htmlFor="catalog-sort" className="text-xs font-medium text-[#6C645B]">
                  ترتيب:
                </label>
                <select
                  id="catalog-sort"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')
                  }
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

            {catalogProducts.length === 0 ? (
              <div className="mt-10 bg-[#FAF8F4] px-6 py-12 text-center">
                <p className="text-sm font-medium text-[#6C645B]">
                  لا توجد منتجات متاحة في هذا التصنيف حالياً.
                </p>
              </div>
            ) : (
              <div className="mt-7 grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
                {catalogProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    case 'journal': {
      const items =
        section.items && section.items.length > 0
          ? section.items
          : [
              {
                id: 'art-1',
                tag: '14 ماي 2026',
                subtitle: 'روتين صباحي · إشراقة البشرة',
                title: 'كيف تضاعفين فعالية سيروم الأركان في 3 خطوات',
                description:
                  'استعملي السيروم على بشرة رطبة بعد غسول الورد مباشرة لحبس الرطوبة ومنح وجهك نضارة طبيعية تدوم طوال اليوم.',
                image: SERUM_IMAGE,
                ctaLabel: 'اقرئي المزيد',
                ctaUrl: '/page/morning-routine',
              },
              {
                id: 'art-2',
                tag: '09 ماي 2026',
                subtitle: 'مكونات نقية · خالٍ من السلفات',
                title: 'صابون وغسول طبيعي لطيف على البشرة الحساسة',
                description:
                  'الزيوت المعصورة على البارد وماء ورد قلعة مكونة تحافظ على الحاجز الطبيعي للبشرة وتمنحها نعومة فائقة.',
                image: CLEANSER_IMAGE,
                ctaLabel: 'اقرئي المزيد',
                ctaUrl: '/about',
              },
              {
                id: 'art-3',
                tag: '02 ماي 2026',
                subtitle: 'ترطيب عميق · لجميع أنواع البشرة',
                title: 'كريم عضوي ناعم لتجديد حيوية الوجه واليدين',
                description:
                  'تركيبة مخملية سريعة الامتصاص غنية بالسيراميد وزيت التين الشوكي تمنح بشرتك نعومة حريرية.',
                image: CREAM_IMAGE,
                ctaLabel: 'اقرئي المزيد',
                ctaUrl: '/shipping',
              },
            ];

      return (
        <section className={`${toneClass} py-14 sm:py-16`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 text-center">
              {section.subtitle && (
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  {section.subtitle}
                </p>
              )}
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                {section.title || 'دليل VELOURA للعناية اليومية'}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              {items.map((post) => (
                <article key={post.id} className="group flex flex-col justify-between">
                  <div>
                    <div className="flex items-stretch gap-2.5">
                      {post.tag && (
                        <span
                          className="shrink-0 select-none text-[10px] font-medium tracking-wider text-[#8C8276]"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          {post.tag}
                        </span>
                      )}
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7F5F0]">
                        <img
                          src={post.image || SERUM_IMAGE}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                    {post.subtitle && (
                      <p className="mt-3.5 text-[10px] font-semibold tracking-wider text-[#8B6E43]">
                        {post.subtitle}
                      </p>
                    )}
                    <h3 className="font-heading mt-1.5 text-base font-bold leading-snug text-[#1E1C1A]">
                      {post.title}
                    </h3>
                    {post.description && (
                      <p className="mt-2 text-xs leading-relaxed text-[#6C645B]">
                        {post.description}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(post.ctaUrl || '/about')}
                    className="mt-4 w-fit border-b border-[#BDB1A0] pb-0.5 text-[10px] font-semibold tracking-wider text-[#1E1C1A] hover:border-[#8B6E43] hover:text-[#8B6E43]"
                  >
                    {post.ctaLabel || 'اقرئي المزيد'}
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case 'instagram_strip': {
      const photos =
        section.items && section.items.length > 0
          ? section.items.map((i) => i.image || SERUM_IMAGE)
          : [SERUM_IMAGE, CLEANSER_IMAGE, CREAM_IMAGE, HAIR_ELIXIR_IMAGE];

      return (
        <section className="border-t border-[#EFEAE0] bg-white py-10 sm:py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-4 items-center gap-3 md:grid-cols-7 md:gap-4">
              <div className="col-span-4 mb-2 text-center md:col-span-3 md:order-2 md:mb-0 md:px-4">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  {section.subtitle || '@VELOURA.MAROC'}
                </p>
                <h3 className="font-heading mt-1 text-lg font-bold text-[#1E1C1A]">
                  {section.title || 'شاركينا إطلالتك على إنستغرام'}
                </h3>
                <p className="mt-1 text-xs text-[#6C645B]">
                  {section.body ||
                    'تألقي بروتينك اليومي وشاركينا لحظات عنايتك مع تشكيلة VELOURA.'}
                </p>
              </div>

              <div className="col-span-2 grid grid-cols-2 gap-2.5 sm:gap-3 md:col-span-2 md:order-1">
                {photos.slice(0, 2).map((img, i) => (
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
                {(photos.slice(2, 4).length > 0 ? photos.slice(2, 4) : [SPF_IMAGE, HERO_BANNER_IMAGE]).map(
                  (img, i) => (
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
                  )
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case 'testimonials': {
      const items = section.items || [];
      const activeQuote = items[quoteIdx % Math.max(1, items.length)];
      return (
        <>
          <section className="bg-[#F3ECE0] py-14 sm:py-16">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 text-center">
                {section.subtitle && (
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                    {section.subtitle}
                  </p>
                )}
                <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                  {section.title}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {items.map((item) => (
                  <article key={item.id} className="group">
                    {item.image && (
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#E7DAC5]">
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    )}
                    <div className="pt-3.5 text-center">
                      <div className="flex items-center justify-center gap-0.5 text-[#D99B38]">
                        {Array.from({ length: item.rating || 5 }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </div>
                      <h3 className="mt-1.5 font-heading text-xs font-bold text-[#1E1C1A]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[11px] text-[#6C645B]">
                        {item.author || 'عميلة VELOURA'}
                        {item.city ? ` · ${item.city}` : ''}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {activeQuote && items.length > 0 && (
            <section className="bg-[#FAF8F4] py-14 sm:py-16">
              <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  ماذا تقول عميلاتنا
                </p>
                <h3 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A]">
                  تجارب ملهمة مع VELOURA
                </h3>
                <div className="mt-3 flex items-center justify-center gap-1 text-[#D99B38]">
                  {Array.from({ length: activeQuote.rating || 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 sm:gap-8">
                  <button
                    type="button"
                    aria-label="السابق"
                    onClick={() => setQuoteIdx((idx) => (idx - 1 + items.length) % items.length)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={1.4} />
                  </button>

                  <p className="font-heading text-sm font-medium leading-relaxed text-[#4A433B] sm:text-base">
                    &ldquo;{activeQuote.description || activeQuote.title}&rdquo;
                  </p>

                  <button
                    type="button"
                    aria-label="التالي"
                    onClick={() => setQuoteIdx((idx) => (idx + 1) % items.length)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={1.4} />
                  </button>
                </div>

                <div className="mt-5 flex flex-col items-center">
                  {activeQuote.image && (
                    <img
                      src={activeQuote.image}
                      alt={activeQuote.author || 'عميلة VELOURA'}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  )}
                  <p className="mt-2 text-xs font-bold tracking-wider text-[#1E1C1A]">
                    {activeQuote.author || 'عميلة VELOURA'}
                    {activeQuote.city ? ` · ${activeQuote.city}` : ''}
                  </p>
                </div>
              </div>
            </section>
          )}
        </>
      );
    }

    case 'announcement': {
      return (
        <div className="bg-[#EDE4D5] px-3 py-2.5 text-center text-[10px] sm:text-[11px] font-semibold tracking-[0.1em] sm:tracking-[0.14em] text-[#4C4238]">
          {section.title}
        </div>
      );
    }

    case 'banner':
    case 'cta': {
      return (
        <section className={`${toneClass} relative overflow-hidden py-12 sm:py-16`}>
          {section.image && (
            <div className="pointer-events-none absolute inset-0 opacity-20">
              <img
                src={section.image}
                alt={section.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            {section.subtitle && (
              <p
                className={`text-xs font-semibold ${
                  isDark ? 'text-[#E3CCA6]' : 'text-[#8B6E43]'
                }`}
              >
                {section.subtitle}
              </p>
            )}
            <h2 className="font-heading mt-2 text-2xl font-bold sm:text-3xl">
              {section.title}
            </h2>
            {section.body && (
              <p
                className={`mx-auto mt-3 max-w-2xl text-sm leading-relaxed ${
                  isDark ? 'text-neutral-300' : 'text-[#6C645B]'
                }`}
              >
                {section.body}
              </p>
            )}
            {section.ctaLabel && (
              <button
                type="button"
                onClick={() => navigate(section.ctaUrl || '#catalog')}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#E3CCA6] px-8 py-2.5 text-xs font-bold text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
              >
                {section.ctaLabel}
              </button>
            )}
          </div>
        </section>
      );
    }

    case 'carousel':
    case 'grid':
    case 'category_spotlight': {
      const filtered =
        section.category && section.category !== 'الكل'
          ? allVisible.filter((p) => p.category === section.category)
          : allVisible.slice(0, 4);
      return (
        <section className={`${toneClass} py-11 sm:py-16`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-7 sm:mb-9 text-center">
              {section.subtitle && (
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                  {section.subtitle}
                </p>
              )}
              <h2 className="font-heading mt-1.5 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
                {section.title}
              </h2>
            </div>
            <div
              className={
                section.type === 'carousel'
                  ? 'flex gap-4 overflow-x-auto pb-2 no-scrollbar'
                  : 'grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4'
              }
            >
              {filtered.map((product) => (
                <div
                  key={product.id}
                  className={section.type === 'carousel' ? 'min-w-[230px] flex-1' : ''}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case 'list': {
      const lines = (section.items || []).length
        ? section.items!.map((i) => i.title)
        : (section.body || '').split('\n').filter(Boolean);
      return (
        <section className={`${toneClass} py-12`}>
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="font-heading text-2xl font-bold">{section.title}</h2>
            <ul className="mt-5 space-y-2.5">
              {lines.map((line, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#8B6E43]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    }

    case 'text_image': {
      return (
        <section className={`${toneClass} py-14`}>
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
            {section.image && (
              <div className="lg:col-span-6">
                <img
                  src={section.image}
                  alt={section.title}
                  referrerPolicy="no-referrer"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            )}
            <div className={section.image ? 'lg:col-span-6' : 'lg:col-span-12'}>
              {section.subtitle && (
                <p className="text-xs font-semibold text-[#8B6E43]">{section.subtitle}</p>
              )}
              <h2 className="font-heading mt-2 text-2xl font-bold sm:text-3xl">{section.title}</h2>
              {section.body && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#6C645B]">
                  {section.body}
                </p>
              )}
              {section.ctaLabel && (
                <button
                  type="button"
                  onClick={() => navigate(section.ctaUrl || '#catalog')}
                  className="mt-5 bg-[#E3CCA6] px-6 py-2.5 text-xs font-bold text-[#1E1C1A] hover:bg-[#1E1C1A] hover:text-white"
                >
                  {section.ctaLabel}
                </button>
              )}
            </div>
          </div>
        </section>
      );
    }

    case 'heading': {
      return (
        <section className={`${toneClass} py-8`}>
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            {section.subtitle && (
              <p className="text-xs font-semibold text-[#8B6E43]">{section.subtitle}</p>
            )}
            <h2 className="font-heading mt-1 text-2xl font-bold sm:text-3xl">{section.title}</h2>
          </div>
        </section>
      );
    }

    case 'richtext': {
      return (
        <section className={`${toneClass} py-10`}>
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            {section.title && <h2 className="font-heading text-xl font-bold">{section.title}</h2>}
            {section.body && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#6C645B]">
                {section.body}
              </p>
            )}
          </div>
        </section>
      );
    }

    case 'image': {
      if (!section.image) return null;
      return (
        <section className={`${toneClass} py-8`}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <img
              src={section.image}
              alt={section.title || 'صورة دعائية'}
              referrerPolicy="no-referrer"
              className="w-full object-cover"
            />
          </div>
        </section>
      );
    }

    case 'video': {
      if (!section.videoUrl) return null;
      return (
        <section className={`${toneClass} py-12`}>
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            {section.title && (
              <h2 className="font-heading mb-4 text-center text-2xl font-bold">{section.title}</h2>
            )}
            <video
              controls
              playsInline
              preload="metadata"
              src={section.videoUrl}
              className="w-full bg-black"
            />
          </div>
        </section>
      );
    }

    case 'faq': {
      const items = section.items?.length
        ? section.items.map((i) => ({ q: i.title, a: i.description || '' }))
        : settings.policies.faq;
      return (
        <section className={`${toneClass} py-14`}>
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading mb-6 text-center text-2xl font-bold">
              {section.title || 'الأسئلة الشائعة'}
            </h2>
            <div className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0] bg-white">
              {items.map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right text-sm font-semibold text-[#1E1C1A]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {open && (
                      <div className="border-t border-[#F3ECE0] bg-[#FAF7F1] px-5 py-3.5 text-xs leading-relaxed text-[#6C645B]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case 'divider':
    default: {
      return (
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="h-px w-full bg-[#EAE2D4]" />
        </div>
      );
    }
  }
}
