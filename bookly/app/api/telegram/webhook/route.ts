/**
 * MODULE: Telegram webhook handler
 * ЭТАП: 5
 * ЗАВИСИТ ОТ: lib/telegram/bot.ts, grammy
 */

import { webhookCallback } from "grammy";
import { getBot, verifyLinkToken, linkTelegramToUser, verifyClientLinkToken } from "@/lib/telegram/bot";
import { prisma } from "@/lib/prisma";
import { updateBookingStatus } from "@/lib/services/booking";

const bot = getBot();

if (bot) {
  bot.command("start", async (ctx) => {
    const payload = ctx.match;
    if (payload) {
      if (payload.startsWith("link_")) {
        const token = payload.slice(5);
        const userId = await verifyLinkToken(token);
        if (userId && ctx.chat?.id) {
          await linkTelegramToUser(userId, ctx.chat.id);
          const user = await prisma.user.findUnique({ where: { id: userId } });
          await ctx.reply(`${user?.name ?? "Сотрудник"}, уведомления о ваших записях подключены ✅`);
          return;
        }
        await ctx.reply("Ссылка устарела. Попробуйте снова из раздела настроек.");
        return;
      }

      if (payload.startsWith("client_")) {
        const token = payload.slice(7);
        const clientId = await verifyClientLinkToken(token);
        if (clientId && ctx.chat?.id) {
          await prisma.client.update({
            where: { id: clientId },
            data: { telegramChatId: BigInt(ctx.chat.id) },
          });
          await ctx.reply("Уведомления о записях подключены ✅");
          return;
        }
        await ctx.reply("Ссылка устарела. Попробуйте снова.");
        return;
      }
    }

    await ctx.reply("Добро пожаловать в BOOKLY! Используйте ссылку из личного кабинета для подключения уведомлений.");
  });

  bot.callbackQuery(/confirm:(.+)/, async (ctx) => {
    const bookingId = ctx.match[1];
    await updateBookingStatus(bookingId, "CONFIRMED");
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
    await ctx.answerCallbackQuery({ text: "Запись подтверждена ✅" });
  });

  bot.callbackQuery(/cancel:(.+)/, async (ctx) => {
    const bookingId = ctx.match[1];
    await updateBookingStatus(bookingId, "CANCELLED", "Отменено через Telegram");
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
    await ctx.answerCallbackQuery({ text: "Запись отменена ❌" });
  });
}

export const POST = bot ? webhookCallback(bot, "std/http") : async () => new Response("Bot not configured", { status: 503 });
