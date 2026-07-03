import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { toggleServiceActive } from "@/lib/actions/services";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { serviceId, isActive } = await request.json();
  const result = await toggleServiceActive(serviceId, isActive);
  return NextResponse.json({ success: true, service: result });
}
