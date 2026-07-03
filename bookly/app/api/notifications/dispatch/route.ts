import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dispatchNotification } from "@/lib/services/notify-dispatcher";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  await dispatchNotification(body);
  return NextResponse.json({ success: true });
}
