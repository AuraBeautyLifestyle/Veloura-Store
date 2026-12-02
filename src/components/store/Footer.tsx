import { Send, ShieldCheck, Truck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useStore } from '../../lib/storeContext';

export function Footer() {
  const { settings, customPages, navigate, showToast } = useStore();
  const publishedPages = customPages.filter((p) => p.published);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterEmail('');
    showToast('شكراً لانضمامك إلى نشرة VELOURA للعروض والجمال');
  };

  return (
    <footer className="border-t border-[#E5DDD0] bg-[#F3ECE0] text-[#1E1C1A]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:gap-10 md:grid-cols-12">
          {/* Column 1: VELOURA Brand Bio */}
          <div className="col-span-2 md:col-span-4">
            <h2 className="font-heading text-2xl font-bold tracking-[0.14em] text-[#1E1C1A]">
              {settings.storeName}
            </h2>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#6C645B]">
              {settings.tagline} — تركيبات طبيعية مغربية نقية للعناية بالبشرة والشعر والجسم، مع
              الشحن المجاني 100% لجميع مدن المملكة والدفع عند الاستلام.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-[11px] font-semibold text-[#1E1C1A]">
              <span className="inline-flex items-center gap-1.5 border border-[#D8C7AE] bg-white px-3 py-1.5">
                <Truck className="h-3.5 w-3.5 text-[#8B6E43]" />
                شحن مجاني 100%
              </span>
              <span className="inline-flex items-center gap-1.5 border border-[#D8C7AE] bg-white px-3 py-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#8B6E43]" />
                الدفع عند الاستلام
              </span>
            </div>
          </div>

          {/* Column 2: About */}
          <div className="col-span-1 md:col-span-2">
            <h3 className="font-heading text-xs font-bold tracking-wider text-[#1E1C1A]">
              عن {settings.storeName}
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#6C645B]">
              <li>
                <button type="button" onClick={() => navigate('/')} className="hover:text-[#1E1C1A]">
                  الرئيسية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#1E1C1A]"
                >
                  قصتنا ومعاييرنا
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/#catalog')}
                  className="hover:text-[#1E1C1A]"
                >
                  جميع المنتجات
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="hover:text-[#1E1C1A]"
                >
                  تواصلي معنا
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Help & Policies */}
          <div className="col-span-1 md:col-span-3">
            <h3 className="font-heading text-xs font-bold tracking-wider text-[#1E1C1A]">
              خدمة العميلات والسياسات
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-xs text-[#6C645B]">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shipping')}
                  className="hover:text-[#1E1C1A]"
                >
                  الشحن المجاني والتوصيل
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/returns')}
                  className="hover:text-[#1E1C1A]"
                >
                  سياسة الاسترجاع والاستبدال
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/faq')}
                  className="hover:text-[#1E1C1A]"
                >
                  الأسئلة الشائعة
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="hover:text-[#1E1C1A]"
                >
                  سياسة الخصوصية
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/terms')}
                  className="hover:text-[#1E1C1A]"
                >
                  الشروط والأحكام
                </button>
              </li>
              {publishedPages.map((pg) => (
                <li key={pg.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/page/${pg.slug}`)}
                    className="hover:text-[#1E1C1A]"
                  >
                    {pg.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Newsletter + Socials (matching screenshot right column) */}
          <div className="col-span-2 md:col-span-3">
            <h3 className="font-heading text-xs font-bold tracking-wider text-[#1E1C1A]">
              النشرة البريدية والعروض
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-[#6C645B]">
              اشتركي لتصلك أحدث منتجات VELOURA ونصائح العناية الطبيعية.
            </p>
            <form onSubmit={handleSubscribe} className="mt-3 flex">
              <input
                type="email"
                required
                dir="ltr"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="email@veloura.ma"
                className="w-full border border-[#D8C7AE] bg-white px-3 py-2 text-left text-xs text-[#1E1C1A] focus:border-[#8B6E43] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="اشتراك في النشرة البريدية"
                className="inline-flex shrink-0 items-center justify-center bg-[#E3CCA6] px-3.5 text-[#1E1C1A] transition-colors hover:bg-[#1E1C1A] hover:text-white"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-[#1E1C1A]">
              {settings.socialInstagram && (
                <a
                  href={settings.socialInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-[#D8C7AE] bg-white px-2.5 py-1 hover:border-[#8B6E43]"
                >
                  إنستغرام
                </a>
              )}
              {settings.socialTikTok && (
                <a
                  href={settings.socialTikTok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-[#D8C7AE] bg-white px-2.5 py-1 hover:border-[#8B6E43]"
                >
                  تيك توك
                </a>
              )}
              {settings.socialFacebook && (
                <a
                  href={settings.socialFacebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-[#D8C7AE] bg-white px-2.5 py-1 hover:border-[#8B6E43]"
                >
                  فيسبوك
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#DFD4C1] pt-6 text-xs text-[#6C645B] sm:flex-row">
          <p>{settings.footerText}</p>
          <div className="flex items-center gap-4">
            <span>العملة: {settings.currency} · شحن مجاني 100%</span>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="underline underline-offset-4 hover:text-[#1E1C1A]"
            >
              لوحة التحكم
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
