import { Heart, Minus, Plus, Search, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '../../lib/storeContext';

export function SearchModal() {
  const { products, settings, searchOpen, setSearchOpen, navigate, addToCart } = useStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter((p) => {
      const haystack = [
        p.name,
        p.brand,
        p.category,
        p.shortDescription,
        p.skinType,
        ...p.ingredients,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [products, query]);

  if (!searchOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="بحث في المتجر"
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-[#1E1C1A]/60 p-4 pt-16 backdrop-blur-[2px]"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl border border-[#E5DDD0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E5DDD0] px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#8B6E43]" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي بالاسم، العلامة، التصنيف، أو المكونات (مثل: أركان، ورد، سيروم)..."
            className="w-full bg-transparent text-sm text-[#1E1C1A] placeholder:text-[#6C645B] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="إغلاق البحث"
            className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] text-[#1E1C1A] hover:bg-[#F4EBD9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] divide-y divide-[#F4EBD9] overflow-y-auto p-4">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6C645B]">
              لم نعثر على منتجات مطابقة لبحثك. جربي كلمة مثل &laquo;أركان&raquo; أو &laquo;واقي الشمس&raquo;.
            </p>
          ) : (
            results.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/product/${product.id}`);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-right"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-16 shrink-0 border border-[#E5DDD0] bg-[#F4EBD9] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#6C645B]">
                      {product.brand} · {product.category}
                    </p>
                    <p className="truncate font-heading text-sm font-semibold text-[#1E1C1A]">
                      {product.name}
                    </p>
                    <p className="tabular-nums-dh text-xs font-bold text-[#8B6E43]">
                      {product.price} {settings.currency}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    addToCart(product.id, 1, true);
                  }}
                  className="shrink-0 border border-[#1E1C1A] px-3 py-1.5 text-xs font-semibold text-[#1E1C1A] hover:bg-[#1E1C1A] hover:text-white"
                >
                  أضيفي
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function WishlistDrawer() {
  const { products, settings, wishlistIds, wishlistOpen, setWishlistOpen, toggleWishlist, addToCart, navigate } =
    useStore();

  if (!wishlistOpen) return null;

  const likedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="المفضلة"
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#1E1C1A]/50"
      onClick={() => setWishlistOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-r border-[#E5DDD0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DDD0] bg-[#F4EBD9] px-5 py-4">
          <div className="flex items-center gap-2">
            <Heart className="h-4 w-4 fill-[#8B6E43] text-[#8B6E43]" />
            <h2 className="font-heading text-base font-bold text-[#1E1C1A]">
              قائمة المفضلة ({likedProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setWishlistOpen(false)}
            aria-label="إغلاق المفضلة"
            className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] bg-white text-[#1E1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-[#F4EBD9] overflow-y-auto p-5">
          {likedProducts.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Heart className="h-10 w-10 text-[#E6D5B8]" />
              <p className="mt-3 font-heading text-base font-semibold text-[#1E1C1A]">
                قائمة مفضلاتك فارغة حالياً
              </p>
              <p className="mt-1 text-xs text-[#6C645B]">
                احفظي مستحضراتك المفضلة هنا للعودة إليها لاحقاً بسهولة.
              </p>
            </div>
          ) : (
            likedProducts.map((product) => (
              <div key={product.id} className="flex gap-3.5 py-4 first:pt-0">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 shrink-0 border border-[#E5DDD0] bg-[#F4EBD9] object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setWishlistOpen(false);
                        navigate(`/product/${product.id}`);
                      }}
                      className="text-right font-heading text-sm font-semibold text-[#1E1C1A] hover:text-[#8B6E43]"
                    >
                      {product.name}
                    </button>
                    <p className="tabular-nums-dh mt-1 text-xs font-bold text-[#8B6E43]">
                      {product.price} {settings.currency}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setWishlistOpen(false);
                        addToCart(product.id, 1, true);
                      }}
                      className="bg-[#1E1C1A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8B6E43]"
                    >
                      نقل للسلة
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="border border-[#E5DDD0] px-2.5 py-1.5 text-xs text-[#6C645B] hover:text-[#1E1C1A]"
                    >
                      إزالة
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const {
    settings,
    cartItemsDetailed,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();

  if (!cartOpen) return null;

  const threshold = settings.freeShippingThreshold;
  const isUnconditionalFree = threshold <= 0 || settings.shippingFee <= 0;
  const remainingForFree = isUnconditionalFree ? 0 : Math.max(0, threshold - cartSubtotal);
  const progress =
    isUnconditionalFree || threshold <= 0
      ? 100
      : Math.min(100, Math.round((cartSubtotal / threshold) * 100));
  const qualifiesFree = isUnconditionalFree || (remainingForFree === 0 && cartSubtotal > 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق"
      className="no-print fixed inset-0 z-50 flex justify-end bg-[#1E1C1A]/50"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-r border-[#E5DDD0] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5DDD0] bg-[#F3ECE0] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#8B6E43]" />
            <h2 className="font-heading text-base font-bold text-[#1E1C1A]">سلة التسوق</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="إغلاق السلة"
            className="inline-flex h-8 w-8 items-center justify-center border border-[#E5DDD0] bg-white text-[#1E1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Shipping Progress Bar */}
        <div className="border-b border-[#E5DDD0] bg-[#FAF7F1] px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#1E1C1A]">
            <Truck className="h-4 w-4 shrink-0 text-[#8B6E43]" />
            {isUnconditionalFree ? (
              <span>الشحن مجاني 100% لجميع طلباتك في كل مدن المغرب.</span>
            ) : qualifiesFree ? (
              <span>مبروك! طلبيتك مؤهلة للشحن المجاني في جميع مدن المغرب.</span>
            ) : (
              <span className="tabular-nums-dh">
                أضيفي منتجات بقيمة{' '}
                <strong>
                  {remainingForFree} {settings.currency}
                </strong>{' '}
                للحصول على شحن مجاني
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full bg-[#E5DDD0]">
            <div
              className="h-full bg-[#8B6E43] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 divide-y divide-[#F4EBD9] overflow-y-auto p-5">
          {cartItemsDetailed.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-[#E6D5B8]" />
              <p className="mt-3 font-heading text-base font-semibold text-[#1E1C1A]">
                سلة التسوق فارغة
              </p>
              <p className="mt-1 text-xs text-[#6C645B]">
                تصفحي مستحضرات العناية الطبيعية وأضيفي ما يناسبك.
              </p>
            </div>
          ) : (
            cartItemsDetailed.map(({ product, quantity }) => (
              <div key={product.id} className="flex gap-3.5 py-4 first:pt-0">
                <img
                  src={product.image}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 shrink-0 border border-[#E5DDD0] bg-[#F4EBD9] object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCartOpen(false);
                        navigate(`/product/${product.id}`);
                      }}
                      className="text-right font-heading text-sm font-semibold text-[#1E1C1A] hover:text-[#8B6E43]"
                    >
                      {product.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(product.id)}
                      aria-label="حذف المنتج"
                      className="text-[#6C645B] hover:text-[#8B3A3A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E5DDD0]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity - 1)}
                        aria-label="إنقاص الكمية"
                        className="inline-flex h-7 w-7 items-center justify-center text-[#1E1C1A] hover:bg-[#F4EBD9]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="tabular-nums-dh px-2.5 text-xs font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(product.id, quantity + 1)}
                        aria-label="زيادة الكمية"
                        className="inline-flex h-7 w-7 items-center justify-center text-[#1E1C1A] hover:bg-[#F4EBD9]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="tabular-nums-dh text-sm font-bold text-[#1E1C1A]">
                      {product.price * quantity} {settings.currency}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary */}
        {cartItemsDetailed.length > 0 && (
          <div className="border-t border-[#E5DDD0] bg-[#FAF6EE] p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6C645B]">المجموع الفرعي</span>
              <span className="tabular-nums-dh text-base font-bold text-[#1E1C1A]">
                {cartSubtotal} {settings.currency}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#6C645B]">
              {qualifiesFree
                ? 'التوصيل مجاني لجميع مدن المغرب'
                : `مصاريف الشحن (${settings.shippingFee} ${settings.currency}) تُحسب عند إتمام الطلب`}
            </p>
            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="mt-4 flex min-h-[48px] w-full items-center justify-center text-sm font-semibold text-white transition-colors"
              style={{ backgroundColor: settings.buttonColor }}
            >
              إتمام الطلب — الدفع عند الاستلام
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
