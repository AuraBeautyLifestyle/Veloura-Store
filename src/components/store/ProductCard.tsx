import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../../lib/storeContext';
import type { StoreProduct } from '../../types/store';

export function ProductCard({ product }: { product: StoreProduct }) {
  const { settings, wishlistIds, toggleWishlist, addToCart, navigate } = useStore();
  const [imgFailed, setImgFailed] = useState(false);

  const isLiked = wishlistIds.includes(product.id);
  const inStock = !settings.trackInventory || product.stock > 0;
  const isFreeShipping = settings.freeShippingThreshold <= 0 || settings.shippingFee <= 0;
  const savingsPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col bg-white">
      {/* Studio Product Image Frame matching Reference Screenshot Band 7 */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F7F6F2]">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.id}`)}
          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-[#8B6E43]"
        >
          {!imgFailed ? (
            <img
              src={product.image}
              alt={product.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-[#F3ECE0] p-4 text-center">
              <span className="font-heading text-sm font-semibold text-[#1E1C1A]">
                {product.name}
              </span>
            </div>
          )}
        </button>

        {/* Subtle Editorial Corner Tag */}
        {!inStock ? (
          <span className="pointer-events-none absolute top-3 right-3 bg-[#1E1C1A] px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white">
            نفذت الكمية
          </span>
        ) : (
          savingsPct > 0 && (
            <span className="tabular-nums-dh pointer-events-none absolute top-3 right-3 bg-[#EDE4D5] px-2.5 py-1 text-[10px] font-semibold text-[#1E1C1A]">
              -{savingsPct}%
            </span>
          )
        )}

        {/* Minimalist Heart Icon */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isLiked ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
          className={`absolute top-3 left-3 inline-flex h-8 w-8 items-center justify-center transition-colors ${
            isLiked
              ? 'bg-[#8B6E43] text-white'
              : 'bg-white/85 text-[#1E1C1A] hover:bg-white'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} strokeWidth={1.6} />
        </button>

        {/* Clean Bottom Hover / Mobile Quick Add Strip */}
        <button
          type="button"
          disabled={!inStock}
          onClick={() => addToCart(product.id, 1, true)}
          className="absolute inset-x-0 bottom-0 flex h-8 sm:h-10 items-center justify-center gap-1.5 sm:gap-2 bg-[#E3CCA6]/95 text-[11px] sm:text-xs font-semibold text-[#1E1C1A] opacity-100 transition-all duration-200 hover:bg-[#1E1C1A] hover:text-white disabled:cursor-not-allowed disabled:bg-[#E5DDD0] disabled:text-[#6C645B] lg:translate-y-full lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100"
        >
          <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{inStock ? 'أضيفي للسلة' : 'غير متوفر'}</span>
        </button>
      </div>

      {/* Centered Clean Editorial Product Details (exact screenshot layout) */}
      <div className="px-1 sm:px-2 pt-2.5 sm:pt-3.5 text-center">
        <h3 className="font-heading text-xs sm:text-sm font-medium leading-snug text-[#1E1C1A] line-clamp-2">
          <button
            type="button"
            onClick={() => navigate(`/product/${product.id}`)}
            className="transition-colors hover:text-[#8B6E43]"
          >
            {product.name}
          </button>
        </h3>

        <div className="mt-1 flex items-center justify-center gap-0.5 text-[#D99B38]">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${
                i < Math.round(product.rating) ? 'fill-current' : 'text-[#DFD4C1]'
              }`}
            />
          ))}
        </div>

        <div className="mt-1 flex items-baseline justify-center gap-1.5 sm:gap-2">
          <span className="tabular-nums-dh text-xs sm:text-sm font-semibold text-[#1E1C1A]">
            {product.price} {settings.currency}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="tabular-nums-dh text-[11px] sm:text-xs text-[#8C8276] line-through">
              {product.compareAtPrice} {settings.currency}
            </span>
          )}
        </div>

        {isFreeShipping && (
          <p className="mt-0.5 text-[10px] font-medium text-[#8B6E43]">شحن مجاني</p>
        )}
      </div>
    </article>
  );
}
