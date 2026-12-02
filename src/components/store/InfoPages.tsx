import { ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../lib/storeContext';
import { PageSectionRenderer } from './PageSectionRenderer';

export function InfoPage({ route }: { route: string }) {
  const { settings, customPages, navigate } = useStore();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  if (route.startsWith('/page/')) {
    const slug = decodeURIComponent(route.replace(/^\/page\//, '').split('?')[0]);
    const page = customPages.find((p) => p.slug === slug && p.published);
    if (!page) {
      return (
        <main className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h1 className="font-heading text-2xl font-bold">الصفحة غير موجودة</h1>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 px-6 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: settings.buttonColor }}
          >
            العودة للرئيسية
          </button>
        </main>
      );
    }

    return (
      <main>
        {page.sections.map((section) => (
          <PageSectionRenderer key={section.id} section={section} />
        ))}
      </main>
    );
  }

  if (route === '/faq') {
    return (
      <main className="bg-[#FAF6EE] py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p className="text-center text-xs font-semibold text-[#8B6E43]">مركز المساعدة</p>
          <h1 className="font-heading mt-1 text-center text-3xl font-bold text-[#1E1C1A]">
            الأسئلة الشائعة
          </h1>
          <div className="mt-8 divide-y divide-[#E5DDD0] border border-[#E5DDD0] bg-white">
            {settings.policies.faq.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right text-sm font-semibold text-[#1E1C1A]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-[#F4EBD9] bg-[#FAF6EE] px-5 py-4 text-xs leading-relaxed text-[#6C645B]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>
    );
  }

  if (route === '/contact') {
    return (
      <main className="bg-[#FAF6EE] py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#8B6E43]">خدمة العميلات</p>
          <h1 className="font-heading mt-1 text-3xl font-bold text-[#1E1C1A]">تواصلي معنا</h1>
          <p className="mt-2 text-sm text-[#6C645B]">
            فريقنا في {settings.contactCity} رهن إشارتك للإجابة عن استفسارات العناية وتتبع الطلبات.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border border-[#E5DDD0] bg-white p-6">
              <Phone className="h-5 w-5 text-[#8B6E43]" />
              <h2 className="mt-3 font-heading text-sm font-bold">الهاتف المباشر</h2>
              <p className="mt-1 text-sm text-[#6C645B]" dir="ltr">
                {settings.contactPhone}
              </p>
            </div>
            <div className="border border-[#E5DDD0] bg-white p-6">
              <MessageCircle className="h-5 w-5 text-[#8B6E43]" />
              <h2 className="mt-3 font-heading text-sm font-bold">واتساب خدمة الزبونات</h2>
              <p className="mt-1 text-sm text-[#6C645B]" dir="ltr">
                {settings.contactWhatsapp}
              </p>
            </div>
            <div className="border border-[#E5DDD0] bg-white p-6">
              <Mail className="h-5 w-5 text-[#8B6E43]" />
              <h2 className="mt-3 font-heading text-sm font-bold">البريد الإلكتروني</h2>
              <p className="mt-1 text-sm text-[#6C645B]" dir="ltr">
                {settings.contactEmail}
              </p>
            </div>
            <div className="border border-[#E5DDD0] bg-white p-6">
              <MapPin className="h-5 w-5 text-[#8B6E43]" />
              <h2 className="mt-3 font-heading text-sm font-bold">المقر</h2>
              <p className="mt-1 text-sm text-[#6C645B]">{settings.contactCity}، المملكة المغربية</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const legalMap: Record<string, { title: string; body: string }> = {
    '/about': { title: 'من نحن', body: settings.policies.about },
    '/shipping': { title: 'الشحن والتوصيل', body: settings.policies.shipping },
    '/returns': { title: 'سياسة الاسترجاع والاستبدال', body: settings.policies.returns },
    '/privacy': { title: 'سياسة الخصوصية', body: settings.policies.privacy },
    '/terms': { title: 'الشروط والأحكام', body: settings.policies.terms },
  };

  const doc = legalMap[route] || {
    title: settings.storeName,
    body: settings.policies.about,
  };

  return (
    <main className="bg-white py-14">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-xs font-semibold text-[#8B6E43]">{settings.storeName}</p>
        <h1 className="font-heading mt-1 border-b border-[#E5DDD0] pb-4 text-3xl font-bold text-[#1E1C1A]">
          {doc.title}
        </h1>
        <div className="mt-6 whitespace-pre-line text-sm leading-loose text-[#6C645B]">
          {doc.body}
        </div>
      </div>
    </main>
  );
}
