import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { updateBookingStatus } from "@/lib/services/booking";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { bookingId, status } = await request.json();
  const result = await updateBookingStatus(bookingId, status);
  return NextResponse.json({ success: true, booking: result });
}
