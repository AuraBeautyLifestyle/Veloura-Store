import { ORDER_STATUSES, type OrderStatus, type StoreOrder, type StoreProduct } from '../types/store';

interface SpreadsheetMeta {
  spreadsheetId: string;
  spreadsheetUrl: string;
  sheets: Array<{ properties: { title: string; sheetId: number } }>;
}

const ORDERS_HEADERS = [
  'رقم الطلب',
  'التاريخ',
  'اسم العميلة',
  'الهاتف',
  'المدينة',
  'العنوان',
  'المنتجات',
  'المجموع الفرعي',
  'الشحن',
  'الإجمالي',
  'الحالة',
  'ملاحظات',
];

const PRODUCTS_HEADERS = [
  'المعرف',
  'اسم المنتج',
  'العلامة',
  'التصنيف',
  'السعر',
  'قبل الخصم',
  'المخزون',
  'التوفر',
];

function ordersToRows(orders: StoreOrder[]): (string | number)[][] {
  return [
    ORDERS_HEADERS,
    ...orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString('ar-MA'),
      o.customerName,
      o.phone,
      o.city,
      o.address,
      o.items.map((i) => `${i.name} ×${i.quantity}`).join(' | '),
      o.subtotal,
      o.shippingFee,
      o.total,
      o.status,
      o.notes || '',
    ]),
  ];
}

function productsToRows(products: StoreProduct[]): (string | number)[][] {
  return [
    PRODUCTS_HEADERS,
    ...products.map((p) => [
      p.id,
      p.name,
      p.brand,
      p.category,
      p.price,
      p.compareAtPrice || '',
      p.stock,
      p.visible ? 'ظاهر' : 'مخفي',
    ]),
  ];
}

export async function createStoreSpreadsheet(
  accessToken: string,
  storeName: string,
  orders: StoreOrder[],
  products: StoreProduct[]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: `${storeName} - مزامنة الطلبات والمنتجات`,
        locale: 'ar_MA',
      },
      sheets: [
        { properties: { title: 'الطلبات', rightToLeft: true } },
        { properties: { title: 'المنتجات', rightToLeft: true } },
      ],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`تعذر إنشاء جدول Google Sheets (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as SpreadsheetMeta;
  await pushToGoogleSheet(accessToken, created.spreadsheetId, orders, products);
  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}

async function fetchSpreadsheetTabs(accessToken: string, spreadsheetId: string): Promise<string[]> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`تعذر قراءة بيانات الجدول (${res.status})`);
  }
  const meta = (await res.json()) as SpreadsheetMeta;
  return (meta.sheets || []).map((s) => s.properties.title);
}

export async function pushToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  orders: StoreOrder[],
  products: StoreProduct[]
): Promise<{ syncedOrders: number; syncedProducts: number }> {
  const tabs = await fetchSpreadsheetTabs(accessToken, spreadsheetId);
  const ordersTab = tabs.find((t) => t === 'الطلبات') || tabs[0] || 'الطلبات';
  const productsTab = tabs.find((t) => t === 'المنتجات') || tabs[1];

  const writeRange = async (range: string, values: (string | number)[][]) => {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(range)}:clear`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ range, values }),
      }
    );
    if (!res.ok) {
      throw new Error(`تعذر تحديث ${range} (HTTP ${res.status})`);
    }
  };

  await writeRange(`${ordersTab}!A1:L`, ordersToRows(orders));
  if (productsTab) {
    await writeRange(`${productsTab}!A1:H`, productsToRows(products));
  }

  return { syncedOrders: orders.length, syncedProducts: products.length };
}

export async function pullOrderStatusesFromGoogleSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<Array<{ orderNumber: string; status: OrderStatus }>> {
  const tabs = await fetchSpreadsheetTabs(accessToken, spreadsheetId);
  const ordersTab = tabs.find((t) => t === 'الطلبات') || tabs[0];
  if (!ordersTab) return [];

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${ordersTab}!A2:L`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`تعذر قراءة تحديثات الطلبات (${res.status})`);
  }

  const data = (await res.json()) as { values?: string[][] };
  const updates: Array<{ orderNumber: string; status: OrderStatus }> = [];

  for (const row of data.values || []) {
    const orderNumber = (row[0] || '').trim();
    const status = (row[10] || '').trim() as OrderStatus;
    if (orderNumber && ORDER_STATUSES.includes(status)) {
      updates.push({ orderNumber, status });
    }
  }
  return updates;
}
