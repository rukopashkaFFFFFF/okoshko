/**
 * MODULE: YooKassa webhook handler
 * ЭТАП: 7
 * ЗАВИСИТ ОТ: yookassa.ts, payment service
 */

import { NextResponse } from "next/server";
import { handleSuccessfulPayment, handleFailedPayment } from "@/lib/payments/service";

export async function POST(request: Request) {
  const body = await request.text();

  let parsed: { event: string; object: { id: string; status: string } };
  try {
    parsed = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // IP validation — YooKassa sends from known IPs
  const ip = request.headers.get("x-forwarded-for") ?? request.headers.get("cf-connecting-ip") ?? "";
  const allowedIPs = [
    "185.71.76.0/27", "185.71.77.0/27", "77.75.153.0/25",
    "77.75.156.11", "77.75.156.35",
    "77.75.154.128/25", "2a02:5180::/32",
  ];
  // In dev mode, skip IP validation
  if (process.env.NODE_ENV === "production") {
    const isAllowed = allowedIPs.some((range) => ip.startsWith(range.split("/")[0]));
    if (!isAllowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const { event, object } = parsed;

  try {
    if (event === "payment.succeeded") {
      await handleSuccessfulPayment(object.id);
    } else if (event === "payment.canceled") {
      await handleFailedPayment(object.id);
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Webhook error:", e);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
