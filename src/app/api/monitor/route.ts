import { db } from "@/server/db";
import { records, coins, save } from "@/server/feed";
import D from "decimal.js";
import { defaults, limits } from "@/server/sizing";
export async function GET() {
  const [history, trades, rules, alerts, settings] = await Promise.all(
    ["value", "trade", "rule", "alert", "settings"].map(records),
  );
  return Response.json({
    ownerName: process.env.OWNER_NAME?.trim() || "",
    sizing: (await records("sizing"))[0] ?? defaults,
    history: history.reverse(),
    trades,
    rules,
    alerts,
    budget: settings[0]?.budget,
  });
}
export async function POST(req: Request) {
  if (
    new URL(req.url).host !== req.headers.get("host") ||
    new URL(req.headers.get("origin") || req.url).host !==
      req.headers.get("host") ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  try {
    const { action, symbol, amount, quantity, direction, id, sizing } =
      await req.json();
    const positive = (n: string) => {
      if (!/^\d{1,20}(\.\d{1,18})?$/.test(n) || !new D(n).gt(0)) throw Error();
      return new D(n);
    };
    if (action === "Sizing")
      await save(crypto.randomUUID(), "sizing", "ALL", limits.parse(sizing));
    else if (action === "read")
      await db.$executeRaw`UPDATE Monitor SET payload=JSON_SET(payload,'$.read',1) WHERE kind='alert'`;
    else if (action === "toggle")
      await db.$executeRaw`UPDATE Monitor SET payload=JSON_SET(payload,'$.enabled',IF(JSON_EXTRACT(payload,'$.enabled')=1,0,1)) WHERE kind='rule' AND id=${id}`;
    else if (action === "delete")
      await db.$executeRaw`DELETE FROM Monitor WHERE kind='rule' AND id=${id}`;
    else if (action === "Budget")
      await save(crypto.randomUUID(), "settings", "ALL", {
        budget: amount === "0" ? "0" : positive(amount).toString(),
      });
    else if (!coins.includes(symbol)) throw Error();
    else if (
      action === "Alert" &&
      ["Above", "Below", "Trend"].includes(direction)
    )
      await save(crypto.randomUUID(), "rule", symbol, {
        direction,
        target: direction === "Trend" ? null : positive(amount).toString(),
        enabled: 1,
      });
    else if (["Purchase", "Sale"].includes(action)) {
      const units = positive(quantity),
        cash = positive(amount),
        buy = action === "Purchase";
      await db.$transaction(
        async (tx) => {
          const p = await tx.position.findUnique({ where: { symbol } });
          const old = new D(p?.quantity.toString() || 0),
            cost =
              p && p.remainingCost === null
                ? null
                : new D(p?.remainingCost?.toString() || 0);
          const next = buy ? old.plus(units) : old.minus(units);
          if (next.lt(0)) throw Error();
          if (buy) {
            const [setting] = await tx.$queryRaw<
              { payload: string }[]
            >`SELECT payload FROM Monitor WHERE kind='settings' ORDER BY created DESC LIMIT 1 FOR UPDATE`;
            if (setting) {
              const budget = D.max(
                0,
                new D(JSON.parse(setting.payload).budget).minus(cash),
              ).toFixed();
              await tx.$executeRaw`INSERT INTO Monitor(id,kind,symbol,payload) VALUES(${crypto.randomUUID()},'settings','ALL',${JSON.stringify({ budget })})`;
            }
          }
          const removed = !buy && cost ? cost.mul(units).div(old) : null;
          const data = {
            quantity: next.toString(),
            remainingCost: next.isZero()
              ? "0"
              : cost
                ? (buy ? cost.add(cash) : cost.minus(removed!)).toFixed(18)
                : null,
          };
          await tx.position.upsert({
            where: { symbol },
            create: { symbol, ...data },
            update: data,
          });
          const payload = JSON.stringify({
            action,
            quantity,
            amount,
            realized: removed ? cash.minus(removed).toString() : null,
          });
          await tx.$executeRaw`INSERT INTO Monitor(id,kind,symbol,payload) VALUES(${crypto.randomUUID()},'trade',${symbol},${payload})`;
        },
        { isolationLevel: "Serializable" },
      );
    } else throw Error();
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Check amounts and available units." },
      { status: 400 },
    );
  }
}
