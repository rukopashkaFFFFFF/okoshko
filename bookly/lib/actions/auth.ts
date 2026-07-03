"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function registerTenant(formData: {
  companyName: string;
  companySlug: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  password: string;
}) {
  const { companyName, companySlug, adminName, adminEmail, adminPhone, password } = formData;

  const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (existingUser) {
    return { error: "Пользователь с таким email уже существует" };
  }

  const existingTenant = await prisma.tenant.findUnique({ where: { slug: companySlug } });
  if (existingTenant) {
    return { error: "Компания с таким адресом уже зарегистрирована" };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: adminEmail,
        name: adminName,
        phone: adminPhone,
        passwordHash,
      },
    });

    const tenant = await tx.tenant.create({
      data: {
        name: companyName,
        slug: companySlug,
      },
    });

    await tx.membership.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        role: "OWNER",
        permissions: { all: true },
      },
    });

    return { userId: user.id, tenantId: tenant.id };
  });

  return { success: true, ...result };
}

export async function inviteMember(tenantId: string, data: {
  email: string;
  name: string;
  role: "ADMIN" | "MANAGER" | "STAFF";
  permissions: Record<string, boolean>;
}) {
  const memberCount = await prisma.membership.count({ where: { tenantId, isActive: true } });
  if (memberCount >= 50) {
    return { error: "Достигнут лимит сотрудников (50). Обновите тариф для расширения." };
  }

  const existingUser = await prisma.user.findUnique({ where: { email: data.email } });

  if (existingUser) {
    const existingMember = await prisma.membership.findUnique({
      where: { tenantId_userId: { tenantId, userId: existingUser.id } },
    });
    if (existingMember) {
      if (existingMember.isActive) {
        return { error: "Этот пользователь уже является сотрудником" };
      }
      await prisma.membership.update({
        where: { id: existingMember.id },
        data: { isActive: true, role: data.role, permissions: data.permissions },
      });
      if (data.role === "STAFF") {
        await ensureStaffProfile(existingMember.id);
      }
      return { success: true };
    }

    const membership = await prisma.membership.create({
      data: {
        tenantId,
        userId: existingUser.id,
        role: data.role,
        permissions: data.permissions,
      },
    });
    if (data.role === "STAFF") {
      await ensureStaffProfile(membership.id);
    }
    return { success: true };
  }

  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
    },
  });

  const membership = await prisma.membership.create({
    data: {
      tenantId,
      userId: user.id,
      role: data.role,
      permissions: data.permissions,
    },
  });

  if (data.role === "STAFF") {
    await ensureStaffProfile(membership.id);
  }

  return { success: true, invitedUserId: user.id };
}

async function ensureStaffProfile(membershipId: string) {
  const existing = await prisma.staff.findUnique({ where: { membershipId } });
  if (!existing) {
    await prisma.staff.create({
      data: { membershipId },
    });
  }
}

export async function getTenantMembers(tenantId: string) {
  return prisma.membership.findMany({
    where: { tenantId, isActive: true },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } },
      staff: { select: { id: true, specialization: true, isBookable: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function updateMemberRole(membershipId: string, role: "ADMIN" | "MANAGER" | "STAFF") {
  await prisma.membership.update({
    where: { id: membershipId },
    data: { role },
  });
  if (role === "STAFF") {
    await ensureStaffProfile(membershipId);
  }
  return { success: true };
}

export async function updateMemberPermissions(membershipId: string, permissions: Record<string, boolean>) {
  await prisma.membership.update({
    where: { id: membershipId },
    data: { permissions },
  });
  return { success: true };
}

export async function removeMember(membershipId: string) {
  await prisma.membership.update({
    where: { id: membershipId },
    data: { isActive: false },
  });
  return { success: true };
}

export async function getUserTenants(userId: string) {
  return prisma.membership.findMany({
    where: { userId, isActive: true },
    include: {
      tenant: { select: { id: true, name: true, slug: true, logoUrl: true } },
    },
  });
}

export async function completeOnboarding(tenantId: string, data: {
  address?: string;
  phone?: string;
  description?: string;
  timezone?: string;
}) {
  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      address: data.address,
      phone: data.phone,
      description: data.description,
      timezone: data.timezone,
    },
  });
  return { success: true };
}
