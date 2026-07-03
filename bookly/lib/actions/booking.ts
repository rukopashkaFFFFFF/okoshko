"use server";

import "server-only";
import { prisma } from "@/lib/prisma";

export async function findOrCreateClient(tenantId: string, data: {
  name: string;
  phone: string;
  email?: string;
  source?: string;
}) {
  const existing = await prisma.client.findUnique({
    where: { tenantId_phone: { tenantId, phone: data.phone } },
  });

  if (existing) {
    return existing;
  }

  return prisma.client.create({
    data: {
      tenantId,
      name: data.name,
      phone: data.phone,
      email: data.email,
      source: data.source,
    },
  });
}

export async function getTenantBySlug(slug: string) {
  return prisma.tenant.findUnique({
    where: { slug },
    include: {
      serviceCategories: {
        include: {
          services: {
            where: { isActive: true },
            include: {
              staff: {
                include: {
                  staff: {
                    include: {
                      membership: {
                        include: { user: { select: { name: true, avatarUrl: true } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
      reviews: {
        include: { staff: { include: { membership: { include: { user: { select: { name: true } } } } } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });
}

export async function getTenantStaffForBooking(slug: string) {
  const tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) return [];

  const memberships = await prisma.membership.findMany({
    where: { tenantId: tenant.id, isActive: true },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      staff: true,
    },
  });

  return memberships.filter((m) => m.staff && m.staff.isBookable).map((m) => ({
    id: m.staff!.id,
    name: m.user.name,
    avatarUrl: m.user.avatarUrl,
    specialization: m.staff!.specialization,
    colorTag: m.staff!.colorTag,
    membershipId: m.id,
  }));
}
