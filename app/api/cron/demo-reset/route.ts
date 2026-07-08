import { NextResponse } from "next/server";
import { resetDemoSandbox } from "@/lib/demo";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  const url = new URL(request.url);
  return auth === `Bearer ${secret}` || url.searchParams.get("secret") === secret;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const result = await resetDemoSandbox();
  return NextResponse.json(result, { status: result.ok ? 200 : 200 });
}

export async function POST(request: Request) {
  return GET(request);
}
