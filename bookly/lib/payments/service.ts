/**
 * MODULE: Payment service — managing payments, updating bookings
 * ЭТАП: 7
 * ЗАВИСИТ ОТ: yookassa.ts, Booking model
 */

import "server-only";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { createPayment as yooCreatePayment, getPayment as yooGetPayment } from "./yookassa";
import { enqueueNotification } from "@/lib/queue";

export async function initiatePrepayment(bookingId: string, returnUrl: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true, client: true, tenant: true },
  });
  if (!booking) throw new Error("Booking not found");

  const amount = booking.prepaymentAmount
    ? Number(booking.prepaymentAmount)
    : Math.round(Number(booking.totalPrice) * 0.3);

  const idempotenceKey = randomUUID();

  const payment = await yooCreatePayment({
    amount,
    description: `Предоплата: ${booking.service.name} — ${booking.client.name}`,
    returnUrl,
    metadata: {
      bookingId: booking.id,
      tenantId: booking.tenantId,
      type: "PREPAYMENT",
    },
    idempotenceKey,
  });

  await prisma.payment.create({
    data: {
      tenantId: booking.tenantId,
      bookingId: booking.id,
      provider: "YOOKASSA",
      providerPaymentId: payment.id,
      amount,
      type: "PREPAYMENT",
      status: "PENDING",
      rawPayload: JSON.parse(JSON.stringify(payment)),
    },
  });

  return {
    paymentId: payment.id,
    confirmationUrl: payment.confirmation?.confirmation_url,
  };
}

export async function initiateTipPayment(params: {
  bookingId: string;
  amount: number;
  tenantId: string;
  returnUrl: string;
}) {
  const booking = await prisma.booking.findUnique({
    where: { id: params.bookingId },
    include: { client: true, service: true },
  });
  if (!booking) throw new Error("Booking not found");

  const idempotenceKey = randomUUID();

  const payment = await yooCreatePayment({
    amount: params.amount,
    description: `Чаевые: ${booking.service.name}`,
    returnUrl: params.returnUrl,
    metadata: {
      bookingId: booking.id,
      tenantId: params.tenantId,
      type: "TIP",
      amount: String(params.amount),
    },
    idempotenceKey,
  });

  await prisma.payment.create({
    data: {
      tenantId: params.tenantId,
      bookingId: booking.id,
      provider: "YOOKASSA",
      providerPaymentId: payment.id,
      amount: params.amount,
      type: "TIP",
      status: "PENDING",
      rawPayload: JSON.parse(JSON.stringify(payment)),
    },
  });

  return {
    paymentId: payment.id,
    confirmationUrl: payment.confirmation?.confirmation_url,
  };
}

export async function handleSuccessfulPayment(providerPaymentId: string) {
  const paymentRecord = await prisma.payment.findFirst({
    where: { providerPaymentId },
    include: { booking: { include: { staff: true } } },
  });
  if (!paymentRecord) throw new Error("Payment record not found");

  const yooPayment = await yooGetPayment(providerPaymentId);
  if (yooPayment.status !== "succeeded") return;

  await prisma.payment.update({
    where: { id: paymentRecord.id },
    data: { status: "SUCCEEDED", rawPayload: JSON.parse(JSON.stringify(yooPayment)) },
  });

  if (paymentRecord.type === "PREPAYMENT" && paymentRecord.bookingId) {
    await prisma.booking.update({
      where: { id: paymentRecord.bookingId },
      data: {
        status: "CONFIRMED",
        prepaymentStatus: "SUCCEEDED",
      },
    });

    if (paymentRecord.booking) {
      await enqueueNotification({
        type: "BOOKING_CONFIRMED",
        bookingId: paymentRecord.bookingId,
        tenantId: paymentRecord.tenantId,
        staffId: paymentRecord.booking.staffId,
      });
    }
  }

  if (paymentRecord.type === "TIP" && paymentRecord.bookingId) {
    await prisma.booking.update({
      where: { id: paymentRecord.bookingId },
      data: {
        tipAmount: { increment: paymentRecord.amount },
        tipStatus: "SUCCEEDED",
      },
    });

    if (paymentRecord.booking) {
      await enqueueNotification({
        type: "TIP_RECEIVED",
        bookingId: paymentRecord.bookingId,
        tenantId: paymentRecord.tenantId,
        staffId: paymentRecord.booking.staffId,
        meta: { amount: Number(paymentRecord.amount) },
      });
    }
  }
}

export async function handleFailedPayment(providerPaymentId: string) {
  await prisma.payment.updateMany({
    where: { providerPaymentId },
    data: { status: "CANCELLED" },
  });
}
