import { Download, Eye, Heart, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { downloadCsv, type AdminDashboardState } from './adminTypes';

export function TabDashboard({ data }: { data: AdminDashboardState }) {
  const [range, setRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const cutoffMs = useMemo(() => {
    const now = Date.now();
    if (range === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      return start.getTime();
    }
    if (range === '7d') return now - 7 * 86400000;
    if (range === '30d') return now - 30 * 86400000;
    return 0;
  }, [range]);

  const toValidDate = (raw: unknown): Date | null => {
    if (typeof raw !== 'string' && typeof raw !== 'number') return null;
    const ms = new Date(raw).getTime();
    return Number.isFinite(ms) ? new Date(ms) : null;
  };

  const filteredOrders = useMemo(
    () =>
      data.orders.filter((o) => {
        if (!cutoffMs) return true;
        const d = toValidDate(o.createdAt);
        return d ? d.getTime() >= cutoffMs : false;
      }),
    [data.orders, cutoffMs]
  );

  const filteredVisitors = useMemo(
    () =>
      data.visitors.filter((v) => {
        if (!cutoffMs) return true;
        const d = toValidDate(v.createdAt);
        return d ? d.getTime() >= cutoffMs : false;
      }),
    [data.visitors, cutoffMs]
  );

  const filteredLikes = useMemo(
    () =>
      data.likes.filter((l) => {
        if (!cutoffMs) return true;
        const d = toValidDate(l.createdAt);
        return d ? d.getTime() >= cutoffMs : false;
      }),
    [data.likes, cutoffMs]
  );

  const totalRevenue = useMemo(
    () =>
      filteredOrders
        .filter((o) => !['ملغى من العميلة', 'رفض الاستلام', 'مرتجع', 'مسترد'].includes(o.status))
        .reduce((acc, o) => acc + (Number(o.total) || 0), 0),
    [filteredOrders]
  );

  const lowStockCount = useMemo(
    () => data.products.filter((p) => p.stock <= 5).length,
    [data.products]
  );

  // Chart buckets
  const chartBuckets = useMemo(() => {
    const map = new Map<string, { label: string; orders: number; revenue: number }>();
    for (const o of filteredOrders) {
      const d = toValidDate(o.createdAt) || new Date();
      let key = '';
      if (granularity === 'daily') {
        key = d.toISOString().slice(0, 10);
      } else if (granularity === 'weekly') {
        const weekStart = new Date(d);
        weekStart.setDate(d.getDate() - d.getDay());
        key = `أسبوع ${weekStart.toISOString().slice(5, 10)}`;
      } else {
        key = d.toISOString().slice(0, 7);
      }
      const prev = map.get(key) || { label: key, orders: 0, revenue: 0 };
      prev.orders += 1;
      prev.revenue += Number(o.total) || 0;
      map.set(key, prev);
    }
    return Array.from(map.values()).slice(-10);
  }, [filteredOrders, granularity]);

  const maxBucketRevenue = Math.max(1, ...chartBuckets.map((b) => b.revenue));

  // Product likes vs sales comparison
  const productComparison = useMemo(() => {
    const soldMap: Record<string, number> = {};
    for (const o of filteredOrders) {
      const items = Array.isArray(o.items) ? o.items : [];
      for (const item of items) {
        soldMap[item.productId] = (soldMap[item.productId] || 0) + (Number(item.quantity) || 0);
      }
    }
    const likeMap: Record<string, number> = {};
    for (const l of filteredLikes) {
      likeMap[l.productId] = (likeMap[l.productId] || 0) + 1;
    }

    return data.products
      .map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stock: p.stock,
        likes: likeMap[p.id] || 0,
        sold: soldMap[p.id] || 0,
        revenue: (soldMap[p.id] || 0) * p.price,
      }))
      .sort((a, b) => b.sold + b.likes - (a.sold + a.likes));
  }, [data.products, filteredOrders, filteredLikes]);

  // Top categories
  const topCategories = useMemo(() => {
    const catMap: Record<string, number> = {};
    for (const row of productComparison) {
      catMap[row.category] = (catMap[row.category] || 0) + row.sold;
    }
    return Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  }, [productComparison]);

  // Cities & devices
  const cityStats = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of filteredOrders) {
      map[o.city] = (map[o.city] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [filteredOrders]);

  const deviceStats = useMemo(() => {
    const map: Record<string, number> = { mobile: 0, desktop: 0, tablet: 0 };
    for (const v of filteredVisitors) {
      map[v.device] = (map[v.device] || 0) + 1;
    }
    return map;
  }, [filteredVisitors]);

  const uniqueVisitorsCount = useMemo(
    () => new Set(filteredVisitors.map((v) => v.visitorId)).size,
    [filteredVisitors]
  );

  const topPages = useMemo(() => {
    const map: Record<string, number> = {};
    for (const v of filteredVisitors) {
      const p = v.page || '/';
      map[p] = (map[p] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [filteredVisitors]);

  const handleExportCsv = () => {
    downloadCsv(
      `lilac-dashboard-${range}.csv`,
      ['المنتج', 'التصنيف', 'المخزون', 'الإعجابات', 'المبيعات', 'الإيرادات (DH)'],
      productComparison.map((p) => [p.name, p.category, p.stock, p.likes, p.sold, p.revenue])
    );
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E5DDD0] bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'كل الفترات' },
              { id: 'today', label: 'اليوم' },
              { id: '7d', label: 'آخر 7 أيام' },
              { id: '30d', label: 'آخر 30 يوماً' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRange(f.id)}
              className={`border px-3 py-1.5 text-xs font-semibold ${
                range === f.id
                  ? 'border-[#1E1C1A] bg-[#1E1C1A] text-white'
                  : 'border-[#E5DDD0] bg-[#FAF6EE] text-[#1E1C1A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 border border-[#E5DDD0] bg-[#F4EBD9] px-3.5 py-1.5 text-xs font-semibold text-[#1E1C1A] hover:bg-[#E6D5B8]"
        >
          <Download className="h-3.5 w-3.5" />
          تصدير تقرير المؤشرات CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#6C645B]">
            <span>الطلبات</span>
            <ShoppingBag className="h-4 w-4 text-[#8B6E43]" />
          </div>
          <p className="tabular-nums-dh mt-2 text-2xl font-bold text-[#1E1C1A]">
            {filteredOrders.length}
          </p>
        </div>

        <div className="border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#6C645B]">
            <span>صافي الإيرادات</span>
            <TrendingUp className="h-4 w-4 text-[#8B6E43]" />
          </div>
          <p className="tabular-nums-dh mt-2 text-2xl font-bold text-[#1E1C1A]">
            {totalRevenue} <span className="text-xs font-normal">{data.settings.currency}</span>
          </p>
        </div>

        <div className="border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#6C645B]">
            <span>المنتجات / تنبيه المخزون</span>
            <Package className="h-4 w-4 text-[#8B6E43]" />
          </div>
          <p className="tabular-nums-dh mt-2 text-2xl font-bold text-[#1E1C1A]">
            {data.products.length}{' '}
            <span className="text-xs font-semibold text-amber-700">({lowStockCount} منخفض)</span>
          </p>
        </div>

        <div className="border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#6C645B]">
            <span>زيارات المتجر (الفعلية)</span>
            <Eye className="h-4 w-4 text-[#8B6E43]" />
          </div>
          <p className="tabular-nums-dh mt-2 text-2xl font-bold text-[#1E1C1A]">
            {filteredVisitors.length}{' '}
            <span className="text-xs font-normal text-[#6C645B]">
              ({uniqueVisitorsCount} زائر فريد)
            </span>
          </p>
        </div>

        <div className="border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs text-[#6C645B]">
            <span>إعجابات المفضلة</span>
            <Heart className="h-4 w-4 text-[#8B6E43]" />
          </div>
          <p className="tabular-nums-dh mt-2 text-2xl font-bold text-[#1E1C1A]">
            {filteredLikes.length}
          </p>
        </div>
      </div>

      {/* Revenue Chart + Cities/Devices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="border border-[#E5DDD0] bg-white p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-sm font-bold">مخطط الإيرادات والطلبات</h2>
            <div className="flex gap-1 text-xs">
              {(
                [
                  { id: 'daily', label: 'يومي' },
                  { id: 'weekly', label: 'أسبوعي' },
                  { id: 'monthly', label: 'شهري' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGranularity(g.id)}
                  className={`border px-2.5 py-1 ${
                    granularity === g.id
                      ? 'border-[#1E1C1A] bg-[#1E1C1A] text-white'
                      : 'border-[#E5DDD0] bg-[#FAF6EE]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {chartBuckets.length === 0 ? (
            <p className="py-12 text-center text-xs text-[#6C645B]">
              لا توجد طلبات مسجلة في هذه الفترة لعرض الرسم البياني.
            </p>
          ) : (
            <div className="flex h-52 items-end gap-3 border-b border-[#E5DDD0] pt-4">
              {chartBuckets.map((b) => {
                const pct = Math.max(8, Math.round((b.revenue / maxBucketRevenue) * 100));
                return (
                  <div key={b.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <span className="tabular-nums-dh text-[11px] font-semibold text-[#1E1C1A]">
                      {b.revenue}
                    </span>
                    <div
                      className="w-full max-w-[44px] bg-[#8B6E43] transition-all"
                      style={{ height: `${pct}%` }}
                      title={`${b.label}: ${b.orders} طلب`}
                    />
                    <span className="text-[10px] text-[#6C645B]" dir="ltr">
                      {b.label.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-4">
          <div className="border border-[#E5DDD0] bg-white p-5">
            <h2 className="font-heading text-sm font-bold">أعلى المدن طلباً</h2>
            <div className="mt-3 space-y-2 text-xs">
              {cityStats.length === 0 ? (
                <p className="text-[#6C645B]">لا توجد بيانات بعد.</p>
              ) : (
                cityStats.map(([city, count]) => (
                  <div key={city} className="flex items-center justify-between border-b border-[#F4EBD9] pb-1.5">
                    <span>{city}</span>
                    <span className="tabular-nums-dh font-bold">{count} طلب</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border border-[#E5DDD0] bg-white p-5">
            <h2 className="font-heading text-sm font-bold">توزيع أجهزة الزوار والتصنيفات</h2>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="border border-[#E5DDD0] bg-[#FAF6EE] p-2">
                <p className="text-[#6C645B]">جوال</p>
                <p className="tabular-nums-dh mt-1 font-bold">{deviceStats.mobile}</p>
              </div>
              <div className="border border-[#E5DDD0] bg-[#FAF6EE] p-2">
                <p className="text-[#6C645B]">كمبيوتر</p>
                <p className="tabular-nums-dh mt-1 font-bold">{deviceStats.desktop}</p>
              </div>
              <div className="border border-[#E5DDD0] bg-[#FAF6EE] p-2">
                <p className="text-[#6C645B]">لوحي</p>
                <p className="tabular-nums-dh mt-1 font-bold">{deviceStats.tablet}</p>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-xs">
              {topCategories.slice(0, 3).map(([cat, qty]) => (
                <div key={cat} className="flex justify-between text-[#6C645B]">
                  <span>{cat}</span>
                  <span className="tabular-nums-dh font-semibold text-[#1E1C1A]">{qty} قطعة</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[#E5DDD0] bg-white p-5">
            <h2 className="font-heading text-sm font-bold">أكثر الصفحات مشاهدة</h2>
            <div className="mt-3 space-y-2 text-xs">
              {topPages.length === 0 ? (
                <p className="text-[#6C645B]">لا توجد زيارات مسجلة بعد.</p>
              ) : (
                topPages.map(([pg, views]) => (
                  <div key={pg} className="flex items-center justify-between border-b border-[#F4EBD9] pb-1.5">
                    <span dir="ltr" className="truncate font-mono text-[11px] text-[#1E1C1A]">
                      {pg}
                    </span>
                    <span className="tabular-nums-dh font-bold">{views}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Liked vs Sold Table */}
      <div className="border border-[#E5DDD0] bg-white p-5">
        <h2 className="font-heading mb-4 text-sm font-bold">
          مقارنة المنتجات الأكثر إعجاباً مقابل المبيعات الفعلية
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[#E5DDD0] bg-[#FAF6EE] text-[#6C645B]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">المنتج</th>
                <th className="px-3 py-2.5 font-semibold">التصنيف</th>
                <th className="px-3 py-2.5 font-semibold">المخزون</th>
                <th className="px-3 py-2.5 font-semibold">الإعجابات</th>
                <th className="px-3 py-2.5 font-semibold">المبيعات</th>
                <th className="px-3 py-2.5 font-semibold">الإيراد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD0]">
              {productComparison.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF6EE]">
                  <td className="px-3 py-2.5 font-semibold text-[#1E1C1A]">{row.name}</td>
                  <td className="px-3 py-2.5 text-[#6C645B]">{row.category}</td>
                  <td className="tabular-nums-dh px-3 py-2.5">{row.stock}</td>
                  <td className="tabular-nums-dh px-3 py-2.5 text-[#8B6E43] font-semibold">
                    {row.likes}
                  </td>
                  <td className="tabular-nums-dh px-3 py-2.5 font-semibold">{row.sold}</td>
                  <td className="tabular-nums-dh px-3 py-2.5 font-bold">
                    {row.revenue} {data.settings.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
