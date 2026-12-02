import net from 'net';
import type {
  NotificationChannelConfig,
  NotificationLogEntry,
  StoreOrder,
} from '../src/types/store.ts';
import { storeDb } from './storage.ts';

function isPrivateOrBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === 'metadata.google.internal'
  ) {
    return true;
  }

  const ipVersion = net.isIP(lower);
  if (ipVersion === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
  }

  if (ipVersion === 6) {
    if (lower === '::1' || lower.startsWith('fe80:') || lower.startsWith('fc') || lower.startsWith('fd')) {
      return true;
    }
  }

  return false;
}

export function assertSafeExternalUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('رابط غير صالح.');
  }
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new Error('يجب أن يبدأ الرابط بـ https:// أو http://.');
  }
  if (!parsed.hostname || isPrivateOrBlockedHostname(parsed.hostname)) {
    throw new Error('عنوان الرابط غير مسموح به لأسباب أمنية.');
  }
  return parsed;
}

export function formatOrderNotificationText(order: StoreOrder, storeName: string): string {
  const itemsText = order.items
    .map((item) => `• ${item.name} × ${item.quantity} (${item.price} DH)`)
    .join('\n');

  return [
    `🛍️ طلب جديد في ${storeName}`,
    `رقم الطلب: ${order.orderNumber}`,
    `العميلة: ${order.customerName}`,
    `الهاتف: ${order.phone}`,
    `المدينة: ${order.city}`,
    `العنوان: ${order.address}`,
    itemsText,
    `المجموع الكلي: ${order.total} DH (الدفع عند الاستلام)`,
    order.notes ? `ملاحظات: ${order.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function dispatchSingleChannel(
  channel: NotificationChannelConfig,
  textMessage: string
): Promise<{ success: boolean; detail: string }> {
  const cfg = channel.config || {};

  try {
    switch (channel.type) {
      case 'ntfy': {
        const url = assertSafeExternalUrl(cfg.topicUrl || '');
        const res = await fetch(url.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain; charset=utf-8', Title: 'New COD Order' },
          body: textMessage,
        });
        return { success: res.ok, detail: `ntfy HTTP ${res.status}` };
      }

      case 'telegram': {
        const token = (cfg.botToken || '').trim();
        const chatId = (cfg.chatId || '').trim();
        if (!token || !chatId) {
          return { success: false, detail: 'رمز البوت أو Chat ID غير مكتمل' };
        }
        const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text: textMessage }),
        });
        return { success: res.ok, detail: `Telegram HTTP ${res.status}` };
      }

      case 'discord': {
        const url = assertSafeExternalUrl(cfg.webhookUrl || '');
        if (!url.hostname.endsWith('discord.com') && !url.hostname.endsWith('discordapp.com')) {
          return { success: false, detail: 'يجب أن يكون رابط Webhook تابعاً لـ Discord' };
        }
        const res = await fetch(url.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: textMessage }),
        });
        return { success: res.ok, detail: `Discord HTTP ${res.status}` };
      }

      case 'callmebot': {
        const phone = encodeURIComponent((cfg.phone || '').trim());
        const apiKey = encodeURIComponent((cfg.apiKey || '').trim());
        if (!phone || !apiKey) {
          return { success: false, detail: 'رقم الهاتف أو مفتاح CallMeBot ناقص' };
        }
        const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodeURIComponent(
          textMessage
        )}&apikey=${apiKey}`;
        const res = await fetch(url);
        return { success: res.ok, detail: `CallMeBot HTTP ${res.status}` };
      }

      case 'meta_whatsapp': {
        const phoneNumberId = (cfg.phoneNumberId || '').trim();
        const accessToken = (cfg.accessToken || '').trim();
        const recipient = (cfg.recipientPhone || '').trim();
        if (!phoneNumberId || !accessToken || !recipient) {
          return { success: false, detail: 'بيانات Meta Cloud API ناقصة' };
        }
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(phoneNumberId)}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: recipient,
              type: 'text',
              text: { body: textMessage },
            }),
          }
        );
        return { success: res.ok, detail: `Meta WhatsApp HTTP ${res.status}` };
      }

      case 'ultramsg': {
        const instanceId = (cfg.instanceId || '').trim();
        const token = (cfg.token || '').trim();
        const to = (cfg.to || '').trim();
        if (!instanceId || !token || !to) {
          return { success: false, detail: 'بيانات UltraMsg ناقصة' };
        }
        const params = new URLSearchParams({ token, to, body: textMessage });
        const res = await fetch(
          `https://api.ultramsg.com/${encodeURIComponent(instanceId)}/messages/chat`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString(),
          }
        );
        return { success: res.ok, detail: `UltraMsg HTTP ${res.status}` };
      }

      case 'twilio': {
        const sid = (cfg.accountSid || '').trim();
        const authToken = (cfg.authToken || '').trim();
        const from = (cfg.from || '').trim();
        const to = (cfg.to || '').trim();
        if (!sid || !authToken || !from || !to) {
          return { success: false, detail: 'بيانات Twilio ناقصة' };
        }
        const params = new URLSearchParams({ From: from, To: to, Body: textMessage });
        const auth = Buffer.from(`${sid}:${authToken}`).toString('base64');
        const res = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );
        return { success: res.ok, detail: `Twilio HTTP ${res.status}` };
      }

      default:
        return { success: false, detail: 'قناة غير مدعومة' };
    }
  } catch (err) {
    return {
      success: false,
      detail: err instanceof Error ? err.message : 'فشل الإرسال',
    };
  }
}

