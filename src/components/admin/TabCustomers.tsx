import { Download, Eye, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { StoreOrder } from '../../types/store';
import { downloadCsv, type AdminDashboardState } from './adminTypes';

interface CustomerRecord {
  key: string;
  name: string;
  phone: string;
  city: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
  orders: StoreOrder[];
}

export function TabCustomers({ data }: { data: AdminDashboardState }) {
  const [search, setSearch] = useState('');
  const [inspectCustomer, setInspectCustomer] = useState<CustomerRecord | null>(null);

  const customers = useMemo(() => {
    const map = new Map<string, CustomerRecord>();
    for (const order of data.orders) {
      const normalizedPhone = order.phone.replace(/[\s\-()]/g, '');
      const key = normalizedPhone || order.customerName;
      const existing = map.get(key);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += order.total;
        existing.orders.push(order);
        if (new Date(order.createdAt) > new Date(existing.lastOrderAt)) {
          existing.lastOrderAt = order.createdAt;
          existing.name = order.customerName;
          existing.city = order.city;
        }
      } else {
        map.set(key, {
          key,
          name: order.customerName,
          phone: order.phone,
          city: order.city,
          orderCount: 1,
          totalSpent: order.total,
          lastOrderAt: order.createdAt,
          orders: [order],
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime()
    );
  }, [data.orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const handleExport = () => {
    downloadCsv(
      'lilac-customers.csv',
      ['الاسم', 'الهاتف', 'المدينة', 'عدد الطلبات', 'إجمالي الإنفاق (DH)', 'آخر طلب'],
      filtered.map((c) => [
        c.name,
        c.phone,
        c.city,
        c.orderCount,
        c.totalSpent,
        new Date(c.lastOrderAt).toLocaleDateString('ar-MA'),
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5DDD0] bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C645B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم العميلة، الهاتف، أو المدينة..."
            className="w-full border border-[#E5DDD0] bg-[#FAF6EE] py-2 pl-3 pr-9 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 border border-[#E5DDD0] bg-[#F4EBD9] px-4 py-2 text-xs font-semibold hover:bg-[#E6D5B8]"
        >
          <Download className="h-3.5 w-3.5" />
          تصدير قائمة العميلات CSV
        </button>
      </div>

      <div className="border border-[#E5DDD0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[#E5DDD0] bg-[#FAF6EE] text-[#6C645B]">
              <tr>
                <th className="p-3">اسم العميلة</th>
                <th className="p-3">الهاتف</th>
                <th className="p-3">المدينة</th>
                <th className="p-3">عدد الطلبات</th>
                <th className="p-3">إجمالي الإنفاق</th>
                <th className="p-3">تاريخ آخر طلب</th>
                <th className="p-3">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD0]">
              {filtered.map((c) => (
                <tr key={c.key} className="hover:bg-[#FAF6EE]">
                  <td className="p-3 font-semibold">{c.name}</td>
                  <td className="p-3" dir="ltr">
                    {c.phone}
                  </td>
                  <td className="p-3">{c.city}</td>
                  <td className="tabular-nums-dh p-3 font-bold">{c.orderCount}</td>
                  <td className="tabular-nums-dh p-3 font-bold">
                    {c.totalSpent} {data.settings.currency}
                  </td>
                  <td className="p-3 text-[#6C645B]">
                    {new Date(c.lastOrderAt).toLocaleDateString('ar-MA')}
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => setInspectCustomer(c)}
                      className="inline-flex items-center gap-1 border border-[#E5DDD0] px-2.5 py-1 hover:border-[#8B6E43]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      عرض الطلبات
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {inspectCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto border border-[#E5DDD0] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
              <div>
                <h3 className="font-heading text-base font-bold">{inspectCustomer.name}</h3>
                <p className="text-xs text-[#6C645B]">
                  {inspectCustomer.city} · {inspectCustomer.phone}
                </p>
              </div>
              <button type="button" onClick={() => setInspectCustomer(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              {inspectCustomer.orders.map((ord) => (
                <div key={ord.id} className="border border-[#E5DDD0] bg-[#FAF6EE] p-3">
                  <div className="flex justify-between font-bold">
                    <span>{ord.orderNumber}</span>
                    <span>{ord.status}</span>
                  </div>
                  <p className="mt-1 text-[#6C645B]">
                    {ord.items.map((i) => `${i.name} × ${i.quantity}`).join(' — ')}
                  </p>
                  <p className="mt-1 font-semibold">
                    الإجمالي: {ord.total} {data.settings.currency}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
