import { useState } from "react";
import Decimal from "decimal.js";

type Props = {
  symbol: string;
  direction: string;
  market?: { php?: string; analysis?: { high: number; low: number } };
  rate?: number;
  position?: { quantity: string; remainingCost: string | null };
  privateMode: boolean;
  friction?: number;
  ready: boolean;
};

function peso(amount: Decimal, signed = false) {
  const n = amount.toDecimalPlaces(2);
  const sign = n.lt(0) ? "−" : signed && n.gt(0) ? "+" : "";
  const [whole, cents] = n.abs().toFixed(2).split(".");
  return sign + "₱" + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + cents;
}

export default function AlertTarget({
  symbol,
  direction,
  market,
  rate,
  position,
  privateMode,
  friction = 3,
  ready,
}: Props) {
  const [investment, setInvestment] = useState("");
  const above = direction === "Above";
  const price = market?.php && rate ? new Decimal(market.php) : null;
  const level = above ? market?.analysis?.high : market?.analysis?.low;
  const boundary = level && rate ? new Decimal(level).times(rate) : null;
  const useLevel =
    price && boundary && (above ? boundary.gt(price) : boundary.lt(price));
  const owned = position && new Decimal(position.quantity).gt(0);
  const cost = owned && position.remainingCost != null ? new Decimal(position.remainingCost) : null;
  const retained = new Decimal(1).minus(new Decimal(friction).div(100));
  const basis = owned ? cost?.div(position.quantity) : price;
  const floor = basis && retained.gt(0)
    ? basis.mul("1.01").add(owned ? new Decimal(".01").div(position.quantity) : 0).div(retained)
    : null;
  const candidate = useLevel ? boundary : price?.times(above ? "1.05" : "0.95");
  const target = ready && !privateMode && floor && candidate
    ? Decimal.max(candidate,floor).toSignificantDigits(8,Decimal.ROUND_CEIL).toDecimalPlaces(18,Decimal.ROUND_CEIL)
    : null;
  const suggested = target && price && (above ? target.gt(price) : target.lt(price)) ? target.toFixed() : undefined;
  const [draft, setDraft] = useState<string>();
  const value = draft ?? suggested ?? "";
  const valid =
    /^\d{1,20}(\.\d{1,18})?$/.test(value) && new Decimal(value).gt(0);
  const change =
    price?.gt(0) && valid
      ? new Decimal(value).div(price).minus(1).mul(100)
      : null;
  const hypothetical = /^\d{1,16}(\.\d{1,2})?$/.test(investment) && new Decimal(investment).gt(0)
    ? new Decimal(investment) : null;
  const units = owned ? new Decimal(position.quantity) : price?.gt(0) ? hypothetical?.div(price) : null;
  const currentValue = units && price ? units.mul(price) : null;
  const targetValue = units && valid ? units.mul(value) : null;
  const difference = targetValue && currentValue ? targetValue.minus(currentValue) : null;
  const invested = owned ? cost : hypothetical;
  const profit = targetValue && invested ? targetValue.mul(retained).minus(invested) : null;
  function result(label:string, amount:Decimal|null, signed=false) {
    return <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
      <span>{label}</span>
      <b style={{overflowWrap:"anywhere",color:signed && amount && !amount.isZero() ? amount.lt(0) ? "#ed6878" : "var(--accent)" : "inherit"}}>
        {amount ? peso(amount,signed) : "Cost unknown"}
      </b>
    </div>
  }
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <label>
        Target price per {symbol}
        <div className="field">
          <span>PHP</span>
          <input
            required
            inputMode="decimal"
            name="amount"
            value={value}
            placeholder="Enter a price"
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
      </label>
      {price ? (
        <>
          <small>
            Current estimate ₱{price.toSignificantDigits(8).toFixed()}
            {change &&
              ` · ${change.gt(0) ? "+" : ""}${change.toFixed(2)}% to target`}
          </small>
          {!privateMode && !owned && (
            <label>Hypothetical investment today (optional)
              <div className="field"><span>PHP</span>
                <input type="text" inputMode="decimal" placeholder="Enter an amount to estimate profit" value={investment} onChange={e=>setInvestment(e.target.value)}/>
              </div>
            </label>
          )}
          {!privateMode && currentValue && targetValue && (
            <div aria-live="polite" style={{display:"grid",gap:6,padding:14,background:"var(--field)",border:"1px solid var(--edge)",borderRadius:12,fontVariantNumeric:"tabular-nums"}}>
              <small>{owned ? "Your full holding" : "Hypothetical purchase"} · {symbol}</small>
              {result("Value now",currentValue)}
              {result("Value at target",targetValue)}
              {result("Change from now",difference,true)}
              <div style={{borderTop:"1px solid var(--edge)",paddingTop:8}}>
                {result("Estimated profit / loss",profit,true)}
              </div>
              <small>Profit includes a {friction}% cost buffer. Check the actual net proceeds in Maya.</small>
              {profit?.lte(0) && <small>This price would not yield a modeled profit.</small>}
            </div>
          )}
          {suggested ? <div className="review">
            <b>Suggested ₱{suggested}</b>
            <br />
            {owned ? "Targets at least 1% above your cost" : "Assumes a purchase today and targets at least 1% profit"} after a {friction}% cost buffer.
            {value !== suggested && (
              <div style={{ marginTop: 8 }}>
                <button type="button" onClick={() => setDraft(undefined)}>
                  Use suggestion
                </button>
              </div>
            )}
          </div> : <small>{!ready ? "Loading limits…" : privateMode ? "Show balances to see profit targets." : !basis ? "Add your remaining cost to calculate a profit target." : !retained.gt(0) ? "A 100% cost buffer leaves no profit." : "No lower price meets the profit target. Choose Above or enter a manual alert."}</small>}
          {change && (above ? change.lte(0) : change.gte(0)) && (
            <small>
              This condition is already met and may alert immediately.
            </small>
          )}
        </>
      ) : (
        <small>
          Fresh PHP price unavailable. You can enter a target manually.
        </small>
      )}
      <small>Notification only. Saving this alert won’t place an order.</small>
    </div>
  );
}
