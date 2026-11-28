import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { envOrUndefined } from "@/lib/env";
import {
  DbPriceRefreshStore,
  dbPriceRefreshFetcher,
} from "@/lib/price-refresh-store";
import { runPriceRefreshBatch } from "@/lib/price-refresh";
import {
  finishedPriceRefreshToday,
  isFortnightlyPriceRefreshDay,
} from "@/lib/price-refresh-schedule";

export const runtime = "nodejs";
export const maxDuration = 300;

const BATCH_SIZE = 6;

function secretsMatch(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export async function GET(req: Request) {
  const cronSecret = envOrUndefined("CRON_SECRET");
  if (!cronSecret) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !secretsMatch(authHeader, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  // The Vercel cron runs on Sundays; alternate Sundays exit without touching Turso.
  if (!isFortnightlyPriceRefreshDay(now)) {
    return NextResponse.json({ ok: true, skipped: true, reason: "off_week" });
  }

  const store = new DbPriceRefreshStore();
  const { cursor, lastSuccessAt } = await store.getScheduleState();
  if (finishedPriceRefreshToday(cursor, lastSuccessAt, now)) {
    return NextResponse.json({ ok: true, skipped: true, reason: "cycle_complete" });
  }

  const result = await runPriceRefreshBatch({
    store,
    fetcher: dbPriceRefreshFetcher,
    lockToken: `cron:${randomUUID()}`,
    limit: BATCH_SIZE,
    maxAttempts: 1,
    requestDelayMs: 300,
  });

  return NextResponse.json(
    { ok: result.status === "success", ...result },
    {
      status: result.status === "success" ? 200 : 503,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