export async function dispatchOrderNotifications(
  order: StoreOrder,
  eventLabel = 'طلب جديد'
): Promise<NotificationLogEntry[]> {
  const settings = storeDb.getSettings();
  const channels = storeDb.getNotifications().filter((c) => c.enabled);
  const message = formatOrderNotificationText(order, settings.storeName);

  const logs: NotificationLogEntry[] = [];
  for (const channel of channels) {
    const result = await dispatchSingleChannel(channel, message);
    const logEntry: NotificationLogEntry = {
      id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      channelId: channel.id,
      channelType: channel.type,
      channelLabel: channel.label,
      event: `${eventLabel}: ${order.orderNumber}`,
      success: result.success,
      message: result.detail,
      createdAt: new Date().toISOString(),
    };
    storeDb.appendNotificationLog(logEntry);
    logs.push(logEntry);
  }
  return logs;
}

export async function testNotificationChannel(
  channel: NotificationChannelConfig
): Promise<NotificationLogEntry> {
  const settings = storeDb.getSettings();
  const sampleText = `✅ رسالة اختبارية من متجر ${settings.storeName} (${new Date().toLocaleTimeString('ar-MA')})`;
  const result = await dispatchSingleChannel(channel, sampleText);
  const entry: NotificationLogEntry = {
    id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    channelId: channel.id,
    channelType: channel.type,
    channelLabel: channel.label,
    event: 'اختبار فوري',
    success: result.success,
    message: result.detail,
    createdAt: new Date().toISOString(),
  };
  storeDb.appendNotificationLog(entry);
  return entry;
}

export async function detectTelegramChatIds(botToken: string): Promise<
  Array<{ chatId: string; title: string; username?: string }>
> {
  const cleanToken = botToken.trim();
  if (!cleanToken) throw new Error('يرجى إدخال رمز البوت أولاً.');
  const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(cleanToken)}/getUpdates`);
  if (!res.ok) {
    throw new Error(`تعذر الاتصال بـ Telegram (HTTP ${res.status})`);
  }
  const data = (await res.json()) as {
    ok: boolean;
    result?: Array<{
      message?: { chat?: { id: number; first_name?: string; title?: string; username?: string } };
    }>;
  };
  const seen = new Map<string, { chatId: string; title: string; username?: string }>();
  for (const item of data.result || []) {
    const chat = item.message?.chat;
    if (chat?.id !== undefined) {
      const idStr = String(chat.id);
      if (!seen.has(idStr)) {
        seen.set(idStr, {
          chatId: idStr,
          title: chat.title || chat.first_name || idStr,
          username: chat.username,
        });
      }
    }
  }
  return Array.from(seen.values());
}
