import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { initiatePrepayment, initiateTipPayment } from "@/lib/payments/service";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { type, bookingId, amount } = body;

  if (type === "prepayment") {
    const result = await initiatePrepayment(bookingId, `${process.env.NEXT_PUBLIC_APP_URL}/booking/success`);
    return NextResponse.json(result);
  }

  if (type === "tip") {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

    const result = await initiateTipPayment({
      bookingId,
      amount,
      tenantId: booking.tenantId,
      returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/booking/success`,
    });
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: "Invalid payment type" }, { status: 400 });
}
