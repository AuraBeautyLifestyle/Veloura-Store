import { ArrowRight, Check, Heart, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../../lib/storeContext';
import type { PdpBlockId, StoreProduct } from '../../types/store';
import { ProductCard } from './ProductCard';

export function ProductDetailPage({ productId }: { productId: string }) {
  const { products, settings, wishlistIds, toggleWishlist, addToCart, navigate } = useStore();
  const product = products.find((p) => p.id === productId);

  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.gallery[0] || product.image);
      setQuantity(1);
    }
  }, [product]);

  if (!product) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-[#1E1C1A]">المنتج غير موجود</h1>
        <p className="mt-2 text-sm text-[#6C645B]">ربما تم إخفاء المنتج أو تغير رابطه.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: settings.buttonColor }}
        >
          <ArrowRight className="h-4 w-4" />
          العودة إلى المتجر
        </button>
      </main>
    );
  }

  const gallery = product.gallery.length > 0 ? product.gallery : [product.image];
  const activeImage = selectedImage || gallery[0];
  const liked = wishlistIds.includes(product.id);
  const outOfStock = settings.trackInventory && product.stock <= 0;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const relatedProducts: StoreProduct[] =
    product.relatedIds.length > 0
      ? product.relatedIds
          .map((rid) => products.find((p) => p.id === rid && p.visible))
          .filter((p): p is StoreProduct => Boolean(p))
      : products.filter((p) => p.id !== product.id && p.visible).slice(0, 3);

  const layout = settings.pdpLayout;
  const isVisible = (id: PdpBlockId) =>
    layout.find((b) => b.id === id)?.visible !== false;

  const rightColumnOrder: PdpBlockId[] = layout
    .map((b) => b.id)
    .filter((id) => id !== 'gallery' && id !== 'related_products');

  const renderInfoBlock = (blockId: PdpBlockId) => {
    if (!isVisible(blockId)) return null;

    switch (blockId) {
      case 'header':
        return (
          <div key={blockId} className="border-b border-[#E5DDD0] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-[#8B6E43]">
                {product.brand} · {product.category}
              </span>
              <span className="flex items-center gap-1 text-xs font-medium text-[#1E1C1A]">
                <Star className="h-3.5 w-3.5 fill-[#8B6E43] text-[#8B6E43]" />
                {product.rating.toFixed(1)} ({product.reviewCount} تقييم)
              </span>
            </div>
            <h1 className="font-heading mt-2 text-2xl font-bold leading-snug text-[#1E1C1A] sm:text-3xl">
              {product.name}
            </h1>
            {product.shortDescription && (
              <p className="mt-2 text-sm leading-relaxed text-[#6C645B]">
                {product.shortDescription}
              </p>
            )}
          </div>
        );

      case 'price_stock':
        return (
          <div key={blockId} className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="tabular-nums-dh text-3xl font-bold text-[#1E1C1A]">
                {product.price} {settings.currency}
              </span>
              {product.compareAtPrice && (
                <span className="tabular-nums-dh text-base text-[#6C645B] line-through">
                  {product.compareAtPrice} {settings.currency}
                </span>
              )}
              {discountPct > 0 && (
                <span className="bg-[#8B6E43] px-2 py-0.5 text-xs font-semibold text-white">
                  توفير {discountPct}%
                </span>
              )}
            </div>
            <div className="text-xs font-semibold">
              {outOfStock ? (
                <span className="border border-red-300 bg-red-50 px-2.5 py-1 text-red-700">
                  نفد المخزون مؤقتاً
                </span>
              ) : (
                <span className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-1 text-[#1E1C1A]">
                  متوفر للشحن الفوري ({product.sizeLabel})
                </span>
              )}
            </div>
          </div>
        );

      case 'actions':
        return (
          <div key={blockId} className="space-y-3">
            <div className="flex flex-wrap items-stretch gap-3">
              <div className="flex items-center border border-[#E5DDD0] bg-[#FAF6EE]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-base font-bold text-[#1E1C1A]"
                  aria-label="إنقاص الكمية"
                >
                  −
                </button>
                <span className="tabular-nums-dh min-w-[2.2rem] text-center text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="px-3.5 py-3 text-base font-bold text-[#1E1C1A]"
                  aria-label="زيادة الكمية"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock || !settings.acceptOrders}
                onClick={() => addToCart(product.id, quantity, true)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                style={{ backgroundColor: settings.buttonColor }}
              >
                <ShoppingBag className="h-4 w-4" />
                {outOfStock ? 'غير متوفر حالياً' : 'أضيفي إلى السلة الآن'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="flex min-h-[48px] items-center justify-center border border-[#E5DDD0] bg-white px-4 text-[#1E1C1A] hover:border-[#8B6E43]"
                aria-label="إضافة إلى المفضلة"
              >
                <Heart
                  className={`h-5 w-5 ${liked ? 'fill-[#8B6E43] text-[#8B6E43]' : ''}`}
                />
              </button>
            </div>

            {!outOfStock && settings.acceptOrders && (
              <button
                type="button"
                onClick={() => {
                  addToCart(product.id, quantity, false);
                  navigate('/checkout');
                }}
                className="w-full border border-[#1E1C1A] bg-[#F4EBD9] py-3 text-sm font-semibold text-[#1E1C1A] hover:bg-[#E6D5B8]"
              >
                اطلبي مباشرة — الدفع عند الاستلام
              </button>
            )}
          </div>
        );

      case 'shipping_box': {
        const alwaysFree =
          settings.freeShippingThreshold <= 0 || settings.shippingFee <= 0;
        return (
          <div
            key={blockId}
            className="grid grid-cols-1 gap-3 border border-[#E5DDD0] bg-[#FAF7F1] p-4 sm:grid-cols-2"
          >
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B6E43]" />
              <div className="text-xs">
                <p className="font-bold text-[#1E1C1A]">توصيل مجاني لكل مدن المغرب</p>
                <p className="mt-0.5 text-[#6C645B]">
                  {alwaysFree
                    ? 'شحن مجاني 100% (0 DH) لجميع الطلبات دون أي حد أدنى.'
                    : `مجاني ابتداءً من ${settings.freeShippingThreshold} ${settings.currency} وإلا ${settings.shippingFee} ${settings.currency}.`}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#8B6E43]" />
              <div className="text-xs">
                <p className="font-bold text-[#1E1C1A]">الدفع عند الاستلام 100%</p>
                <p className="mt-0.5 text-[#6C645B]">
                  ادفعي نقداً للموزع بعد استلام ومعاينة طلبيتك.
                </p>
              </div>
            </div>
          </div>
        );
      }

      case 'benefits':
        return (
          <div key={blockId} className="border-t border-[#E5DDD0] pt-4">
            <h2 className="font-heading text-sm font-bold text-[#1E1C1A]">الفوائد الرئيسية</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#6C645B]">{product.description}</p>
            {product.benefits.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {product.benefits.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-[#1E1C1A]">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8B6E43]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );

      case 'ingredients':
        return product.ingredients.length > 0 ? (
          <div key={blockId} className="border-t border-[#E5DDD0] pt-4">
            <h2 className="font-heading text-sm font-bold text-[#1E1C1A]">المكونات الفعالة</h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {product.ingredients.map((ing, idx) => (
                <span
                  key={idx}
                  className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-1 text-xs text-[#1E1C1A]"
                >
                  {ing}
                </span>
              ))}
            </div>
          </div>
        ) : null;

      case 'how_to_use':
        return product.howToUse ? (
          <div key={blockId} className="border-t border-[#E5DDD0] pt-4">
            <h2 className="font-heading text-sm font-bold text-[#1E1C1A]">طريقة الاستخدام</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#6C645B]">{product.howToUse}</p>
          </div>
        ) : null;

      case 'skin_type':
        return product.skinType ? (
          <div key={blockId} className="border-t border-[#E5DDD0] pt-4">
            <h2 className="font-heading text-sm font-bold text-[#1E1C1A]">
              نوع البشرة أو الشعر المناسب
            </h2>
            <p className="mt-1 text-xs text-[#6C645B]">{product.skinType}</p>
          </div>
        ) : null;

      default:
        return null;
    }
  };

  return (
    <main className="bg-white py-8 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="mb-6 flex items-center gap-2 text-xs text-[#6C645B]">
          <button type="button" onClick={() => navigate('/')} className="hover:text-[#1E1C1A]">
            الرئيسية
          </button>
          <span>/</span>
          <span>{product.category}</span>
          <span>/</span>
          <span className="font-semibold text-[#1E1C1A]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Gallery */}
          {isVisible('gallery') && (
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] w-full overflow-hidden border border-[#E5DDD0] bg-[#FAF6EE]">
                <img
                  src={activeImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              {gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImage(imgUrl)}
                      className={`aspect-[4/3] overflow-hidden border ${
                        activeImage === imgUrl ? 'border-[#1E1C1A] ring-1 ring-[#1E1C1A]' : 'border-[#E5DDD0]'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Customizable PDP Info Column */}
          <div className={`space-y-5 ${isVisible('gallery') ? 'lg:col-span-6' : 'lg:col-span-12'}`}>
            {rightColumnOrder.map((id) => renderInfoBlock(id))}
          </div>
        </div>

        {/* Related Products Block */}
        {isVisible('related_products') && relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-[#E5DDD0] pt-12">
            <h2 className="font-heading mb-6 text-2xl font-bold text-[#1E1C1A]">
              منتجات قد تعجبك أيضاً
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
