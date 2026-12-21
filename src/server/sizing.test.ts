import { it, expect } from "vitest";
import { sizeReviews, defaults } from "./sizing";
const now = Date.now();
it("recalculates custom buy caps and sell units while leaving other coins on global limits", () => {
  const settings = { ...defaults, overrides: { SHIB: { order: 2, sell: 25 } } };
  const preview = (cash: string) =>
    sizeReviews([row("SHIB"), row("BTC")], [], [], cash, settings, now);
  expect(preview("4000").SHIB.amount).toBe("80.00");
  expect(preview("2000").SHIB.amount).toBe("40.00");
  expect(preview("4000").BTC.amount).toBe("153.84");
  expect(
    sizeReviews([row("SHIB", true)], [position], [], undefined, settings, now)
      .SHIB.units,
  ).toBe("25");
  settings.overrides.SHIB.sell = 0;
  expect(
    sizeReviews([row("SHIB", true)], [position], [], undefined, settings, now)
      .SHIB.units,
  ).toBeUndefined();
});
const row = (symbol: string, sell = false) => ({
  symbol,
  usd: "10",
  analysis: { high: 9.5 },
  signal: {
    id: symbol,
    message: sell ? "Sell review" : "Buy review",
    expires: now + 100000,
  },
});
const quote = (symbol: string, side = "buy") => ({
  symbol,
  observedAt: new Date(now - 5000),
  expiresAt: null,
  side,
  tokenAmount: "10",
  phpAmount: "192.30",
  fee: "1",
});
const position = {
  symbol: "SHIB",
  quantity: "100",
  remainingCost: "2000",
  updatedAt: new Date(now - 10000),
};
it("sizes only one simultaneous matching buy and respects reserves", () => {
  const rows = [row("BTC"), row("XRP")],
    quotes = [quote("BTC"), quote("XRP")];
  const plans = sizeReviews(rows, [], quotes, "5000", defaults, now);
  expect(plans.BTC.text).toContain("₱192.30");
  expect(plans.XRP.text).toContain("Wait");
  expect(
    sizeReviews(rows, [], quotes, "5000", { ...defaults, reserve: 100 }, now)
      .BTC.text,
  ).toContain("No capacity");
  expect(
    sizeReviews(rows, [position], quotes, "5000", defaults, now).BTC.text,
  ).toContain("SHIB");
});
it("matches exact partial sale, deducts proportional cost and expires amounts", () => {
  const sale = row("SHIB", true),
    q = quote("SHIB", "sell");
  const plan = (at: number) =>
    sizeReviews([sale], [position], [q], undefined, defaults, at).SHIB;
  expect(plan(now).outcome).toBe("Estimated loss ₱7.70 (-3.85%)");
  expect(plan(now + 55000).text).not.toContain("Maya net preview");
  expect(plan(now + 55000).outcome).toContain("PHP price missing");
  q.tokenAmount = "11";
  expect(plan(now).text).not.toContain("Maya net preview");
  expect(plan(now).outcome).toContain("PHP price missing");
  expect(
    sizeReviews([sale], [], [q], undefined, defaults, now).SHIB.units,
  ).toBeUndefined();
});
it("separates gross sale value from profit and replaces it with a matching net quote", () => {
  const sale = { ...row("SHIB", true), php: "22" };
  const estimate = sizeReviews(
    [sale],
    [position],
    [],
    undefined,
    defaults,
    now,
  ).SHIB;
  expect(estimate.outcome).toBe("Estimated profit ₱20.00 (10.00%)");
  expect(estimate.text).toContain("₱220.00 before Maya fees");
  const q = quote("SHIB", "sell");
  expect(
    sizeReviews([sale], [position], [q], undefined, defaults, now).SHIB.loss,
  ).toBe(true);
  expect(
    sizeReviews(
      [sale],
      [{ ...position, remainingCost: null }],
      [],
      undefined,
      defaults,
      now,
    ).SHIB.outcome,
  ).toContain("cost unknown");
});
