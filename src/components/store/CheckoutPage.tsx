import { CheckCircle2, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { MOROCCAN_CITIES } from '../../data/seedStore';
import { pushOrderToFirestore } from '../../lib/firebase';
import { useStore } from '../../lib/storeContext';
import type { StoreOrder } from '../../types/store';

export function CheckoutPage() {
  const {
    settings,
    cartItemsDetailed,
    cartSubtotal,
    clearCart,
    navigate,
    refreshStorefront,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [cityChoice, setCityChoice] = useState(MOROCCAN_CITIES[0]);
  const [customCity, setCustomCity] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<StoreOrder | null>(null);

  const effectiveCity = cityChoice === '__other__' ? customCity.trim() : cityChoice;
  const shippingFee =
    cartSubtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const grandTotal = cartSubtotal + shippingFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cartItemsDetailed.length === 0) {
      setErrorMsg('سلتك فارغة حالياً.');
      return;
    }
    if (!effectiveCity || effectiveCity.length < 2) {
      setErrorMsg('يرجى اختيار المدينة أو كتابتها.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          city: effectiveCity,
          address,
          notes,
          items: cartItemsDetailed.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await res.json()) as { order?: StoreOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'تعذر إرسال الطلب.');
      }

      // Dual persistence to Firestore + offline sync queue fallback
      void pushOrderToFirestore(data.order).catch(() => undefined);

      setCompletedOrder(data.order);
      clearCart();
      void refreshStorefront();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ أثناء تأكيد الطلب.');
    } finally {
      setSubmitting(false);
    }
  };

  if (completedOrder) {
    return (
      <main className="bg-[#FAF6EE] py-14 sm:py-20">
        <div className="mx-auto max-w-2xl border border-[#E5DDD0] bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#8B6E43]" />
          <p className="mt-4 text-xs font-semibold text-[#8B6E43]">تم استلام طلبك بنجاح</p>
          <h1 className="font-heading mt-1 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
            شكراً لكِ، {completedOrder.customerName}
          </h1>
          <p className="mt-2 text-sm text-[#6C645B]">
            سيتصل بكِ فريق التأكيد الهاتفي خلال الساعات القادمة لتنسيق التوصيل إلى{' '}
            <strong className="text-[#1E1C1A]">{completedOrder.city}</strong>.
          </p>

          <div className="mt-6 border border-[#E5DDD0] bg-[#FAF6EE] p-5 text-right">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3 text-sm">
              <span className="text-[#6C645B]">رقم الطلب</span>
              <span className="tabular-nums-dh font-bold text-[#1E1C1A]">
                {completedOrder.orderNumber}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              {completedOrder.items.map((item) => (
                <div key={item.productId} className="flex justify-between">
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span className="tabular-nums-dh font-semibold">
                    {item.price * item.quantity} {settings.currency}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-[#E5DDD0] pt-3 text-sm font-bold text-[#1E1C1A]">
              <span>المبلغ المستحق عند الاستلام</span>
              <span className="tabular-nums-dh">
                {completedOrder.total} {settings.currency}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-7 px-8 py-3 text-sm font-semibold text-white"
            style={{ backgroundColor: settings.buttonColor }}
          >
            متابعة التسوق
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-[#FAF6EE] py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold text-[#8B6E43]">الدفع عند الاستلام</p>
          <h1 className="font-heading mt-1 text-2xl font-bold text-[#1E1C1A] sm:text-3xl">
            إتمام الطلب
          </h1>
        </div>

        {cartItemsDetailed.length === 0 ? (
          <div className="border border-[#E5DDD0] bg-white p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#6C645B]" />
            <p className="mt-3 text-sm font-semibold text-[#1E1C1A]">سلة التسوق فارغة</p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-5 px-6 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: settings.buttonColor }}
            >
              تصفحي المنتجات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSubmit}
              className="space-y-5 border border-[#E5DDD0] bg-white p-6 sm:p-8 lg:col-span-7"
            >
              <h2 className="font-heading border-b border-[#E5DDD0] pb-3 text-lg font-bold text-[#1E1C1A]">
                معلومات التوصيل
              </h2>

              {errorMsg && (
                <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                  الاسم الكامل *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: سلمى بناني"
                  className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                    رقم الهاتف المغربي *
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="06XXXXXXXX"
                    className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-left text-sm focus:border-[#8B6E43] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                    المدينة *
                  </label>
                  <select
                    value={cityChoice}
                    onChange={(e) => setCityChoice(e.target.value)}
                    className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
                  >
                    {MOROCCAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__other__">مدينة أخرى (كتابة يدوية)</option>
                  </select>
                </div>
              </div>

              {cityChoice === '__other__' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                    اسم المدينة *
                  </label>
                  <input
                    type="text"
                    required
                    value={customCity}
                    onChange={(e) => setCustomCity(e.target.value)}
                    placeholder="اكتبي اسم مدينتك أو قريتك"
                    className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                  العنوان التفصيلي للتوصيل *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="الحي، الشارع، رقم العمارة أو الشقة"
                  className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1E1C1A]">
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: يفضل التوصيل بعد الساعة الخامسة مساءً"
                  className="w-full border border-[#E5DDD0] bg-[#FAF6EE] px-3.5 py-2.5 text-sm focus:border-[#8B6E43] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2.5 border border-[#E5DDD0] bg-[#F4EBD9] p-3.5 text-xs text-[#1E1C1A]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#8B6E43]" />
                <span>الدفع نقداً عند الاستلام فقط — لا يتطلب بطاقة بنكية.</span>
              </div>

              <button
                type="submit"
                disabled={submitting || !settings.acceptOrders}
                className="w-full py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: settings.buttonColor }}
              >
                {submitting
                  ? 'جاري تأكيد الطلب...'
                  : `تأكيد الطلب الآن (${grandTotal} ${settings.currency})`}
              </button>
            </form>

            <aside className="border border-[#E5DDD0] bg-white p-6 sm:p-8 lg:col-span-5 h-fit">
              <h2 className="font-heading border-b border-[#E5DDD0] pb-3 text-lg font-bold text-[#1E1C1A]">
                ملخص الطلبية
              </h2>

              <div className="mt-4 divide-y divide-[#E5DDD0]">
                {cartItemsDetailed.map(({ product, quantity }) => (
                  <div key={product.id} className="flex gap-3 py-3">
                    <img
                      src={product.image}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 shrink-0 border border-[#E5DDD0] object-cover"
                    />
                    <div className="flex flex-1 flex-col justify-between text-xs">
                      <span className="font-bold text-[#1E1C1A]">{product.name}</span>
                      <div className="flex justify-between text-[#6C645B]">
                        <span>الكمية: {quantity}</span>
                        <span className="tabular-nums-dh font-semibold text-[#1E1C1A]">
                          {product.price * quantity} {settings.currency}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2 border-t border-[#E5DDD0] pt-4 text-xs">
                <div className="flex justify-between text-[#6C645B]">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums-dh font-semibold text-[#1E1C1A]">
                    {cartSubtotal} {settings.currency}
                  </span>
                </div>
                <div className="flex justify-between text-[#6C645B]">
                  <span className="flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-[#8B6E43]" />
                    التوصيل
                  </span>
                  <span className="tabular-nums-dh font-semibold text-[#1E1C1A]">
                    {shippingFee === 0 ? 'مجاني' : `${shippingFee} ${settings.currency}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5DDD0] pt-3 text-base font-bold text-[#1E1C1A]">
                  <span>الإجمالي المستحق</span>
                  <span className="tabular-nums-dh">
                    {grandTotal} {settings.currency}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
