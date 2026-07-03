import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createBooking } from "@/lib/services/booking";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tenantId, serviceId, staffId, startAt, endAt, clientName, clientPhone, clientEmail, consentPD, consentMarketing } = body;

    if (!clientName || !clientPhone) {
      return NextResponse.json({ error: "Имя и телефон обязательны" }, { status: 400 });
    }

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service) {
      return NextResponse.json({ error: "Услуга не найдена" }, { status: 404 });
    }

    let client = await prisma.client.findUnique({
      where: { tenantId_phone: { tenantId, phone: clientPhone } },
    });

    if (client) {
      client = await prisma.client.update({
        where: { id: client.id },
        data: {
          name: clientName,
          email: clientEmail || undefined,
          consentPersonalData: consentPD,
          consentPersonalDataAt: consentPD ? new Date() : undefined,
          consentMarketing: consentMarketing,
          consentMarketingAt: consentMarketing ? new Date() : undefined,
        },
      });
    } else {
      client = await prisma.client.create({
        data: {
          tenantId,
          name: clientName,
          phone: clientPhone,
          email: clientEmail || undefined,
          source: "ONLINE_LINK",
          consentPersonalData: consentPD,
          consentPersonalDataAt: consentPD ? new Date() : null,
          consentMarketing: consentMarketing,
          consentMarketingAt: consentMarketing ? new Date() : null,
        },
      });
    }

    if (consentPD) {
      await prisma.consentLog.create({
        data: {
          tenantId,
          clientId: client.id,
          type: "PERSONAL_DATA",
          granted: true,
        },
      });
    }
    if (consentMarketing) {
      await prisma.consentLog.create({
        data: {
          tenantId,
          clientId: client.id,
          type: "MARKETING",
          granted: true,
        },
      });
    }

    const booking = await createBooking({
      tenantId,
      clientId: client.id,
      staffId,
      serviceId,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      totalPrice: Number(service.price),
      source: "ONLINE_LINK",
    });

    return NextResponse.json({ success: true, bookingId: booking.id });
  } catch (e: unknown) {
    if (e instanceof Error && e.message === "BOOKING_OVERLAP") {
      return NextResponse.json({ error: "Это время уже занято" }, { status: 409 });
    }
    return NextResponse.json({ error: "Ошибка при создании записи" }, { status: 500 });
  }
}
