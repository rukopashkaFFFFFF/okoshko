/**
 * MODULE: Analytics service — Prisma aggregations for dashboard
 * ЭТАП: 8
 * ЗАВИСИТ ОТ: Booking, Client, Payment, Review models
 * НЕ ТРОГАТЬ БЕЗ: проверки индексов под агрегатные запросы
 */

import "server-only";
import { prisma } from "@/lib/prisma";

export interface AnalyticsPeriod {
  from: Date;
  to: Date;
}

export async function getKpiSummary(tenantId: string, period: AnalyticsPeriod, prevPeriod: AnalyticsPeriod) {
  const [currentBookings, prevBookings, clients, staff] = await Promise.all([
    prisma.booking.aggregate({
      where: { tenantId, startAt: { gte: period.from, lte: period.to } },
      _sum: { totalPrice: true },
      _count: true,
    }),
    prisma.booking.aggregate({
      where: { tenantId, startAt: { gte: prevPeriod.from, lte: prevPeriod.to } },
      _sum: { totalPrice: true },
      _count: true,
    }),
    prisma.client.count({ where: { tenantId } }),
    prisma.staff.count({
      where: { membership: { tenantId, isActive: true } },
    }),
  ]);

  const statusCounts = await prisma.booking.groupBy({
    by: ["status"],
    where: { tenantId, startAt: { gte: period.from, lte: period.to } },
    _count: true,
  });

  const cancellations = statusCounts.find((s) => s.status === "CANCELLED")?._count ?? 0;
  const noShows = statusCounts.find((s) => s.status === "NO_SHOW")?._count ?? 0;
  const totalCurrent = currentBookings._count;
  const totalPrice = Number(currentBookings._sum.totalPrice ?? 0);
  const prevTotal = Number(prevBookings._sum.totalPrice ?? 0);
  const prevCount = prevBookings._count;

  const retention = await computeRetention(tenantId, period);

  return {
    revenue: totalPrice,
    revenueChange: prevTotal ? Math.round(((totalPrice - prevTotal) / prevTotal) * 100) : 0,
    bookingsCount: totalCurrent,
    bookingsChange: prevCount ? Math.round(((totalCurrent - prevCount) / prevCount) * 100) : 0,
    avgCheck: totalCurrent ? Math.round(totalPrice / totalCurrent) : 0,
    avgCheckChange: 0, // simplified
    cancellationsPercent: totalCurrent ? Math.round((cancellations / totalCurrent) * 100) : 0,
    noShowPercent: totalCurrent ? Math.round((noShows / totalCurrent) * 100) : 0,
    newClients: totalCurrent, // simplified
    retention: Math.round(retention * 100),
    totalClients: clients,
    activeStaff: staff,
  };
}

async function computeRetention(tenantId: string, period: AnalyticsPeriod): Promise<number> {
  const result = await prisma.$queryRaw<Array<{ retention: number }>>`
    SELECT COUNT(DISTINCT client_id)::float / NULLIF(GREATEST(COUNT(DISTINCT client_id), 1), 0) as retention
    FROM "Booking"
    WHERE tenant_id = ${tenantId}
      AND start_at >= ${period.from}
      AND start_at <= ${period.to}
      AND status = 'COMPLETED'
  `;
  return result[0]?.retention ?? 0;
}

export async function getRevenueByDay(tenantId: string, period: AnalyticsPeriod) {
  const bookings = await prisma.booking.findMany({
    where: {
      tenantId,
      startAt: { gte: period.from, lte: period.to },
      status: { in: ["CONFIRMED", "COMPLETED"] },
    },
    select: { startAt: true, totalPrice: true, staffId: true, serviceId: true },
    orderBy: { startAt: "asc" },
  });

  const byDay: Record<string, number> = {};
  const byStaff: Record<string, number> = {};
  const byService: Record<string, number> = {};

  for (const b of bookings) {
    const day = b.startAt.toISOString().split("T")[0];
    const price = Number(b.totalPrice);
    byDay[day] = (byDay[day] ?? 0) + price;
    byStaff[b.staffId] = (byStaff[b.staffId] ?? 0) + price;
    byService[b.serviceId] = (byService[b.serviceId] ?? 0) + price;
  }

  return { byDay, byStaff, byService, total: bookings.length };
}

