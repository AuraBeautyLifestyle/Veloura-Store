import { useStore } from '../../lib/storeContext';
import { PageSectionRenderer } from './PageSectionRenderer';

export function StorefrontHome() {
  const { settings, navigate } = useStore();
  const publishedSections = settings.homePublishedSections || [];

  return (
    <main className="bg-white">
      {publishedSections.length === 0 ? (
        <div className="mx-auto max-w-xl px-4 py-24 text-center">
          <p className="font-heading text-lg font-bold text-[#1E1C1A]">
            لم يتم نشر أقسام على الصفحة الرئيسية بعد
          </p>
          <p className="mt-2 text-xs text-[#6C645B]">
            يمكنك إضافة العروض والأقسام والمنتجات من باني الصفحات في لوحة التحكم.
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="mt-5 bg-[#1E1C1A] px-6 py-2.5 text-xs font-semibold text-white"
          >
            الانتقال إلى لوحة التحكم
          </button>
        </div>
      ) : (
        publishedSections.map((section) => (
          <PageSectionRenderer key={section.id} section={section} />
        ))
      )}
    </main>
  );
}
