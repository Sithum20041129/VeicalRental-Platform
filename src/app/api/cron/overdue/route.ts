import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { runOverdueCheckJob } from "@/server/jobs/overdue-check";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runOverdueCheckJob();
  return NextResponse.json({ ok: true, ...result });
}
