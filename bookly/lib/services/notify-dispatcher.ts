/**
 * MODULE: Notification Dispatcher — routes events to connected channels
 * ЭТАП: 6
 * ЗАВИСИТ ОТ: notification-channels.ts, Booking model
 * НЕ ТРОГАТЬ БЕЗ: проверки идемпотентности через Notification-лог
 */

import "server-only";
import { prisma } from "@/lib/prisma";
import { TelegramChannel, PushChannel, EmailChannel, SmsChannel, WhatsAppChannel, type NotificationPayload } from "./notification-channels";

const channels = [
  new TelegramChannel(),
  new PushChannel(),
  new EmailChannel(),
  new SmsChannel(),
  new WhatsAppChannel(),
];

export async function dispatchNotification(payload: NotificationPayload) {
  const recipients = await resolveRecipients(payload);

  for (const recipient of recipients) {
    for (const channel of channels) {
      const sent = await channel.send(payload, recipient);
      if (sent) {
        await prisma.notification.create({
          data: {
            tenantId: payload.tenantId,
            bookingId: payload.bookingId,
            channel: channel.name.toUpperCase() as "PUSH" | "TELEGRAM" | "SMS" | "WHATSAPP" | "EMAIL",
            status: "SENT",
            payload: { type: payload.type, recipient: recipient.name },
            sentAt: new Date(),
          },
        });
      } else {
        await prisma.notification.create({
          data: {
            tenantId: payload.tenantId,
            bookingId: payload.bookingId,
            channel: channel.name.toUpperCase() as "PUSH" | "TELEGRAM" | "SMS" | "WHATSAPP" | "EMAIL",
            status: "FAILED",
            payload: { type: payload.type, recipient: recipient.name, error: "send_failed" },
          },
        });
      }
    }
  }
}

async function resolveRecipients(payload: NotificationPayload) {
  const recipients: Array<{
    userId?: string;
    chatId?: number;
    email?: string;
    name?: string;
  }> = [];

  if (!payload.staffId) return recipients;

  const staff = await prisma.staff.findUnique({
    where: { id: payload.staffId },
    select: {
      membership: {
        select: {
          user: { select: { id: true, name: true, email: true, telegramChatId: true } },
          tenantId: true,
        },
      },
    },
  });

  if (!staff?.membership) return recipients;

  const user = staff.membership.user;
  const r: typeof recipients[0] = { name: user.name, userId: user.id };

  if (user.telegramChatId) r.chatId = Number(user.telegramChatId);
  if (user.email) r.email = user.email;
  recipients.push(r);

  if (!user.telegramChatId) {
    const fallback = await prisma.membership.findMany({
      where: {
        tenantId: staff.membership.tenantId,
        role: { in: ["OWNER", "ADMIN"] },
        isActive: true,
      },
      include: { user: { select: { id: true, name: true, telegramChatId: true } } },
    });

    for (const fm of fallback) {
      if (fm.user.telegramChatId && fm.user.id !== user.id) {
        recipients.push({
          name: `Admin (fallback for ${user.name})`,
          userId: fm.user.id,
          chatId: Number(fm.user.telegramChatId),
        });
      }
    }
  }

  return recipients;
}

export async function hasNotificationBeenSent(bookingId: string, type: string, channel: string): Promise<boolean> {
  const existing = await prisma.notification.findFirst({
    where: {
      bookingId,
      status: "SENT",
      channel: channel as "PUSH" | "TELEGRAM" | "SMS" | "WHATSAPP" | "EMAIL",
      payload: { path: ["type"], equals: type },
    },
  });
  return !!existing;
}
