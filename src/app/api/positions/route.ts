import { db } from "@/server/db";
import { opening } from "@/server/accounting";
import { NextResponse } from "next/server";
import { z } from "zod";
const symbols = ["SHIB", "PEPE", "BONK", "XRP", "BTC"] as const;
const schema = z.object({
  symbol: z.enum(symbols),
  quantity: z.string(),
  remainingCost: z.string().nullable(),
  balanceSnapshot: z.string().nullable().optional(),
  balanceAt: z.string().datetime().nullable().optional(),
  openedAt: z.string().datetime().nullable().optional(),
  notes: z.string().max(2000).optional(),
});
export async function GET() {
  return NextResponse.json(
    await db.position.findMany({ orderBy: { symbol: "asc" } }),
  );
}
export async function POST(request: Request) {
  try {
    const v = schema.parse(await request.json());
    const o = opening(v.quantity, v.remainingCost);
    if (
      v.balanceSnapshot !== null &&
      v.balanceSnapshot !== undefined &&
      Number(v.balanceSnapshot) < 0
    )
      throw Error("Balance cannot be negative");
    const row = await db.position.upsert({
      where: { symbol: v.symbol },
      create: {
        symbol: v.symbol,
        quantity: o.quantity,
        remainingCost: o.remainingCost,
        balanceSnapshot: v.balanceSnapshot,
        balanceAt: v.balanceAt,
        openedAt: v.openedAt,
        notes: v.notes,
      },
      update: {
        quantity: o.quantity,
        remainingCost: o.remainingCost,
        balanceSnapshot: v.balanceSnapshot,
        balanceAt: v.balanceAt,
        openedAt: v.openedAt,
        notes: v.notes,
      },
    });
    return NextResponse.json(row);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Invalid input" },
      { status: 400 },
    );
  }
}
