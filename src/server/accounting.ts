import Decimal from "decimal.js";
export function opening(quantity: string, cost: string | null) {
  const q = new Decimal(quantity);
  if (!q.isFinite() || q.lte(0)) throw Error("Quantity must be positive");
  if (cost === null)
    return { quantity: q.toString(), remainingCost: null, averageCost: null };
  const c = new Decimal(cost);
  if (!c.isFinite() || c.lt(0)) throw Error("Cost cannot be negative");
  return {
    quantity: q.toString(),
    remainingCost: c.toString(),
    averageCost: c.div(q).toString(),
  };
}
export function sale(
  quantity: string,
  cost: string,
  units: string,
  netProceeds: string,
) {
  const q = new Decimal(quantity),
    c = new Decimal(cost),
    u = new Decimal(units),
    p = new Decimal(netProceeds);
  if (u.lte(0) || u.gt(q) || p.lt(0)) throw Error("Invalid sale");
  const removed = c.mul(u).div(q);
  return {
    quantity: q.minus(u).toString(),
    remainingCost: c.minus(removed).toString(),
    realizedGain: p.minus(removed).toString(),
  };
}
