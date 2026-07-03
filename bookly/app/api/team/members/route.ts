import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getActiveTenant } from "@/lib/auth-helpers";
import { getTenantMembers } from "@/lib/actions/auth";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tenant = await getActiveTenant();
  if (!tenant) {
    return NextResponse.json({ error: "No tenant" }, { status: 404 });
  }

  const members = await getTenantMembers(tenant.id);
  return NextResponse.json({ members });
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { membershipId } = await request.json();
  const { removeMember } = await import("@/lib/actions/auth");
  const result = await removeMember(membershipId);
  return NextResponse.json(result);
}