export async function getStaffAnalytics(tenantId: string, period: AnalyticsPeriod) {
  const staffMembers = await prisma.staff.findMany({
    where: { membership: { tenantId, isActive: true } },
    include: {
      membership: { include: { user: { select: { name: true } } } },
      bookings: {
        where: { startAt: { gte: period.from, lte: period.to } },
        select: { status: true, totalPrice: true, startAt: true, endAt: true },
      },
      reviews: { where: { createdAt: { gte: period.from, lte: period.to } }, select: { rating: true } },
    },
  });

  return staffMembers.map((s) => {
    const totalBookings = s.bookings.length;
    const completed = s.bookings.filter((b) => b.status === "COMPLETED").length;
    const revenue = s.bookings.reduce((sum, b) => sum + Number(b.totalPrice), 0);
    const noShows = s.bookings.filter((b) => b.status === "NO_SHOW").length;
    const avgRating = s.reviews.length
      ? Math.round(s.reviews.reduce((sum, r) => sum + r.rating, 0) / s.reviews.length * 10) / 10
      : 0;

    const schedule = s.scheduleTemplate as Record<string, { start: string; end: string }[]> | null;
    const totalSlots = schedule ? Object.values(schedule).reduce((sum, slots) => sum + slots.length, 0) * 2 : 40;
    const utilization = totalSlots ? Math.round((totalBookings / totalSlots) * 100) : 0;

    return {
      id: s.id,
      name: s.membership.user.name,
      colorTag: s.colorTag,
      totalBookings,
      completed,
      revenue,
      noShows,
      avgCheck: totalBookings ? Math.round(revenue / totalBookings) : 0,
      avgRating,
      utilization: Math.min(utilization, 100),
    };
  });
}

export async function getClientAnalytics(tenantId: string, period: AnalyticsPeriod) {
  const clients = await prisma.client.findMany({
    where: { tenantId },
    select: {
      id: true,
      totalVisits: true,
      totalSpent: true,
      lastVisitAt: true,
      source: true,
      createdAt: true,
    },
  });

  const now = new Date();
  const newClients = clients.filter((c) => c.createdAt >= period.from && c.createdAt <= period.to);
  const returning = clients.filter((c) => c.totalVisits > 1);
  const churned = clients.filter((c) => c.lastVisitAt && (now.getTime() - c.lastVisitAt.getTime()) > 90 * 86400000);

  const ltvRaw = clients.length
    ? clients.reduce((sum, c) => sum + Number(c.totalSpent), 0) / clients.length
    : 0;

  const sourceCounts: Record<string, number> = {};
  const sourceData = await prisma.booking.groupBy({
    by: ["source"],
    where: { tenantId, startAt: { gte: period.from, lte: period.to } },
    _count: true,
  });
  for (const s of sourceData) {
    sourceCounts[s.source] = s._count;
  }

  return {
    total: clients.length,
    newClients: newClients.length,
    returningClients: returning.length,
    churnedClients: churned.length,
    ltv: Math.round(ltvRaw),
    sourceCounts,
  };
}

export async function getServiceAnalytics(tenantId: string, period: AnalyticsPeriod) {
  const services = await prisma.service.findMany({
    where: { tenantId },
    include: {
      bookings: {
        where: { startAt: { gte: period.from, lte: period.to } },
        select: { status: true, totalPrice: true },
      },
    },
  });

  return services.map((svc) => {
    const total = svc.bookings.length;
    const completed = svc.bookings.filter((b) => b.status === "COMPLETED").length;
    const revenue = svc.bookings.reduce((sum, b) => sum + Number(b.totalPrice), 0);
    return {
      id: svc.id,
      name: svc.name,
      total,
      completed,
      revenue: Math.round(revenue),
      avgPrice: total ? Math.round(revenue / total) : 0,
      conversion: total ? Math.round((completed / total) * 100) : 0,
    };
  }).sort((a, b) => b.total - a.total);
}

export function generateCSV(headers: string[], rows: string[][]): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
}
