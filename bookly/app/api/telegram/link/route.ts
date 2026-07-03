import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateLinkToken } from "@/lib/telegram/bot";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const token = await generateLinkToken(session.user.id);
  const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "bookly_bot";
  const deepLink = `https://t.me/${botUsername}?start=link_${token}`;

  return NextResponse.json({ deepLink, token });
}
