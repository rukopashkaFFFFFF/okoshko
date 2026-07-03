"use server";

import "server-only";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getCategories(tenantId: string) {
  return prisma.serviceCategory.findMany({
    where: { tenantId },
    include: { services: { where: { isActive: true }, include: { staff: true } } },
    orderBy: { sortOrder: "asc" },
  });
}

export async function createCategory(tenantId: string, data: { name: string; sortOrder?: number }) {
  const max = await prisma.serviceCategory.findFirst({
    where: { tenantId },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  const cat = await prisma.serviceCategory.create({
    data: { tenantId, name: data.name, sortOrder: data.sortOrder ?? (max?.sortOrder ?? 0) + 1 },
  });
  revalidatePath("/dashboard/services");
  return cat;
}

export async function updateCategory(id: string, data: { name?: string; sortOrder?: number }) {
  const cat = await prisma.serviceCategory.update({ where: { id }, data });
  revalidatePath("/dashboard/services");
  return cat;
}

export async function deleteCategory(id: string) {
  await prisma.serviceCategory.delete({ where: { id } });
  revalidatePath("/dashboard/services");
}

export async function createService(tenantId: string, data: {
  name: string;
  categoryId?: string;
  description?: string;
  durationMinutes: number;
  price: number;
  prepaymentType?: "NONE" | "FIXED" | "PERCENT";
  prepaymentValue?: number;
  bufferTimeBefore?: number;
  bufferTimeAfter?: number;
  staffIds?: string[];
}) {
  const svc = await prisma.service.create({
    data: {
      tenantId,
      categoryId: data.categoryId,
      name: data.name,
      description: data.description,
      durationMinutes: data.durationMinutes,
      price: data.price,
      prepaymentType: data.prepaymentType ?? "NONE",
      prepaymentValue: data.prepaymentValue ?? null,
      bufferTimeBefore: data.bufferTimeBefore ?? 0,
      bufferTimeAfter: data.bufferTimeAfter ?? 0,
    },
  });
  if (data.staffIds?.length) {
    await prisma.serviceStaff.createMany({
      data: data.staffIds.map((staffId) => ({ serviceId: svc.id, staffId })),
    });
  }
  revalidatePath("/dashboard/services");
  return svc;
}

export async function updateService(id: string, data: {
  name?: string;
  categoryId?: string;
  description?: string;
  durationMinutes?: number;
  price?: number;
  prepaymentType?: "NONE" | "FIXED" | "PERCENT";
  prepaymentValue?: number;
  isActive?: boolean;
  staffIds?: string[];
}) {
  const svc = await prisma.service.update({ where: { id }, data });
  if (data.staffIds !== undefined) {
    await prisma.serviceStaff.deleteMany({ where: { serviceId: id } });
    if (data.staffIds.length) {
      await prisma.serviceStaff.createMany({
        data: data.staffIds.map((staffId) => ({ serviceId: id, staffId })),
      });
    }
  }
  revalidatePath("/dashboard/services");
  return svc;
}

export async function toggleServiceActive(id: string, isActive: boolean) {
  const svc = await prisma.service.update({ where: { id }, data: { isActive } });
  revalidatePath("/dashboard/services");
  return svc;
}

export async function getServicesWithStaff(tenantId: string) {
  return prisma.service.findMany({
    where: { tenantId },
    include: {
      category: true,
      staff: { include: { staff: { include: { membership: { include: { user: true } } } } } },
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
  });
}

export async function createServiceStaffLink(serviceId: string, staffId: string, data?: { overridePrice?: number; overrideDuration?: number }) {
  return prisma.serviceStaff.create({
    data: { serviceId, staffId, ...data },
  });
}
