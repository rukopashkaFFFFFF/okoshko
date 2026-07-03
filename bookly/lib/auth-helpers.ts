/**
 * MODULE: Auth helpers — get user context with tenant
 * ЭТАП: 2
 * ЗАВИСИТ ОТ: auth.ts, prisma.ts
 */

import "server-only";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";

export type TenantContext = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  address: string | null;
  phone: string | null;
  description: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  tariffPlan: string;
  isPublished: boolean;
  membershipId: string;
  role: string;
  allTenants: Array<{
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    role: string;
  }>;
};

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

export async function getActiveTenant() {
  const user = await getCurrentUser();
  if (!user) return null;

  const cookieStore = await cookies();
  const activeSlug = cookieStore.get("active-tenant")?.value;

  const memberships = await prisma.membership.findMany({
    where: { userId: user.id, isActive: true },
    include: {
      tenant: true,
    },
  });

  if (memberships.length === 0) return null;

  if (memberships.length === 1) {
    return { ...memberships[0].tenant, membershipId: memberships[0].id, role: memberships[0].role };
  }

  const selected = activeSlug
    ? memberships.find((m) => m.tenant.slug === activeSlug)
    : null;

  return {
    ...(selected ?? memberships[0]).tenant,
    membershipId: (selected ?? memberships[0]).id,
    role: (selected ?? memberships[0]).role,
    allTenants: memberships.map((m) => ({
      id: m.tenant.id,
      name: m.tenant.name,
      slug: m.tenant.slug,
      logoUrl: m.tenant.logoUrl,
      role: m.role,
    })),
  };
}
