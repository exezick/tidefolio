import { db } from "./db";
import { sizeReviews, limits, defaults } from "./sizing";
import D from "decimal.js";
import { RSI, MACD } from "technicalindicators";
export const coins = ["SHIB", "BONK", "PEPE", "XRP", "BTC"];
const pair = (s: string) => (s === "BTC" ? "XBTUSD" : s + "USD");
const cache = new Map<string, { until: number; p: Promise<any> }>();
function read(url: string, seconds: number) {
  const old = cache.get(url);
  if (old && old.until > Date.now()) return old.p;
  const p = fetch(url, { cache: "no-store", signal: AbortSignal.timeout(7000) })
    .then(async (r) => {
      if (!r.ok) throw Error("Provider " + r.status);
      const j = await r.json();
      if (j.error?.length) throw Error(j.error.join());
      return j;
    })
    .catch((e) => {
      cache.delete(url);
      throw e;
    });
  cache.set(url, { until: Date.now() + seconds * 1000, p });
  return p;
}
const root = "https://api.kraken.com/0/public/";
export async function bars(s: string, i: number) {
  if (!coins.includes(s) || ![1, 5, 15, 60, 240, 1440, 10080].includes(i))
    throw Error("Invalid interval");
  const { result } = await read(
    root + "OHLC?pair=" + pair(s) + "&interval=" + i,
    i === 60 ? 45 : 30,
  );
  return result[Object.keys(result).find((k) => k !== "last")!].map(
    (a: string[]) => [0, 1, 2, 3, 4, 6].map((k) => +a[k]),
  ) as number[][];
}
export function analyze(
  h: number[][],
  daily: number[][],
  price: number,
  now = Date.now(),
) {
  const closed = (a: number[][], step: number) =>
    a.filter((b) => (b[0] + step) * 1000 <= now).slice(-201);
  const a = closed(h, 14400),
    d = closed(daily, 86400);
  if (
    [a, d].some((x, i) => {
      const step = i ? 86400 : 14400;
      return (
        x.length < 51 ||
        now >= (x.at(-1)![0] + 2 * step) * 1000 ||
        x.some((v, k) => k && v[0] - x[k - 1][0] !== step)
      );
    })
  )
    return null;
  const b = a.at(-1)!,
    prev = a.slice(-21, -1),
    values = a.map((x) => x[4]),
    high = Math.max(...prev.map((x) => x[2])),
    low = Math.min(...prev.map((x) => x[3])),
    vol = (b[5] * 20) / prev.reduce((n, x) => n + x[5], 0);
  const rsi = RSI.calculate({ values, period: 14 }).at(-1)!,
    m = MACD.calculate({
      values,
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
      SimpleMAOscillator: false,
      SimpleMASignal: false,
    }).at(-1)!;
  const up = d.at(-1)![4] > d.slice(-50).reduce((n, x) => n + x[4], 0) / 50;
  const signal =
    b[4] < low && price < low
      ? "Sell review"
      : up && vol >= 1.5 && b[4] > high && price > high
        ? "Buy review"
        : "Wait";
  return {
    signal,
    high,
    low,
    rsi,
    macd: m.MACD,
    vol,
    up,
    score:
      [
        up,
        rsi >= 50 && rsi <= 70,
        m.MACD! > m.signal!,
        vol >= 1.5 && b[4] > b[1],
        b[4] > high,
      ].filter(Boolean).length * 20,
    time: b[0],
    close: b[4],
  };
}
export async function records(kind: string) {
  const rows =
    kind === "value"
      ? await db.$queryRaw<
          any[]
        >`SELECT m.* FROM Monitor m JOIN (SELECT MAX(id) id FROM Monitor WHERE kind='value' GROUP BY FLOOR(UNIX_TIMESTAMP(created)/CASE WHEN created>NOW()-INTERVAL 1 DAY THEN 60 WHEN created>NOW()-INTERVAL 1 MONTH THEN 1800 ELSE 21600 END), DATE(created)) sampled ON sampled.id=m.id ORDER BY created DESC`
      : await db.$queryRaw<
          any[]
        >`SELECT * FROM Monitor WHERE kind=${kind} ORDER BY created DESC LIMIT 3000`;
  return rows.map((x) => ({
    ...JSON.parse(x.payload),
    id: x.id,
    symbol: x.symbol,
    created: x.created,
  }));
}
export async function save(id: string, kind: string, s: string, obj: any) {
  const payload = JSON.stringify(obj);
  return db.$executeRaw`INSERT IGNORE INTO Monitor(id,kind,symbol,payload) VALUES(${id},${kind},${s},${payload})`;
}
export function review(
  symbol: string,
  analysis: ReturnType<typeof analyze>,
  held: boolean,
  now = Date.now(),
) {
  if (
    !analysis ||
    analysis.signal === "Wait" ||
    (!held && analysis.signal === "Sell review")
  )
    return null;
  const expires = (analysis.time + 28800) * 1000;
  if (now >= expires || now < expires - 14400000) return null;
  const buy = analysis.signal === "Buy review";
  return {
    id: ["trend", symbol, buy ? "buy" : "sell", analysis.time].join("-"),
    expires,
    message: analysis.signal,
    reason: buy
      ? "4h breakout above $" +
        analysis.high +
        " with " +
        analysis.vol.toFixed(2) +
        "× volume and daily close above SMA50."
      : "4h close below $" +
        analysis.low +
        " support. The market price remains below that level.",
  };
}
export async function scan() {
  const [fx, t, positions, rules] = await Promise.all([
    read("https://api.frankfurter.dev/v2/rate/USD/PHP", 3600).catch(() => null),
    read(root + "Ticker?pair=" + coins.map(pair).join(","), 8),
    db.position.findMany(),
    records("rule"),
  ]);
  const rate =
    fx?.base === "USD" &&
    fx.quote === "PHP" &&
    fx.rate > 0 &&
    Date.now() - Date.parse(fx.date) < 4 * 86400000
      ? fx.rate
      : null;
  const rows = await Promise.all(
    coins.map(async (symbol) => {
      const q =
        t.result[{ BTC: "XXBTZUSD", XRP: "XXRPZUSD" }[symbol] || pair(symbol)];
      if (!q) return { symbol };
      const usd = q.c[0],
        php = rate ? new D(usd).mul(rate).toString() : null;
      await db.marketQuote.upsert({
        where: { symbol },
        create: {
          symbol,
          usd,
          pair: pair(symbol),
          provider: "Kraken",
          observedAt: new Date(),
        },
        update: { usd, observedAt: new Date() },
      });
      const [hour, h, d] = await Promise.all(
        [60, 240, 1440].map((i) =>
          bars(symbol, i).catch(() => [] as number[][]),
        ),
      );
      const analysis = analyze(h.slice(0, -1), d.slice(0, -1), +usd),
        held = positions.some((p) => p.symbol === symbol && p.quantity.gt(0));
      if (analysis?.signal === "Sell review" && !held) analysis.signal = "Wait";
      const base = Math.floor(Date.now() / 3600000) * 3600;
      const change = (n: number) => {
        const v = hour.find((x) => x[0] === base - n * 3600)?.[4];
        return v ? (+usd / v - 1) * 100 : null;
      };
      const enabled = rules.filter((r) => r.symbol === symbol && r.enabled);
      const signal = enabled.some((r) => r.direction === "Trend")
        ? review(symbol, analysis, held)
        : null;
      if (signal)
        await save(signal.id, "alert", symbol, {
          ...signal,
          analysis,
          usd,
          php,
          source: "Kraken",
        });
      for (const rule of enabled.filter((r) => r.direction !== "Trend")) {
        const hit =
          php &&
          (rule.direction === "Above"
            ? +php >= +rule.target
            : +php <= +rule.target);
        if (hit && !rule.active) {
          await save(rule.id + "-" + (rule.epoch || 0), "alert", symbol, {
            message: rule.direction + " PHP " + rule.target,
            analysis,
            usd,
            php,
          });
        }
        if (Boolean(hit) !== Boolean(rule.active) && php) {
          const payload = JSON.stringify({
            ...rule,
            active: Boolean(hit),
            epoch: hit ? rule.epoch : Math.floor(Date.now() / 15000),
          });
          await db.$executeRaw`UPDATE Monitor SET payload=${payload} WHERE id=${rule.id}`;
        }
      }
      return {
        symbol,
        usd,
        php,
        analysis,
        signal,
        changes: [change(1), change(24), change(168)],
        spark: hour.slice(-25).map((x) => x[4]),
        volume: q.v[1],
        high: q.h[1],
        low: q.l[1],
      };
    }),
  );
  const owned = positions.filter((p) => p.quantity.gt(0)),
    values = owned.map((p) => {
      const price = rows.find((r) => r.symbol === p.symbol)?.php;
      return price ? new D(price).mul(p.quantity.toString()) : null;
    });
  if (owned.length && values.every(Boolean)) {
    const now = Date.now();
    await save("value-" + Math.floor(now / 60000), "value", "ALL", {
      time: Math.floor(now / 1000),
      value: D.sum(...(values as D[])).toString(),
      units: owned
        .map((p) => p.symbol + p.quantity.toString())
        .sort()
        .join(),
    });
  }
  const [settings, preferences, quotes, fills, current] = await Promise.all([
    records("settings"),
    records("sizing"),
    db.mayaQuote.findMany({
      where: { observedAt: { gte: new Date(Date.now() - 60000) } },
      orderBy: { observedAt: "desc" },
    }),
    db.$queryRaw<
      { symbol: string }[]
    >`SELECT DISTINCT symbol FROM Monitor WHERE kind='trade' AND UNIX_TIMESTAMP(created)>=FLOOR(UNIX_TIMESTAMP()/14400)*14400`,
    db.position.findMany(),
  ]);
  const plans = sizeReviews(
    rows,
    current,
    quotes,
    settings[0]?.budget,
    preferences.length ? limits.parse(preferences[0]) : defaults,
    Date.now(),
    fills.map((f) => f.symbol),
  );
  return { rows, plans, rate, date: fx?.date, at: Date.now() };
}
