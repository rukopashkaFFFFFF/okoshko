import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getActiveTenant } from "@/lib/auth-helpers";
import { getBookingsForDateRange } from "@/lib/services/booking";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenant = await getActiveTenant();
  if (!tenant) return NextResponse.json({ error: "No tenant" }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const dateFrom = new Date(searchParams.get("dateFrom") ?? "");
  const dateTo = new Date(searchParams.get("dateTo") ?? "");

  const bookings = await getBookingsForDateRange(tenant.id, null, dateFrom, dateTo);
  return NextResponse.json({ bookings });
}
