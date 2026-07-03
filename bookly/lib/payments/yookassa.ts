import "server-only";
import { createHmac } from "crypto";

const YOOKASSA_API = "https://api.yookassa.ru/v3";
const SHOP_ID = process.env.YOOKASSA_SHOP_ID ?? "";
const SECRET_KEY = process.env.YOOKASSA_SECRET_KEY ?? "";

function getAuthHeader(): string {
  return "Basic " + Buffer.from(`${SHOP_ID}:${SECRET_KEY}`).toString("base64");
}

export interface YooKassaPayment {
  id: string;
  status: "pending" | "waiting_for_capture" | "succeeded" | "canceled";
  amount: { value: string; currency: string };
  confirmation?: { type: string; confirmation_url: string };
  description?: string;
  metadata?: Record<string, string>;
  created_at: string;
}

export async function createPayment(params: {
  amount: number;
  currency?: string;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
  idempotenceKey: string;
}): Promise<YooKassaPayment> {
  const body = {
    amount: {
      value: (params.amount / 100).toFixed(2),
      currency: params.currency ?? "RUB",
    },
    confirmation: {
      type: "redirect",
      return_url: params.returnUrl,
    },
    capture: true,
    description: params.description,
    metadata: params.metadata,
  };

  const res = await fetch(`${YOOKASSA_API}/payments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: getAuthHeader(),
      "Idempotence-Key": params.idempotenceKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`YooKassa API error ${res.status}: ${err}`);
  }

  return res.json();
}

export async function getPayment(paymentId: string): Promise<YooKassaPayment> {
  const res = await fetch(`${YOOKASSA_API}/payments/${paymentId}`, {
    headers: { Authorization: getAuthHeader() },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`YooKassa API error ${res.status}: ${err}`);
  }

  return res.json();
}

/**
 * Verify webhook notification signature from YooKassa.
 * YooKassa sends signature in the body as `object.id` etc.
 * The signature is calculated as HMAC-SHA256 of the notification JSON body
 * with the secret key as the HMAC key.
 */
export function verifyWebhookSignature(body: string, signature: string): boolean {
  const expected = createHmac("sha256", SECRET_KEY).update(body).digest("hex");
  return expected === signature;
}

export function formatYooKassaAmount(cents: number): string {
  return (cents / 100).toFixed(2);
}
