import D from "decimal.js";
import { z } from "zod";

export const defaults = {
  reserve: 50,
  order: 5,
  risk: 0.5,
  sell: 10,
  decline: 10,
  friction: 3,
};
const percent = z.coerce.number().finite().min(0).max(100);
export const limits = z.object({
  overrides: z
    .record(
      z.enum(["SHIB", "BONK", "PEPE", "XRP", "BTC"]),
      z.object({
        order: percent.optional(),
        sell: percent.optional(),
      }),
    )
    .optional(),
  reserve: percent,
  order: percent,
  risk: percent,
  sell: percent,
  decline: percent.min(0.01),
  friction: percent,
});
type Position = {
  symbol: string;
  quantity: D.Value;
  remainingCost: D.Value | null;
  updatedAt: Date;
};
type Quote = {
  symbol: string;
  side: string;
  observedAt: Date;
  expiresAt: Date | null;
  phpAmount: D.Value;
  tokenAmount: D.Value;
  fee: D.Value;
};
type Candidate = {
  symbol: string;
  usd?: string;
  php?: string | null;
  analysis?: { high: number } | null;
  signal?: { id: string; message: string; expires: number } | null;
};
export type Plan = {
  text: string;
  until?: number;
  side?: string;
  units?: string;
  amount?: string;
  outcome?: string;
  loss?: boolean;
};
const pesos = (x: D) => "₱" + x.toFixed(2);
export function sizeReviews(
  rows: Candidate[],
  positions: Position[],
  quotes: Quote[],
  budget: string | undefined,
  config: z.infer<typeof limits> = defaults,
  now = Date.now(),
  filled: string[] = [],
) {
  const plans: Record<string, Plan> = {};
  const held = positions.filter((p) => new D(p.quantity).gt(0));
  const expiry = (q: Quote) =>
    Math.min(+q.observedAt + 60000, q.expiresAt?.getTime() ?? Infinity);
  const fresh = quotes.filter(
    (q) =>
      +q.observedAt <= now &&
      expiry(q) > now &&
      +q.observedAt >=
        +(held.find((p) => p.symbol === q.symbol)?.updatedAt ?? 0),
  );
  const marks = held.map((p) =>
    fresh.find(
      (q) =>
        q.symbol === p.symbol &&
        q.side === "sell" &&
        new D(p.quantity).eq(q.tokenAmount),
    ),
  );
  const missing = held.filter((_, i) => !marks[i]).map((p) => p.symbol);
  const cash = new D(budget ?? 0);
  const fraction = (pct: number) => new D(pct).div(100);
  let committed = false;
  for (const { symbol, signal, analysis, usd, php } of rows) {
    if (!signal || signal.expires <= now || !analysis || !usd) continue;
    const p = held.find((x) => x.symbol === symbol);
    const custom =
      config.overrides?.[symbol as keyof NonNullable<typeof config.overrides>];
    const sell = custom?.sell ?? config.sell;
    const order = custom?.order ?? config.order;
    const plan: Plan = (plans[signal.id] = { text: "Wait" });
    if (filled.includes(symbol)) {
      plan.text = "Trade recorded during this setup. Wait for a new signal.";
      continue;
    }
    if (signal.message === "Sell review") {
      if (!p || !sell) {
        plan.text = "No units available for review.";
        continue;
      }
      const heldUnits = new D(p.quantity);
      const units = heldUnits
        .times(fraction(sell))
        .toDecimalPlaces(18, D.ROUND_DOWN);
      if (!units.gt(0)) continue;
      plan.side = "sell";
      plan.units = units.toFixed();
      const q = fresh.find(
        (q) =>
          q.symbol === symbol && q.side === "sell" && units.eq(q.tokenAmount),
      );
      if (q) plan.until = expiry(q);
      const proceeds = q ? new D(q.phpAmount) : php ? units.mul(php) : null;
      const cost =
        p.remainingCost == null
          ? null
          : new D(p.remainingCost).mul(units).div(heldUnits);
      if (proceeds && cost) {
        const gain = proceeds.minus(cost);
        const percent = cost.gt(0)
          ? " (" + gain.div(cost).mul(100).toFixed(2) + "%)"
          : "";
        plan.loss = gain.lt(0);
        plan.outcome = gain.isZero()
          ? "Estimated break-even"
          : "Estimated " +
            (plan.loss ? "loss " : "profit ") +
            pesos(gain.abs()) +
            percent;
      } else {
        plan.outcome = cost
          ? "Profit unavailable · PHP price missing"
          : "Profit unavailable · cost unknown";
      }
      plan.text = [
        "If you sell " + sell + "% (" + units.toFixed() + " " + symbol + ")",
        q
          ? "Maya net preview " +
            pesos(proceeds!) +
            " (fee included " +
            pesos(new D(q.fee)) +
            ")"
          : proceeds
            ? "Public market value " +
              pesos(proceeds) +
              " before Maya fees and spread"
            : "PHP estimate unavailable",
        cost ? "Cost of this portion " + pesos(cost) : "Cost unknown",
        "Remaining " + heldUnits.minus(units).toFixed() + " " + symbol,
        ...(!q ? ["Check a matching Maya sell preview for net proceeds."] : []),
      ].join(" · ");
      continue;
    }
    if (!cash.gt(0)) {
      plan.text = "Wait · Set an available budget in Settings.";
      continue;
    }
    if (rows.some((r) => r.signal?.message === "Sell review")) {
      plan.text = "Wait · Active downside review in portfolio.";
      continue;
    }
    if (missing.length) {
      plan.text =
        "Wait · Refresh full Maya sell previews for " +
        missing.join(", ") +
        " in My Assets.";
      continue;
    }
    if (committed) {
      plan.text = "Wait · Another buy review already has a matching preview.";
      continue;
    }
    const value = marks.reduce((v, q) => v.plus(q!.phpAmount), new D(0)),
      equity = value.plus(cash);
    const existing = new D(
      marks.find((q) => q?.symbol === symbol)?.phpAmount ?? 0,
    );
    const downside = D.max(
      fraction(config.decline),
      new D(usd).minus(analysis.high).div(usd),
    );
    const stress = downside.add(fraction(config.friction));
    const constraints = [
      ["cash reserve", cash.mul(new D(1).minus(fraction(config.reserve)))],
      ["order cap", cash.mul(fraction(order))],
      ["new risk", cash.mul(fraction(config.risk)).div(stress)],
      ["single asset limit", equity.mul(0.5).minus(existing)],
      ["portfolio limit", equity.mul(0.8).minus(value)],
      [
        "portfolio risk",
        equity
          .mul(0.12)
          .minus(value.mul(fraction(config.decline + config.friction)))
          .div(stress),
      ],
    ] as const;
    const [reason, room] = [...constraints].sort((a, b) => a[1].cmp(b[1]))[0];
    const cap = room.toDecimalPlaces(2, D.ROUND_DOWN);
    if (!cap.gt(0)) {
      plan.text = "Wait · No capacity under " + reason;
      continue;
    }
    plan.side = "buy";
    plan.until = Math.min(signal.expires, ...marks.map((q) => expiry(q!)));
    const q = fresh.find(
      (q) => q.symbol === symbol && q.side === "buy" && cap.eq(q.phpAmount),
    );
    if (!q) {
      plan.text =
        "Request a matching Maya buy preview · limited by " + reason + ".";
      plan.amount = cap.toFixed(2);
      continue;
    }
    committed = true;
    plan.until = Math.min(plan.until, expiry(q));
    const tokens = new D(q.tokenAmount);
    const avg =
      p && p.remainingCost == null
        ? null
        : cap.add(p?.remainingCost ?? 0).div(tokens.plus(p?.quantity ?? 0));
    plan.text =
      "Buy review · " +
      pesos(cap) +
      " for " +
      tokens.toFixed() +
      " " +
      symbol +
      " · remaining budget " +
      pesos(cash.minus(cap)) +
      " · modeled loss " +
      pesos(cap.mul(stress)) +
      " · limited by " +
      reason +
      (avg ? " · new average ₱" + avg.toSignificantDigits(9).toFixed() : "");
  }
  return plans;
}
