import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findAvailableSlots } from "@/lib/services/booking";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const staffId = searchParams.get("staffId");
  const dateStr = searchParams.get("date");
  const serviceId = searchParams.get("serviceId");

  if (!staffId || !dateStr || !serviceId) {
    return NextResponse.json({ error: "Missing params" }, { status: 400 });
  }

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service) return NextResponse.json({ error: "Service not found" }, { status: 404 });

  const date = new Date(dateStr);
  const slots = await findAvailableSlots({
    staffId,
    date,
    durationMinutes: service.durationMinutes,
    bufferBefore: service.bufferTimeBefore,
    bufferAfter: service.bufferTimeAfter,
  });

  return NextResponse.json({ slots });
}
