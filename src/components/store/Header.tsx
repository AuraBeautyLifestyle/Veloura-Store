import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../lib/storeContext';

export function Header() {
  const {
    settings,
    customPages,
    cartCount,
    wishlistIds,
    navigate,
    currentPath,
    setSearchOpen,
    setWishlistOpen,
    setCartOpen,
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'الرئيسية', path: '/' },
    { label: 'من نحن', path: '/about' },
    { label: 'المتجر', path: '/#catalog' },
    { label: 'الشحن والتوصيل', path: '/shipping' },
    { label: 'تواصلي معنا', path: '/contact' },
    ...customPages
      .filter((p) => p.published)
      .slice(0, 1)
      .map((p) => ({ label: p.title, path: `/page/${p.slug}` })),
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/45 bg-[#FAF8F4]/72 backdrop-blur-md shadow-[0_8px_28px_rgba(30,28,26,0.08)] transition-all">
      {/* Use explicit LTR column placement so Logo sits cleanly on the LEFT and minimalist Shopping Bag + Icons sit on the RIGHT, matching the reference screenshot */}
      <div
        dir="ltr"
        className="mx-auto flex h-[62px] sm:h-[70px] max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8"
      >
        {/* LEFT ZONE: Brand Wordmark / Logo (other side from RTL default, matching screenshot left) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="القائمة الرئيسية"
            className="inline-flex h-9 w-9 items-center justify-center text-[#1E1C1A] hover:text-[#8B6E43] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center focus-visible:outline-2 focus-visible:outline-[#8B6E43]"
          >
            {settings.logoUrl ? (
              <img
                src={settings.logoUrl}
                alt={settings.storeName}
                referrerPolicy="no-referrer"
                className="h-9 w-auto max-w-[160px] object-contain"
              />
            ) : (
              <span
                className="text-2xl font-medium tracking-[0.22em] text-[#1E1C1A] whitespace-nowrap shrink-0 sm:text-[26px]"
                style={{ fontFamily: "'Cormorant Garamond', 'IBM Plex Sans Arabic', serif" }}
              >
                {settings.storeName}
              </span>
            )}
          </button>
        </div>

        {/* CENTER ZONE: Clean Single-Line Arabic Navigation Links */}
        <nav
          dir="rtl"
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-[#4A433B]"
        >
          {navLinks.slice(0, 5).map((link) => {
            const active = currentPath === link.path;
            return (
              <button
                key={link.path}
                type="button"
                onClick={() => navigate(link.path)}
                className={`whitespace-nowrap shrink-0 border-b pb-0.5 transition-colors ${
                  active
                    ? 'border-[#8B6E43] text-[#1E1C1A] font-semibold'
                    : 'border-transparent hover:border-[#CBB692] hover:text-[#1E1C1A]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* RIGHT ZONE: Minimalist Line-Art Search, Wishlist & Shopping Bag Icon (exact screenshot style) */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="بحث في المنتجات"
            className="inline-flex h-9 w-9 items-center justify-center text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
          >
            <Search className="h-[18px] w-[18px]" strokeWidth={1.45} />
          </button>

          <button
            type="button"
            onClick={() => setWishlistOpen(true)}
            aria-label="المفضلة"
            className="relative inline-flex h-9 w-9 items-center justify-center text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
          >
            <Heart className="h-[18px] w-[18px]" strokeWidth={1.45} />
            {wishlistIds.length > 0 && (
              <span className="tabular-nums-dh absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8B6E43] px-1 text-[9px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="سلة التسوق"
            className="relative inline-flex h-9 w-9 items-center justify-center text-[#1E1C1A] transition-colors hover:text-[#8B6E43]"
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.45} />
            <span className="tabular-nums-dh absolute top-0.5 right-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1E1C1A] px-1 text-[9px] font-bold text-white">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          dir="rtl"
          className="border-t border-white/50 bg-[#FAF8F4]/92 px-4 py-4 backdrop-blur-lg shadow-[0_14px_30px_rgba(30,28,26,0.1)] md:hidden"
        >
          <nav className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <button
                key={link.path}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(link.path);
                }}
                className="w-full border-b border-[#EDE4D5] py-2.5 text-right text-sm font-medium text-[#1E1C1A]"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
