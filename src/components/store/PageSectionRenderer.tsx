import {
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
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../lib/storeContext';
import type { PageSection } from '../../types/store';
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
  const { products, settings, navigate, addToCart } = useStore();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [quoteIdx, setQuoteIdx] = useState(0);

  if (!section.visible) return null;
  const toneClass = getToneClass(section.backgroundTone);
  const isDark = section.backgroundTone === 'dark';

  switch (section.type) {
    case 'hero':
    case 'brand_hero': {
      return (
        <>
          <section className="relative overflow-hidden bg-[#F4EFE6] text-[#1E1C1A]">
            {/* Mobile-first editorial order: Image on top, Title & Details beneath */}
            {section.image && (
              <div className="block w-full lg:hidden">
                <img
                  src={section.image}
                  alt={section.title}
                  referrerPolicy="no-referrer"
                  className="h-[290px] w-full object-cover sm:h-[380px]"
                />
              </div>
            )}

            {/* Desktop Full-Bleed Edge-to-Edge Editorial Campaign Image */}
            {section.image && (
              <div className="pointer-events-none absolute inset-0 hidden lg:block">
                <img
                  src={section.image}
                  alt={section.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-left"
                />
                {/* Soft cream gradient scrim on right text side matching reference screenshot Band 1 */}
                <div className="absolute inset-0 bg-gradient-to-l from-[#F6F1E8]/95 via-[#F6F1E8]/72 to-transparent" />
              </div>
            )}

            <div className="relative mx-auto flex max-w-7xl items-center px-5 py-11 sm:px-8 lg:min-h-[540px] lg:py-20">
              <div className="max-w-lg">
                {section.subtitle && (
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8B6E43]">
                    {section.subtitle}
                  </p>
                )}
                <h1 className="font-heading mt-3 text-3xl font-bold leading-[1.2] text-[#1E1C1A] sm:text-4xl lg:text-[42px]">
                  {section.title}
                </h1>
                {section.body && (
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-[#5C5349]">
                    {section.body}
                  </p>
                )}
                {section.ctaLabel && (
                  <div className="mt-7">
                    <button
                      type="button"
                      onClick={() => navigate(section.ctaUrl || '#catalog')}
                      className="inline-flex min-h-[44px] items-center justify-center bg-[#E3CCA6] px-8 py-3 text-xs font-bold tracking-wider text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
                    >
                      {section.ctaLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Attached 3-Column Trust Ribbon matching Screenshot Band 2 with delicate hairline rule */}
          {section.type === 'hero' && (
            <section className="relative bg-[#EDE4D5] py-5">
              <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden h-px -translate-y-1/2 bg-[#DACDBA] sm:block" />
              <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3 sm:gap-8">
                  <div className="flex items-center justify-center gap-3 bg-[#EDE4D5] px-4 py-1">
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
                  <div className="flex items-center justify-center gap-3 bg-[#EDE4D5] px-4 py-1">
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
                  <div className="flex items-center justify-center gap-3 bg-[#EDE4D5] px-4 py-1">
                    <PackageCheck
                      className="h-5 w-5 shrink-0 text-[#4C4238]"
                      strokeWidth={1.3}
                    />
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

    case 'features_icons': {
      const items = section.items || [];
      return (
        <section className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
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
                    onClick={() => navigate('/about')}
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
            {/* Borderless Organic-Toned Visual Showcase matching Screenshot Band 4 */}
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

              {/* 2x2 Circular Fine-Line Guarantee Highlights matching Screenshot Band 4 */}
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

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => addToCart(targetProduct.id, 1, true)}
                  className="min-h-[44px] bg-[#E3CCA6] px-8 py-2.5 text-xs font-bold tracking-wide text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
                >
                  {section.ctaLabel || 'تسوقي VELOURA'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
                >
                  <MessageCircle className="h-4 w-4 text-[#4C4238]" strokeWidth={1.5} />
                  <span>تحدثي معنا في أي وقت</span>
                </button>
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
          {/* Visual Client Reviews 3-Photo Strip matching Screenshot Band 8 */}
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

          {/* Minimalist Centered Quote Carousel matching Screenshot Band 12 */}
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
                    onClick={() =>
                      setQuoteIdx((idx) => (idx - 1 + items.length) % items.length)
                    }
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

    case 'banner':
    case 'announcement':
    case 'cta': {
      return (
        <section className={`${toneClass} py-12 sm:py-16`}>
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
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
          ? products.filter((p) => p.category === section.category)
          : products.slice(0, 4);
      return (
        <section className={`${toneClass} py-14`}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                {section.subtitle && (
                  <p className="text-xs font-semibold text-[#8B6E43]">{section.subtitle}</p>
                )}
                <h2 className="font-heading mt-1 text-2xl font-bold">{section.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/#catalog')}
                className="text-xs font-semibold text-[#8B6E43] underline underline-offset-4"
              >
                عرض الكل
              </button>
            </div>
            <div
              className={
                section.type === 'carousel'
                  ? 'flex gap-5 overflow-x-auto pb-2 no-scrollbar'
                  : 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'
              }
            >
              {filtered.map((product) => (
                <div
                  key={product.id}
                  className={section.type === 'carousel' ? 'min-w-[250px] flex-1' : ''}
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
