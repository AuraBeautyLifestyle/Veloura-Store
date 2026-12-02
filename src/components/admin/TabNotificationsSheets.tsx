import { Bell, FileSpreadsheet, Plus, RefreshCw, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { adminFetch } from '../../lib/adminFetch';
import { getGoogleAccessToken, signInWithGoogleWorkspace } from '../../lib/firebase';
import {
  createStoreSpreadsheet,
  pullOrderStatusesFromGoogleSheet,
  pushToGoogleSheet,
} from '../../lib/googleSheets';
import type {
  GoogleSheetsConfig,
  NotificationChannelConfig,
  NotificationChannelType,
} from '../../types/store';
import type { AdminDashboardState } from './adminTypes';

const CHANNEL_META: Record<
  NotificationChannelType,
  { label: string; fields: Array<{ key: string; label: string; placeholder: string }> }
> = {
  ntfy: {
    label: 'ntfy.sh (إشعار فوري للهاتف)',
    fields: [
      { key: 'serverUrl', label: 'الخادم', placeholder: 'https://ntfy.sh' },
      { key: 'topic', label: 'اسم الموضوع (Topic)', placeholder: 'lilac-maroc-orders' },
    ],
  },
  telegram: {
    label: 'Telegram Bot (تيليجرام)',
    fields: [
      { key: 'botToken', label: 'رمز البوت (Bot Token)', placeholder: '123456:ABC-DEF...' },
      { key: 'chatId', label: 'معرف المحادثة (Chat ID)', placeholder: '987654321' },
    ],
  },
  discord: {
    label: 'Discord Webhook',
    fields: [
      {
        key: 'webhookUrl',
        label: 'رابط Webhook',
        placeholder: 'https://discord.com/api/webhooks/...',
      },
    ],
  },
  callmebot: {
    label: 'CallMeBot WhatsApp',
    fields: [
      { key: 'phone', label: 'رقم الهاتف', placeholder: '+212600000000' },
      { key: 'apikey', label: 'مفتاح API', placeholder: '123456' },
    ],
  },
  meta_whatsapp: {
    label: 'Meta WhatsApp Cloud API',
    fields: [
      { key: 'phoneNumberId', label: 'Phone Number ID', placeholder: '1059...' },
      { key: 'accessToken', label: 'Access Token', placeholder: 'EAAG...' },
      { key: 'recipientPhone', label: 'رقم المستلم', placeholder: '212600000000' },
    ],
  },
  ultramsg: {
    label: 'UltraMsg WhatsApp',
    fields: [
      { key: 'instanceId', label: 'Instance ID', placeholder: 'instance12345' },
      { key: 'token', label: 'Token', placeholder: 'abc...' },
      { key: 'to', label: 'رقم المستلم', placeholder: '+212600000000' },
    ],
  },
  twilio: {
    label: 'Twilio WhatsApp / SMS',
    fields: [
      { key: 'accountSid', label: 'Account SID', placeholder: 'AC...' },
      { key: 'authToken', label: 'Auth Token', placeholder: 'token...' },
      { key: 'from', label: 'From Number', placeholder: 'whatsapp:+14155238886' },
      { key: 'to', label: 'To Number', placeholder: 'whatsapp:+212600000000' },
    ],
  },
};

export function TabNotificationsSheets({
  data,
  onUpdate,
}: {
  data: AdminDashboardState;
  onUpdate: (patch: Partial<AdminDashboardState>) => void;
}) {
  const [channels, setChannels] = useState<NotificationChannelConfig[]>(data.notifications);
  const [newChannelType, setNewChannelType] = useState<NotificationChannelType>('telegram');
  const [sheetsCfg, setSheetsCfg] = useState<GoogleSheetsConfig>(
    data.sheetsConfig || {
      spreadsheetId: '',
      spreadsheetUrl: '',
      appsScriptUrl: '',
      autoSyncEnabled: false,
      syncIntervalSeconds: 25,
    }
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const saveChannels = async (next: NotificationChannelConfig[]) => {
    setChannels(next);
    const res = await adminFetch('/api/admin/notifications', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channels: next }),
    });
    const json = (await res.json()) as { notifications?: NotificationChannelConfig[] };
    if (res.ok && json.notifications) {
      onUpdate({ notifications: json.notifications });
      setNotice('تم حفظ قنوات التنبيهات.');
    }
  };

  const addChannel = () => {
    const ch: NotificationChannelConfig = {
      id: `ch-${Date.now()}`,
      type: newChannelType,
      label: CHANNEL_META[newChannelType].label,
      enabled: true,
      config: {},
    };
    setChannels([...channels, ch]);
  };

  const testChannel = async (channel: NotificationChannelConfig) => {
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/notifications/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel }),
      });
      const json = (await res.json()) as {
        log?: { success: boolean; message: string };
        notificationLogs?: AdminDashboardState['notificationLogs'];
      };
      if (json.notificationLogs) {
        onUpdate({ notificationLogs: json.notificationLogs });
      }
      setNotice(
        json.log?.success
          ? `نجح الإرسال التجريبي: ${json.log.message}`
          : `فشل الإرسال التجريبي: ${json.log?.message || ''}`
      );
    } finally {
      setBusy(false);
    }
  };

  const detectTelegram = async (channelId: string, botToken: string) => {
    setNotice(null);
    const res = await adminFetch('/api/admin/notifications/telegram-detect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken }),
    });
    const json = (await res.json()) as {
      chats?: Array<{ chatId: string; title: string }>;
      error?: string;
    };
    if (!res.ok) {
      setNotice(json.error || 'تعذر اكتشاف Chat ID.');
      return;
    }
    if (!json.chats?.length) {
      setNotice('أرسلي رسالة /start لبوت تيليجرام أولاً ثم اضغطي اكتشاف.');
      return;
    }
    const found = json.chats[0];
    setChannels(
      channels.map((c) =>
        c.id === channelId ? { ...c, config: { ...c.config, chatId: found.chatId } } : c
      )
    );
    setNotice(`تم اكتشاف المحادثة (${found.title}): ${found.chatId}`);
  };

  const ensureOAuthToken = async (): Promise<string> => {
    const existing = getGoogleAccessToken();
    if (existing) return existing;
    const { accessToken } = await signInWithGoogleWorkspace();
    return accessToken;
  };

  const saveSheetsConfigToServer = async (next: GoogleSheetsConfig) => {
    setSheetsCfg(next);
    const res = await adminFetch('/api/admin/sheets/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    });
    const json = (await res.json()) as { sheetsConfig?: GoogleSheetsConfig };
    if (res.ok && json.sheetsConfig) {
      onUpdate({ sheetsConfig: json.sheetsConfig });
    }
  };

  const handleCreateGoogleSheet = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const token = await ensureOAuthToken();
      const created = await createStoreSpreadsheet(
        token,
        data.settings.storeName,
        data.orders,
        data.products
      );
      await saveSheetsConfigToServer({
        ...sheetsCfg,
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
        lastSyncedAt: new Date().toISOString(),
        lastSyncStatus: 'تم إنشاء الجدول والمزامنة بنجاح',
      });
      setNotice('تم إنشاء Google Sheet جديد وربطه بالمتجر بنجاح.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'فشل إنشاء Google Sheet.');
    } finally {
      setBusy(false);
    }
  };

  const handlePushOAuthSheet = async () => {
    if (!sheetsCfg.spreadsheetId) {
      setNotice('أنشئي جدولاً أو أدخلي معرف الجدول (Spreadsheet ID) أولاً.');
      return;
    }
    setBusy(true);
    try {
      const token = await ensureOAuthToken();
      const result = await pushToGoogleSheet(
        token,
        sheetsCfg.spreadsheetId,
        data.orders,
        data.products
      );
      await saveSheetsConfigToServer({
        ...sheetsCfg,
        lastSyncedAt: new Date().toISOString(),
        lastSyncStatus: `تم رفع ${result.syncedOrders} طلب و ${result.syncedProducts} منتج`,
      });
      setNotice(`تمت المزامنة الصادرة (${result.syncedOrders} طلب).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'فشل التحديث في Google Sheets.');
    } finally {
      setBusy(false);
    }
  };

  const handlePullOAuthSheet = async () => {
    if (!sheetsCfg.spreadsheetId) return;
    setBusy(true);
    try {
      const token = await ensureOAuthToken();
      const updates = await pullOrderStatusesFromGoogleSheet(token, sheetsCfg.spreadsheetId);
      const res = await adminFetch('/api/admin/sheets/apply-pulled-statuses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      const json = (await res.json()) as { changed?: number; orders?: AdminDashboardState['orders'] };
      if (json.orders) onUpdate({ orders: json.orders });
      setNotice(`تمت القراءة العكسية: تم تحديث حالة ${json.changed || 0} طلب من الجدول.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'فشل سحب التحديثات من الجدول.');
    } finally {
      setBusy(false);
    }
  };

  const handleAppsScriptSync = async () => {
    setBusy(true);
    try {
      const res = await adminFetch('/api/admin/sheets/apps-script-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appsScriptUrl: sheetsCfg.appsScriptUrl }),
      });
      const json = (await res.json()) as {
        orders?: AdminDashboardState['orders'];
        sheetsConfig?: GoogleSheetsConfig;
        pulledCount?: number;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || 'فشل الاتصال بـ Apps Script.');
      if (json.orders) onUpdate({ orders: json.orders });
      if (json.sheetsConfig) setSheetsCfg(json.sheetsConfig);
      setNotice(`تمت مزامنة Apps Script (${json.pulledCount || 0} تحديث مستلم).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'خطأ في Apps Script.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {notice && (
        <div className="border border-[#D8C29E] bg-[#F4EBD9] px-4 py-3 text-xs font-semibold">
          {notice}
        </div>
      )}

      {/* 7 Notification Channels */}
      <section className="border border-[#E5DDD0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DDD0] pb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#8B6E43]" />
            <h2 className="font-heading text-sm font-bold">
              قنوات إشعارات الطلبات الفورية (7 قنوات متعددة الحسابات)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={newChannelType}
              onChange={(e) => setNewChannelType(e.target.value as NotificationChannelType)}
              className="border border-[#E5DDD0] bg-[#FAF6EE] px-2.5 py-1.5"
            >
              {(Object.keys(CHANNEL_META) as NotificationChannelType[]).map((t) => (
                <option key={t} value={t}>
                  {CHANNEL_META[t].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addChannel}
              className="inline-flex items-center gap-1 border border-[#1E1C1A] bg-[#F4EBD9] px-3 py-1.5 font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              إضافة قناة
            </button>
            <button
              type="button"
              onClick={() => saveChannels(channels)}
              className="bg-[#1E1C1A] px-4 py-1.5 font-semibold text-white"
            >
              حفظ القنوات
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {channels.map((ch) => {
            const meta = CHANNEL_META[ch.type];
            return (
              <div key={ch.id} className="border border-[#E5DDD0] bg-[#FAF6EE] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={ch.enabled}
                      onChange={(e) =>
                        setChannels(
                          channels.map((x) =>
                            x.id === ch.id ? { ...x, enabled: e.target.checked } : x
                          )
                        )
                      }
                    />
                    <input
                      type="text"
                      value={ch.label}
                      onChange={(e) =>
                        setChannels(
                          channels.map((x) =>
                            x.id === ch.id ? { ...x, label: e.target.value } : x
                          )
                        )
                      }
                      className="border border-[#E5DDD0] bg-white px-2.5 py-1 font-bold"
                    />
                  </div>
                  <div className="flex gap-2">
                    {ch.type === 'telegram' && (
                      <button
                        type="button"
                        onClick={() => detectTelegram(ch.id, ch.config.botToken || '')}
                        className="border border-[#8B6E43] bg-white px-2.5 py-1 font-semibold text-[#8B6E43]"
                      >
                        اكتشاف Chat ID تلقائياً
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => testChannel(ch)}
                      className="inline-flex items-center gap-1 bg-[#1E1C1A] px-3 py-1 text-white"
                    >
                      <Send className="h-3 w-3" />
                      اختبار فوري
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannels(channels.filter((x) => x.id !== ch.id))}
                      className="border border-[#E5DDD0] bg-white p-1.5 text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {meta.fields.map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-[11px] font-semibold text-[#6C645B]">
                        {f.label}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ch.config[f.key] || ''}
                        placeholder={f.placeholder}
                        onChange={(e) =>
                          setChannels(
                            channels.map((x) =>
                              x.id === ch.id
                                ? { ...x, config: { ...x.config, [f.key]: e.target.value } }
                                : x
                            )
                          )
                        }
                        className="w-full border border-[#E5DDD0] bg-white px-2.5 py-1.5 text-left"
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Logs */}
        {data.notificationLogs.length > 0 && (
          <div className="mt-5 border-t border-[#E5DDD0] pt-4 text-xs">
            <p className="mb-2 font-bold">سجل الإرسال الأخير:</p>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {data.notificationLogs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="flex justify-between border-b border-[#F4EBD9] py-1 text-[11px]"
                >
                  <span>
                    {log.channelLabel} ({log.event}): {log.message}
                  </span>
                  <span className={log.success ? 'text-green-700 font-bold' : 'text-red-700 font-bold'}>
                    {log.success ? 'تم' : 'فشل'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bidirectional Google Sheets (OAuth + Apps Script 25s Polling) */}
      <section className="border border-[#E5DDD0] bg-white p-5">
        <div className="flex items-center gap-2 border-b border-[#E5DDD0] pb-3">
          <FileSpreadsheet className="h-4 w-4 text-[#8B6E43]" />
          <h2 className="font-heading text-sm font-bold">
            المزامنة الثنائية مع Google Sheets (Google OAuth + Apps Script)
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 text-xs lg:grid-cols-2">
          {/* OAuth Direct Mode */}
          <div className="space-y-3 border border-[#E5DDD0] bg-[#FAF6EE] p-4">
            <h3 className="font-bold">1) المزامنة المباشرة عبر Google OAuth</h3>
            <div>
              <label className="mb-1 block font-semibold">معرف الجدول (Spreadsheet ID)</label>
              <input
                type="text"
                dir="ltr"
                value={sheetsCfg.spreadsheetId}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, spreadsheetId: e.target.value })}
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                className="w-full border border-[#E5DDD0] bg-white px-3 py-2 text-left"
              />
            </div>
            {sheetsCfg.spreadsheetUrl && (
              <a
                href={sheetsCfg.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-semibold text-[#8B6E43] underline"
              >
                فتح الجدول في Google Sheets
              </a>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={handleCreateGoogleSheet}
                className="bg-[#1E1C1A] px-3.5 py-2 font-semibold text-white"
              >
                إنشاء جدول جديد عبر Google
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handlePushOAuthSheet}
                className="border border-[#1E1C1A] bg-white px-3.5 py-2 font-semibold"
              >
                رفع الطلبات والمنتجات
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handlePullOAuthSheet}
                className="border border-[#8B6E43] bg-[#F4EBD9] px-3.5 py-2 font-semibold"
              >
                سحب الحالات من الجدول
              </button>
            </div>
          </div>

          {/* Apps Script Webhook + 25s Polling */}
          <div className="space-y-3 border border-[#E5DDD0] bg-[#FAF6EE] p-4">
            <h3 className="font-bold">2) مزامنة Apps Script Webhook (كل 25 ثانية)</h3>
            <div>
              <label className="mb-1 block font-semibold">رابط Google Apps Script Web App</label>
              <input
                type="url"
                dir="ltr"
                value={sheetsCfg.appsScriptUrl}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, appsScriptUrl: e.target.value })}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full border border-[#E5DDD0] bg-white px-3 py-2 text-left"
              />
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={sheetsCfg.autoSyncEnabled}
                onChange={(e) => setSheetsCfg({ ...sheetsCfg, autoSyncEnabled: e.target.checked })}
              />
              تفعيل المزامنة الدورية التلقائية كل 25 ثانية
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => saveSheetsConfigToServer(sheetsCfg)}
                className="border border-[#1E1C1A] bg-white px-3.5 py-2 font-semibold"
              >
                حفظ الإعدادات
              </button>
              <button
                type="button"
                disabled={busy || !sheetsCfg.appsScriptUrl}
                onClick={handleAppsScriptSync}
                className="inline-flex items-center gap-1.5 bg-[#8B6E43] px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                مزامنة Apps Script الآن
              </button>
            </div>
            {sheetsCfg.lastSyncStatus && (
              <p className="text-[11px] text-[#6C645B]">آخر حالة: {sheetsCfg.lastSyncStatus}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
