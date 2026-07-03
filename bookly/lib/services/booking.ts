/**
 * MODULE: Booking Service — overlap checking, slot availability, CRUD
 * ЭТАП: 3
 * ЗАВИСИТ ОТ: Service, Staff, Booking models
 * НЕ ТРОГАТЬ БЕЗ: проверки тестов на пересечения
 */

import "server-only";
import { prisma } from "@/lib/prisma";
import { slotsOverlap, type TimeSlot } from "./booking-utils";

export interface OverlapCheckParams {
  staffId: string;
  startAt: Date;
  endAt: Date;
  excludeBookingId?: string;
  resourceId?: string;
}

export async function checkStaffOverlap(params: OverlapCheckParams): Promise<boolean> {
  const { staffId, startAt, endAt, excludeBookingId } = params;

  const existing = await prisma.booking.findFirst({
    where: {
      staffId,
      status: { in: ["PENDING", "CONFIRMED"] },
      startAt: { lt: endAt },
      endAt: { gt: startAt },
      ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
    },
    select: { id: true },
  });

  return !!existing;
}

export async function checkResourceOverlap(params: OverlapCheckParams): Promise<boolean> {
  if (!params.resourceId) return false;

  const existing = await prisma.booking.findFirst({
    where: {
      resourceId: params.resourceId,
      status: { in: ["PENDING", "CONFIRMED"] },
      startAt: { lt: params.endAt },
      endAt: { gt: params.startAt },
      ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
    },
    select: { id: true },
  });

  return !!existing;
}

export async function findAvailableSlots(params: {
  staffId: string;
  date: Date;
  durationMinutes: number;
  bufferBefore?: number;
  bufferAfter?: number;
  resourceId?: string;
}): Promise<TimeSlot[]> {
  const { staffId, date, durationMinutes, bufferBefore = 0, bufferAfter = 0, resourceId } = params;

  const staff = await prisma.staff.findUnique({
    where: { id: staffId },
    include: { membership: true },
  });
  if (!staff || !staff.isBookable) return [];

  const schedule = staff.scheduleTemplate as Record<string, { start: string; end: string }[]> | null;
  if (!schedule) return [];

  const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const dayName = dayNames[date.getDay()];

  const daySlots = schedule[dayName];
  if (!daySlots || daySlots.length === 0) return [];

  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const existingBookings = await prisma.booking.findMany({
    where: {
      staffId,
      status: { in: ["PENDING", "CONFIRMED"] },
      startAt: { gte: dayStart },
      endAt: { lt: dayEnd },
    },
    select: { startAt: true, endAt: true },
    orderBy: { startAt: "asc" },
  });

  if (resourceId) {
    const resourceBookings = await prisma.booking.findMany({
      where: {
        resourceId,
        status: { in: ["PENDING", "CONFIRMED"] },
        startAt: { gte: dayStart },
        endAt: { lt: dayEnd },
      },
      select: { startAt: true, endAt: true },
      orderBy: { startAt: "asc" },
    });
    existingBookings.push(...resourceBookings);
  }

  const availableSlots: TimeSlot[] = [];

  for (const slot of daySlots) {
    const [startH, startM] = slot.start.split(":").map(Number);
    const [endH, endM] = slot.end.split(":").map(Number);

    let current = new Date(date);
    current.setHours(startH, startM, 0, 0);
    const slotEnd = new Date(date);
    slotEnd.setHours(endH, endM, 0, 0);

    const stepMinutes = 30;
    const totalDuration = durationMinutes + bufferBefore + bufferAfter;

    while (current.getTime() + totalDuration * 60000 <= slotEnd.getTime()) {
      const slotStart = new Date(current.getTime() + bufferBefore * 60000);
      const slotEndTime = new Date(slotStart.getTime() + durationMinutes * 60000);

      if (slotStart > new Date()) {
        const overlapsExisting = existingBookings.some(
          (b) => slotsOverlap({ start: slotStart, end: slotEndTime }, { start: b.startAt, end: b.endAt })
        );

        if (!overlapsExisting) {
          availableSlots.push({ start: new Date(slotStart), end: new Date(slotEndTime) });
        }
      }

      current = new Date(current.getTime() + stepMinutes * 60000);
    }
  }

  return availableSlots;
}

export async function createBooking(data: {
  tenantId: string;
  clientId: string;
  staffId: string;
  serviceId: string;
  startAt: Date;
  endAt: Date;
  source?: string;
  totalPrice: number;
  clientComment?: string;
  resourceId?: string;
}) {
  const overlap = await checkStaffOverlap({
    staffId: data.staffId,
    startAt: data.startAt,
    endAt: data.endAt,
    resourceId: data.resourceId,
  });
  if (overlap) {
    throw new Error("BOOKING_OVERLAP");
  }

  if (data.resourceId) {
    const resourceOverlap = await checkResourceOverlap({
      staffId: data.staffId,
      startAt: data.startAt,
      endAt: data.endAt,
      resourceId: data.resourceId,
    });
    if (resourceOverlap) {
      throw new Error("RESOURCE_OVERLAP");
    }
  }

  return prisma.booking.create({ data: { ...data, source: (data.source ?? "ONLINE_LINK") as "ONLINE_LINK" | "WIDGET" | "MAP" | "CATALOG" | "MANUAL" } });
}

export async function updateBookingStatus(
  bookingId: string,
  status: "CONFIRMED" | "CANCELLED" | "COMPLETED" | "NO_SHOW",
  cancelReason?: string
) {
  const updateData: Record<string, unknown> = { status };
  if (status === "CANCELLED") {
    updateData.cancelledAt = new Date();
    updateData.cancelReason = cancelReason;
  }

  const booking = await prisma.booking.update({
    where: { id: bookingId },
    data: updateData,
    include: { client: true },
  });

  if (status === "COMPLETED") {
    await prisma.client.update({
      where: { id: booking.clientId },
      data: {
        totalVisits: { increment: 1 },
        totalSpent: { increment: booking.totalPrice },
        lastVisitAt: booking.endAt,
      },
    });
  }

  return booking;
}

export async function moveBooking(bookingId: string, newStartAt: Date) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { service: true },
  });
  if (!booking) throw new Error("NOT_FOUND");

  const duration = booking.endAt.getTime() - booking.startAt.getTime();
  const newEndAt = new Date(newStartAt.getTime() + duration);

  const overlap = await checkStaffOverlap({
    staffId: booking.staffId,
    startAt: newStartAt,
    endAt: newEndAt,
    excludeBookingId: bookingId,
    resourceId: booking.resourceId ?? undefined,
  });

  if (overlap) throw new Error("BOOKING_OVERLAP");

  return prisma.booking.update({
    where: { id: bookingId },
    data: { startAt: newStartAt, endAt: newEndAt },
  });
}

export async function getBookingsForDateRange(
  tenantId: string,
  staffId: string | null,
  dateFrom: Date,
  dateTo: Date
) {
  const where: Record<string, unknown> = {
    tenantId,
    startAt: { gte: dateFrom },
    endAt: { lte: dateTo },
  };
  if (staffId) where.staffId = staffId;

  return prisma.booking.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, phone: true, email: true } },
      staff: {
        include: {
          membership: { include: { user: { select: { name: true } } } },
        },
      },
      service: { select: { id: true, name: true, durationMinutes: true, price: true } },
    },
    orderBy: [{ startAt: "asc" }],
  });
}
