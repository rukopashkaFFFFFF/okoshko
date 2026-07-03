import "server-only";
import { Queue, Worker } from "bullmq";
import { prisma } from "@/lib/prisma";
import { dispatchNotification, hasNotificationBeenSent } from "@/lib/services/notify-dispatcher";

const connection = {
  host: process.env.REDIS_HOST ?? "localhost",
  port: Number(process.env.REDIS_PORT ?? 6379),
};

export const notificationQueue = new Queue("notifications", { connection });
export const reminderQueue = new Queue("reminders", { connection });

interface NotificationJobData {
  type: string;
  bookingId: string;
  tenantId: string;
  staffId?: string;
  clientId?: string;
  meta?: Record<string, unknown>;
}

export async function enqueueNotification(payload: NotificationJobData) {
  await notificationQueue.add("send", payload, {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
  });
}

export async function scheduleReminder(bookingId: string, remindAt: Date, type: "BOOKING_REMINDER_24H" | "BOOKING_REMINDER_2H") {
  await reminderQueue.add(type, { bookingId, type }, {
    delay: remindAt.getTime() - Date.now(),
    attempts: 3,
  });
}

export function createWorkers() {
  new Worker<NotificationJobData>("notifications", async (job) => {
    const d = job.data;
    await dispatchNotification({
      type: d.type,
      bookingId: d.bookingId,
      tenantId: d.tenantId,
      staffId: d.staffId,
      clientId: d.clientId,
      meta: d.meta,
    });
  }, { connection });

  new Worker<{ bookingId: string; type: string }>("reminders", async (job) => {
    const { bookingId, type } = job.data;
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking || booking.status === "CANCELLED" || booking.status === "NO_SHOW") return;

    const alreadySent = await hasNotificationBeenSent(bookingId, type, "TELEGRAM");
    if (alreadySent) return;

    await dispatchNotification({
      type: type as "BOOKING_CREATED" | "BOOKING_CONFIRMED" | "BOOKING_CANCELLED" | "BOOKING_REMINDER_24H" | "BOOKING_REMINDER_2H" | "REVIEW_REQUEST" | "TIP_RECEIVED",
      bookingId,
      tenantId: booking.tenantId,
      staffId: booking.staffId,
      clientId: booking.clientId,
    });
  }, { connection });
}
