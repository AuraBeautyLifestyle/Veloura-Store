import { Download, Edit3, Printer, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { adminFetch } from '../../lib/adminFetch';
import { pushOrderToFirestore } from '../../lib/firebase';
import { ORDER_STATUSES, type OrderStatus, type StoreOrder } from '../../types/store';
import {
  downloadCsv,
  ORDER_STATUS_BADGE_MAP,
  type AdminDashboardState,
} from './adminTypes';

export function TabOrders({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('الكل');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>('تم التأكيد');
  const [editingOrder, setEditingOrder] = useState<StoreOrder | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<StoreOrder | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (statusFilter !== 'الكل' && o.status !== statusFilter) return false;
      if (dateFrom && o.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && o.createdAt.slice(0, 10) > dateTo) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
      );
    });
  }, [data.orders, search, statusFilter, dateFrom, dateTo]);

  const handleStatusChange = async (order: StoreOrder, status: OrderStatus) => {
    setBusyId(order.id);
    try {
      const res = await adminFetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { order?: StoreOrder; orders?: StoreOrder[] };
      if (res.ok && json.orders) {
        onUpdate({ orders: json.orders });
        if (json.order) void pushOrderToFirestore(json.order).catch(() => undefined);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkApply = async () => {
    if (selectedIds.length === 0) return;
    const res = await adminFetch('/api/admin/orders/bulk-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedIds, status: bulkStatus }),
    });
    const json = (await res.json()) as { orders?: StoreOrder[] };
    if (res.ok && json.orders) {
      onUpdate({ orders: json.orders });
      setSelectedIds([]);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingOrder) return;
    const res = await adminFetch(`/api/admin/orders/${editingOrder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: editingOrder.customerName,
        phone: editingOrder.phone,
        city: editingOrder.city,
        address: editingOrder.address,
        notes: editingOrder.notes,
        status: editingOrder.status,
      }),
    });
    const json = (await res.json()) as { order?: StoreOrder; orders?: StoreOrder[] };
    if (res.ok && json.orders) {
      onUpdate({ orders: json.orders });
      if (json.order) void pushOrderToFirestore(json.order).catch(() => undefined);
      setEditingOrder(null);
    }
  };

  const handleDelete = async (order: StoreOrder) => {
    const res = await adminFetch(`/api/admin/orders/${order.id}`, { method: 'DELETE' });
    const json = (await res.json()) as { orders?: StoreOrder[] };
    if (res.ok && json.orders) {
      onUpdate({ orders: json.orders });
    }
  };

  const handleExport = () => {
    downloadCsv(
      'lilac-orders.csv',
      ['رقم الطلب', 'التاريخ', 'العميلة', 'الهاتف', 'المدينة', 'العنوان', 'الإجمالي', 'الحالة'],
      filtered.map((o) => [
        o.orderNumber,
        new Date(o.createdAt).toLocaleString('ar-MA'),
        o.customerName,
        o.phone,
        o.city,
        o.address,
        o.total,
        o.status,
      ])
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 border border-[#E5DDD0] bg-white p-4 lg:grid-cols-12">
        <div className="relative lg:col-span-4">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C645B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الطلب، الاسم، الهاتف، المدينة..."
            className="w-full border border-[#E5DDD0] bg-[#FAF6EE] py-2 pl-3 pr-9 text-xs focus:border-[#8B6E43] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-[#E5DDD0] bg-[#FAF6EE] px-3 py-2 text-xs lg:col-span-3"
        >
          <option value="الكل">جميع الحالات (15)</option>
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2 text-xs lg:col-span-2"
          aria-label="من تاريخ"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-2 text-xs lg:col-span-2"
          aria-label="إلى تاريخ"
        />
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center justify-center gap-1.5 border border-[#E5DDD0] bg-[#F4EBD9] px-3 py-2 text-xs font-semibold hover:bg-[#E6D5B8] lg:col-span-1"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>
      </div>

      {/* Bulk Update Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border border-[#8B6E43] bg-[#F4EBD9] p-3 text-xs">
          <span className="font-bold">تم تحديد {selectedIds.length} طلب:</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
            className="border border-[#D8C29E] bg-white px-3 py-1.5"
          >
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleBulkApply}
            className="bg-[#1E1C1A] px-4 py-1.5 font-semibold text-white"
          >
            تطبيق جماعي
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-[#6C645B] underline"
          >
            إلغاء التحديد
          </button>
        </div>
      )}

      {/* Orders Table */}
      <div className="border border-[#E5DDD0] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-[#E5DDD0] bg-[#FAF6EE] text-[#6C645B]">
              <tr>
                <th className="p-3">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filtered.map((o) => o.id) : [])
                    }
                  />
                </th>
                <th className="p-3">رقم الطلب</th>
                <th className="p-3">العميلة</th>
                <th className="p-3">المدينة والعنوان</th>
                <th className="p-3">المنتجات</th>
                <th className="p-3">الإجمالي</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD0]">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-[#FAF6EE]">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleSelect(order.id)}
                    />
                  </td>
                  <td className="p-3">
                    <p className="tabular-nums-dh font-bold text-[#1E1C1A]">{order.orderNumber}</p>
                    <p className="text-[11px] text-[#6C645B]">
                      {new Date(order.createdAt).toLocaleDateString('ar-MA')}
                    </p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{order.customerName}</p>
                    <p className="text-[11px] text-[#6C645B]" dir="ltr">
                      {order.phone}
                    </p>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold">{order.city}</p>
                    <p className="max-w-[180px] truncate text-[11px] text-[#6C645B]">
                      {order.address}
                    </p>
                  </td>
                  <td className="p-3">
                    {order.items.map((item) => (
                      <div key={item.productId} className="text-[11px]">
                        {item.name} × {item.quantity}
                      </div>
                    ))}
                  </td>
                  <td className="tabular-nums-dh p-3 font-bold">
                    {order.total} {data.settings.currency}
                  </td>
                  <td className="p-3">
                    <select
                      disabled={busyId === order.id}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order, e.target.value as OrderStatus)}
                      className={`border px-2 py-1 text-[11px] font-semibold ${
                        ORDER_STATUS_BADGE_MAP[order.status] || 'border-[#E5DDD0] bg-white'
                      }`}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingOrder(order)}
                        className="border border-[#E5DDD0] p-1.5 hover:border-[#8B6E43]"
                        title="تعديل الطلب"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="border border-[#E5DDD0] p-1.5 hover:border-[#8B6E43]"
                        title="طباعة الفاتورة"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(order)}
                        className="border border-[#E5DDD0] p-1.5 text-red-700 hover:bg-red-50"
                        title="حذف الطلب"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg border border-[#E5DDD0] bg-white p-6">
            <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
              <h3 className="font-heading text-base font-bold">
                تعديل الطلب {editingOrder.orderNumber}
              </h3>
              <button type="button" onClick={() => setEditingOrder(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold">اسم العميلة</label>
                <input
                  type="text"
                  value={editingOrder.customerName}
                  onChange={(e) =>
                    setEditingOrder({ ...editingOrder, customerName: e.target.value })
                  }
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-semibold">الهاتف</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingOrder.phone}
                    onChange={(e) => setEditingOrder({ ...editingOrder, phone: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold">المدينة</label>
                  <input
                    type="text"
                    value={editingOrder.city}
                    onChange={(e) => setEditingOrder({ ...editingOrder, city: e.target.value })}
                    className="w-full border border-[#E5DDD0] px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold">العنوان</label>
                <input
                  type="text"
                  value={editingOrder.address}
                  onChange={(e) => setEditingOrder({ ...editingOrder, address: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">ملاحظات</label>
                <textarea
                  rows={2}
                  value={editingOrder.notes || ''}
                  onChange={(e) => setEditingOrder({ ...editingOrder, notes: e.target.value })}
                  className="w-full border border-[#E5DDD0] px-3 py-2"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="border border-[#E5DDD0] px-4 py-2 text-xs"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white"
              >
                حفظ التعديلات
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg border border-[#E5DDD0] bg-white p-8">
            <div id="print-invoice-area" className="space-y-4 text-xs">
              <div className="flex items-start justify-between border-b border-[#E5DDD0] pb-4">
                <div>
                  <h2 className="font-heading text-lg font-bold">{data.settings.storeName}</h2>
                  <p className="text-[#6C645B]">{data.settings.tagline}</p>
                </div>
                <div className="text-left">
                  <p className="font-bold">فاتورة طلب رقم {invoiceOrder.orderNumber}</p>
                  <p className="text-[#6C645B]">
                    {new Date(invoiceOrder.createdAt).toLocaleDateString('ar-MA')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-b border-[#E5DDD0] pb-4">
                <div>
                  <p className="font-bold">العميلة: {invoiceOrder.customerName}</p>
                  <p dir="ltr" className="text-right">
                    الهاتف: {invoiceOrder.phone}
                  </p>
                </div>
                <div>
                  <p className="font-bold">المدينة: {invoiceOrder.city}</p>
                  <p>العنوان: {invoiceOrder.address}</p>
                </div>
              </div>

              <table className="w-full text-right">
                <thead className="border-b border-[#E5DDD0]">
                  <tr>
                    <th className="py-2">المنتج</th>
                    <th className="py-2">الكمية</th>
                    <th className="py-2">السعر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4EBD9]">
                  {invoiceOrder.items.map((i) => (
                    <tr key={i.productId}>
                      <td className="py-2">{i.name}</td>
                      <td className="py-2">{i.quantity}</td>
                      <td className="tabular-nums-dh py-2">
                        {i.price * i.quantity} {data.settings.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-[#E5DDD0] pt-3 space-y-1">
                <div className="flex justify-between">
                  <span>المجموع الفرعي:</span>
                  <span>
                    {invoiceOrder.subtotal} {data.settings.currency}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>الشحن:</span>
                  <span>
                    {invoiceOrder.shippingFee === 0
                      ? 'مجاني'
                      : `${invoiceOrder.shippingFee} ${data.settings.currency}`}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>المبلغ المستحق عند الاستلام:</span>
                  <span>
                    {invoiceOrder.total} {data.settings.currency}
                  </span>
                </div>
              </div>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="border border-[#E5DDD0] px-4 py-2 text-xs"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 bg-[#1E1C1A] px-5 py-2 text-xs font-semibold text-white"
              >
                <Printer className="h-3.5 w-3.5" />
                طباعة الفاتورة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
