import { db } from "@/server/db";
import { NextResponse } from "next/server";
import { z } from "zod";
import Decimal from "decimal.js";
const schema = z.object({
  symbol: z.enum(["SHIB", "PEPE", "BONK", "XRP", "BTC"]),
  side: z.enum(["buy", "sell"]),
  phpAmount: z.string(),
  tokenAmount: z.string(),
  fee: z.string().default("0"),
  observedAt: z.string().datetime(),
  expiresAt: z.string().datetime().nullable().optional(),
});
export async function GET() {
  return NextResponse.json(
    await db.mayaQuote.findMany({ orderBy: { observedAt: "desc" }, take: 100 }),
  );
}
export async function POST(request: Request) {
  try {
    const v = schema.parse(await request.json());
    for (const n of [v.phpAmount, v.tokenAmount])
      if (!new Decimal(n).isFinite() || new Decimal(n).lte(0))
        throw Error("Amounts must be positive");
    if (new Decimal(v.fee).lt(0)) throw Error("Fee cannot be negative");
    if (Date.parse(v.observedAt) > Date.now()) throw Error("Future timestamp");
    if (v.expiresAt && Date.parse(v.expiresAt) <= Date.parse(v.observedAt))
      throw Error("Expiry must follow observation");
    return NextResponse.json(
      await db.mayaQuote.create({
        data: { ...v, expiresAt: v.expiresAt ?? null },
      }),
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid input" },
      { status: 400 },
    );
  }
}
