"use server";

import "server-only";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateStaffProfile(staffId: string, data: Record<string, unknown>) {
  const staff = await prisma.staff.update({ where: { id: staffId }, data: data as any }); // eslint-disable-line @typescript-eslint/no-explicit-any
  revalidatePath("/dashboard/staff");
  return staff;
}

export async function getTenantStaff(tenantId: string) {
  const memberships = await prisma.membership.findMany({
    where: { tenantId, isActive: true, role: "STAFF" },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true, telegramChatId: true } },
      staff: true,
    },
    orderBy: { createdAt: "asc" },
  });
  return memberships.filter((m) => m.staff);
}

export async function getTenantResources(tenantId: string) {
  return prisma.resource.findMany({
    where: { tenantId },
    include: { services: true },
    orderBy: { name: "asc" },
  });
}

export async function createResource(tenantId: string, data: {
  name: string;
  type: "ROOM" | "WORKPLACE" | "EQUIPMENT" | "OTHER";
  capacity?: number;
}) {
  return prisma.resource.create({ data: { tenantId, ...data, capacity: data.capacity ?? 1 } });
}

export async function updateResource(id: string, data: {
  name?: string;
  type?: "ROOM" | "WORKPLACE" | "EQUIPMENT" | "OTHER";
  capacity?: number;
}) {
  return prisma.resource.update({ where: { id }, data });
}

export async function deleteResource(id: string) {
  await prisma.resource.delete({ where: { id } });
  revalidatePath("/dashboard/staff");
}

export async function getStaffSchedule(staffId: string, dateFrom: Date, dateTo: Date) {
  return prisma.booking.findMany({
    where: {
      staffId,
      startAt: { gte: dateFrom },
      endAt: { lte: dateTo },
      status: { in: ["PENDING", "CONFIRMED"] },
    },
    include: {
      client: { select: { id: true, name: true, phone: true } },
      service: { select: { id: true, name: true, durationMinutes: true } },
    },
    orderBy: { startAt: "asc" },
  });
}
