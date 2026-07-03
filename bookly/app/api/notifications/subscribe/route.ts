import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { endpoint, p256dh, auth: authKey } = await request.json();

  if (!endpoint || !p256dh || !authKey) {
    return NextResponse.json({ error: "Missing push subscription params" }, { status: 400 });
  }

  const existing = await prisma.pushSubscription.findUnique({ where: { endpoint } });
  if (existing) {
    return NextResponse.json({ success: true, subscription: existing });
  }

  const subscription = await prisma.pushSubscription.create({
    data: {
      userId: session.user.id,
      endpoint,
      p256dh,
      auth: authKey,
    },
  });

  return NextResponse.json({ success: true, subscription });
}

export async function DELETE(request: Request) {
  const { endpoint } = await request.json();
  if (endpoint) {
    await prisma.pushSubscription.deleteMany({ where: { endpoint } });
  }
  return NextResponse.json({ success: true });
}
