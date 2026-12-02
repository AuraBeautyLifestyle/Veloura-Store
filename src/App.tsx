import { lazy, Suspense, useEffect } from 'react';
import { AnnouncementBar } from './components/store/AnnouncementBar';
import { CheckoutPage } from './components/store/CheckoutPage';
import { Footer } from './components/store/Footer';
import { Header } from './components/store/Header';
import { InfoPage } from './components/store/InfoPages';
import { ProductDetailPage } from './components/store/ProductDetailPage';
import { CartDrawer, SearchModal, WishlistDrawer } from './components/store/StoreDrawers';
import { StorefrontHome } from './components/store/StorefrontHome';
import { applyStoreThemeAndSeo } from './lib/seo';
import { StoreProvider, useStore } from './lib/storeContext';

const AdminPortal = lazy(() =>
  import('./components/admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);

function AppRouter() {
  const { settings, products, customPages, currentPath, toastMessage } = useStore();
  const cleanPath = currentPath.split('?')[0] || '/';
  const isAdmin = cleanPath.startsWith('/admin');

  useEffect(() => {
    if (cleanPath.startsWith('/product/')) {
      const id = decodeURIComponent(cleanPath.replace('/product/', ''));
      const product = products.find((p) => p.id === id);
      applyStoreThemeAndSeo(settings, {
        pageTitle: product?.name || 'تفاصيل المنتج',
        description: product?.shortDescription || product?.description,
        product,
        path: cleanPath,
      });
      return;
    }

    if (cleanPath.startsWith('/page/')) {
      const slug = decodeURIComponent(cleanPath.replace('/page/', ''));
      const page = customPages.find((p) => p.slug === slug);
      applyStoreThemeAndSeo(settings, {
        pageTitle: page?.title,
        description: page?.metaDescription,
        path: cleanPath,
      });
      return;
    }

    const titleMap: Record<string, string> = {
      '/admin': 'لوحة التحكم الإدارية',
      '/checkout': 'إتمام الطلب — الدفع عند الاستلام',
      '/about': 'من نحن',
      '/shipping': 'الشحن والتوصيل',
      '/faq': 'الأسئلة الشائعة',
      '/contact': 'تواصلي معنا',
      '/returns': 'سياسة الاسترجاع والاستبدال',
      '/privacy': 'سياسة الخصوصية',
      '/terms': 'الشروط والأحكام',
    };

    applyStoreThemeAndSeo(settings, {
      pageTitle: titleMap[cleanPath],
      path: cleanPath,
    });
  }, [settings, products, customPages, cleanPath]);

  if (isAdmin) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] text-xs text-[#6C645B]">
            جاري تحميل لوحة التحكم...
          </div>
        }
      >
        <AdminPortal />
      </Suspense>
    );
  }

  let pageNode = <StorefrontHome />;
  if (cleanPath.startsWith('/product/')) {
    const productId = decodeURIComponent(cleanPath.replace('/product/', ''));
    pageNode = <ProductDetailPage productId={productId} />;
  } else if (cleanPath === '/checkout') {
    pageNode = <CheckoutPage />;
  } else if (
    cleanPath === '/about' ||
    cleanPath === '/shipping' ||
    cleanPath === '/faq' ||
    cleanPath === '/contact' ||
    cleanPath === '/returns' ||
    cleanPath === '/privacy' ||
    cleanPath === '/terms' ||
    cleanPath.startsWith('/page/')
  ) {
    pageNode = <InfoPage route={cleanPath} />;
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: settings.backgroundColor || '#FFFFFF' }}
    >
      <AnnouncementBar />
      <Header />
      <div className="flex-1">{pageNode}</div>
      <Footer />

      <SearchModal />
      <WishlistDrawer />
      <CartDrawer />

      {toastMessage && (
        <div className="fixed bottom-5 left-5 z-50 border border-[#8B6E43] bg-[#1E1C1A] px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
