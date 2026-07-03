/**
 * MODULE: Telegram bot — webhook handler, link mechanism, message formatting
 * ЭТАП: 5
 * ЗАВИСИТ ОТ: Redis, User/Booking models
 * НЕ ТРОГАТЬ БЕЗ: проверки совместимости с grammy API
 */

import "server-only";
import { Bot, InlineKeyboard } from "grammy";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TELEGRAM_BOT_TOKEN) {
  console.warn("TELEGRAM_BOT_TOKEN not set — bot disabled");
}

let bot: Bot | null = null;
if (TELEGRAM_BOT_TOKEN) {
  bot = new Bot(TELEGRAM_BOT_TOKEN);
}

export function getBot(): Bot | null {
  return bot;
}

const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET ?? "default-secret-change-me";
export function getWebhookSecret(): string {
  return WEBHOOK_SECRET;
}

export async function generateLinkToken(userId: string): Promise<string> {
  const token = randomUUID().replace(/-/g, "").slice(0, 16);
  await redis.set(`tg_link:${token}`, userId, "EX", 600);
  return token;
}

export async function verifyLinkToken(token: string): Promise<string | null> {
  const userId = await redis.get(`tg_link:${token}`);
  if (userId) {
    await redis.del(`tg_link:${token}`);
  }
  return userId;
}

export async function generateClientLinkToken(clientId: string): Promise<string> {
  const token = randomUUID().replace(/-/g, "").slice(0, 16);
  await redis.set(`tg_client_link:${token}`, clientId, "EX", 600);
  return token;
}

export async function verifyClientLinkToken(token: string): Promise<string | null> {
  const clientId = await redis.get(`tg_client_link:${token}`);
  if (clientId) {
    await redis.del(`tg_client_link:${token}`);
  }
  return clientId;
}

export async function linkTelegramToUser(userId: string, chatId: number): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { telegramChatId: BigInt(chatId) },
  });
}

export async function unlinkTelegram(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { telegramChatId: null },
  });
}

export function formatNewBookingMessage(data: {
  clientName: string;
  serviceName: string;
  startAt: string;
  clientComment?: string;
  bookingId: string;
}) {
  const date = new Date(data.startAt).toLocaleDateString("ru", {
    weekday: "long", day: "numeric", month: "long",
  });
  const time = new Date(data.startAt).toLocaleTimeString("ru", {
    hour: "2-digit", minute: "2-digit",
  });
  const text = [
    `✂️ *Новая запись*`,
    ``,
    `👤 Клиент: ${data.clientName}`,
    `💇 Услуга: ${data.serviceName}`,
    `📅 ${date} в ${time}`,
    data.clientComment ? `💬 Комментарий: ${data.clientComment}` : "",
  ].filter(Boolean).join("\n");

  const keyboard = new InlineKeyboard()
    .text("✅ Подтвердить", `confirm:${data.bookingId}`)
    .text("❌ Отменить", `cancel:${data.bookingId}`);

  return { text, keyboard };
}

export function formatCancellationMessage(data: {
  clientName: string;
  serviceName: string;
  startAt: string;
  reason?: string;
}) {
  const date = new Date(data.startAt).toLocaleDateString("ru", {
    weekday: "long", day: "numeric", month: "long",
  });
  const time = new Date(data.startAt).toLocaleTimeString("ru", {
    hour: "2-digit", minute: "2-digit",
  });
  return [
    `❌ *Запись отменена*`,
    ``,
    `👤 Клиент: ${data.clientName}`,
    `💇 Услуга: ${data.serviceName}`,
    `📅 ${date} в ${time}`,
    data.reason ? `Причина: ${data.reason}` : "",
  ].filter(Boolean).join("\n");
}

export function formatReminderMessage(data: {
  clientName: string;
  serviceName: string;
  startAt: string;
}) {
  const date = new Date(data.startAt).toLocaleDateString("ru", {
    weekday: "long", day: "numeric", month: "long",
  });
  const time = new Date(data.startAt).toLocaleTimeString("ru", {
    hour: "2-digit", minute: "2-digit",
  });
  return [
    `⏰ *Напоминание о записи*`,
    ``,
    `👤 Клиент: ${data.clientName}`,
    `💇 Услуга: ${data.serviceName}`,
    `📅 ${date} в ${time}`,
  ].join("\n");
}

export function formatTipNotification(data: {
  amount: number;
  clientName: string;
  serviceName: string;
}) {
  return [
    `💰 *Чаевые!*`,
    ``,
    `👤 Клиент: ${data.clientName}`,
    `💇 Услуга: ${data.serviceName}`,
    `💵 Сумма: ${data.amount} ₽`,
  ].join("\n");
}
