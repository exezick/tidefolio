import { it, expect } from "vitest";
import { analyze,review } from "./feed";
import { sale } from "./accounting";
const now = 86400 * 500 * 1000;
const bars = (step: number) =>
  Array.from({ length: 100 }, (_, i) => [
    now / 1000 - (100 - i) * step,
    i + 1,
    i + 2,
    i,
    i + 1,
    10,
  ]);
it("ignores incomplete bars and rejects invalidated and stale breakouts", () => {
  const a = bars(14400),
    d = bars(86400);
  a[99] = [now / 1000 - 14400, 100, 104, 99, 103, 16];
  a.push([now / 1000, 103, 105, 100, 101, 1]);
  expect(analyze(a, d, 102, now)?.signal).toBe("Buy review");
  const entry=analyze(a,d,102,now)
  expect(review("XRP",entry,false,now)?.id).toBe("trend-XRP-buy-"+(now/1000-14400))
  expect(review("XRP",entry,false,now+14400000)).toBeNull()
  const exit=analyze(a.slice(0,99).concat([[now/1000-14400,100,101,49,50,10]]),d,49,now)
  expect(review("SHIB",exit,true,now)?.message).toBe("Sell review")
  expect(review("XRP",exit,false,now)).toBeNull()
  expect(analyze(a, d, 100, now)?.signal).toBe("Wait");
  expect(analyze(a, d, 102, now + 28800000)).toBeNull();
  a.splice(88, 1);
  expect(analyze(a, d, 102, now)).toBeNull();
});
it("keeps partial sale cost proportional", () => {
  expect(sale("100", "202", "40", "99")).toEqual({
    quantity: "60",
    remainingCost: "121.2",
    realizedGain: "18.2",
  });
});
