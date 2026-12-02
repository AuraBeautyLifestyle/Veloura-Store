import { useStore } from '../../lib/storeContext';

export function AnnouncementBar() {
  const { settings } = useStore();
  const isUnconditionalFree = settings.freeShippingThreshold <= 0 || settings.shippingFee <= 0;
  const text =
    settings.announcementText ||
    (isUnconditionalFree
      ? `شحن مجاني 100% لجميع الطلبات · الدفع عند الاستلام · ${settings.storeName}`
      : `شحن مجاني ابتداءً من ${settings.freeShippingThreshold} ${settings.currency}`);

  return (
    <div className="no-print border-b border-[#E7DEC9] bg-[#EFE8DA] px-4 py-1.5 text-[11px] tracking-wide text-[#5C5349]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 overflow-hidden">
        <span className="hidden whitespace-nowrap md:inline">شحن مجاني لكل مدن المغرب</span>
        <span className="mx-auto truncate font-medium text-[#3C352E]">{text}</span>
        <span className="hidden whitespace-nowrap md:inline">الدفع نقداً عند الاستلام</span>
      </div>
    </div>
  );
}
