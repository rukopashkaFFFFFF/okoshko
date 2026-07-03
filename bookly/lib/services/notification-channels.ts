import "server-only";
import { prisma } from "@/lib/prisma";
import { getBot, formatNewBookingMessage, formatCancellationMessage, formatReminderMessage, formatTipNotification } from "@/lib/telegram/bot";

export interface NotificationPayload {
  type: string;
  bookingId?: string;
  tenantId: string;
  staffId?: string;
  clientId?: string;
  meta?: Record<string, unknown>;
}

export interface NotificationChannel {
  name: string;
  send(payload: NotificationPayload, recipient: NotificationRecipient): Promise<boolean>;
}

export interface NotificationRecipient {
  userId?: string;
  chatId?: number;
  email?: string;
  phone?: string;
  pushEndpoint?: string;
  name?: string;
}

// ── Telegram Channel ──
export class TelegramChannel implements NotificationChannel {
  name = "telegram";

  async send(payload: NotificationPayload, recipient: NotificationRecipient): Promise<boolean> {
    const bot = getBot();
    if (!bot || !recipient.chatId) return false;

    try {
      const booking = payload.bookingId
        ? await prisma.booking.findUnique({
            where: { id: payload.bookingId },
            include: { client: true, service: true },
          })
        : null;

      if (!booking) return false;

      switch (payload.type) {
        case "BOOKING_CREATED": {
          const { text, keyboard } = formatNewBookingMessage({
            clientName: booking.client.name,
            serviceName: booking.service.name,
            startAt: booking.startAt.toISOString(),
            clientComment: booking.clientComment ?? undefined,
            bookingId: booking.id,
          });
          await bot.api.sendMessage(recipient.chatId, text, {
            parse_mode: "Markdown",
            reply_markup: keyboard,
          });
          return true;
        }
        case "BOOKING_CANCELLED": {
          const text = formatCancellationMessage({
            clientName: booking.client.name,
            serviceName: booking.service.name,
            startAt: booking.startAt.toISOString(),
            reason: booking.cancelReason ?? undefined,
          });
          await bot.api.sendMessage(recipient.chatId, text, { parse_mode: "Markdown" });
          return true;
        }
        case "BOOKING_CONFIRMED": {
          await bot.api.sendMessage(recipient.chatId, `✅ Запись подтверждена\n\nКлиент: ${booking.client.name}\nУслуга: ${booking.service.name}\nВремя: ${new Date(booking.startAt).toLocaleString("ru")}`);
          return true;
        }
        case "BOOKING_REMINDER_2H":
        case "BOOKING_REMINDER_24H": {
          const text = formatReminderMessage({
            clientName: booking.client.name,
            serviceName: booking.service.name,
            startAt: booking.startAt.toISOString(),
          });
          await bot.api.sendMessage(recipient.chatId, text, { parse_mode: "Markdown" });
          return true;
        }
        case "TIP_RECEIVED": {
          const text = formatTipNotification({
            amount: Number(payload.meta?.amount ?? 0),
            clientName: booking.client.name,
            serviceName: booking.service.name,
          });
          await bot.api.sendMessage(recipient.chatId, text, { parse_mode: "Markdown" });
          return true;
        }
        default:
          return false;
      }
    } catch {
      return false;
    }
  }
}

// ── Push Channel (stub — needs service worker registration) ──
export class PushChannel implements NotificationChannel {
  name = "push";

  async send(_payload: NotificationPayload, _recipient: NotificationRecipient): Promise<boolean> {
    // Web Push requires VAPID keys and web-push library
    // Stub for implementation — interface is ready
    console.warn("PushChannel: web push not yet implemented");
    return false;
  }
}

// ── Email Channel ──
export class EmailChannel implements NotificationChannel {
  name = "email";

  async send(payload: NotificationPayload, recipient: NotificationRecipient): Promise<boolean> {
    if (!recipient.email) return false;

    try {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY ?? "");

      let subject = "";
      let html = "";

      switch (payload.type) {
        case "BOOKING_CREATED":
          subject = "Новая запись — BOOKLY";
          html = `<p>У вас новая запись. Проверьте календарь.</p>`;
          break;
        case "BOOKING_REMINDER_2H":
          subject = "Напоминание: запись через 2 часа";
          html = `<p>Напоминаем о предстоящей записи.</p>`;
          break;
        default:
          return false;
      }

      await resend.emails.send({
        from: "BOOKLY <noreply@bookly.app>",
        to: recipient.email,
        subject,
        html,
      });
      return true;
    } catch {
      return false;
    }
  }
}

// ── SMS Channel (stub) ──
export class SmsChannel implements NotificationChannel {
  name = "sms";

  async send(_payload: NotificationPayload, _recipient: NotificationRecipient): Promise<boolean> {
    // TODO: подключить провайдера SMS — интерфейс готов
    console.warn("SmsChannel: SMS provider not connected");
    return false;
  }
}

// ── WhatsApp Channel (stub) ──
export class WhatsAppChannel implements NotificationChannel {
  name = "whatsapp";

  async send(_payload: NotificationPayload, _recipient: NotificationRecipient): Promise<boolean> {
    // TODO: подключить провайдера WhatsApp — интерфейс готов
    console.warn("WhatsAppChannel: WhatsApp provider not connected");
    return false;
  }
}
