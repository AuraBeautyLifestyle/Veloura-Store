import { useStore } from '../../lib/storeContext';

export function AnnouncementBar() {
  const { settings } = useStore();
  const isUnconditionalFree = settings.freeShippingThreshold <= 0 || settings.shippingFee <= 0;
  const text =
    settings.announcementText ||
    (isUnconditionalFree
      ? `شحن مجاني لجميع مدن المغرب · الدفع نقداً عند الاستلام`
      : `شحن مجاني ابتداءً من ${settings.freeShippingThreshold} ${settings.currency}`);

  return (
    <div className="no-print border-b border-[#E7DEC9] bg-[#EFE8DA] px-4 py-1.5 text-center text-[11px] tracking-wide text-[#3C352E]">
      <div className="mx-auto max-w-7xl truncate font-medium">{text}</div>
    </div>
  );
}
