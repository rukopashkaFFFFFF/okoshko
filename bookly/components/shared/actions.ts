"use server";

import { cookies } from "next/headers";

export async function setActiveTenant(slug: string) {
  const cookieStore = await cookies();
  cookieStore.set("active-tenant", slug, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}
