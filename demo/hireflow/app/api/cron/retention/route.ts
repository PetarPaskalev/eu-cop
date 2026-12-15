import { NextResponse } from "next/server";
import { purgeExpired } from "@/lib/retention/purge";

// Scheduled in vercel.json (02:30 UTC daily).
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await purgeExpired();
  console.info("[retention] purged", result);
  return NextResponse.json(result);
}
