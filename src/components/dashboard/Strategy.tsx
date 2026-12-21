import { useState } from "react";
import Decimal from "decimal.js";
import Tune from "@mui/icons-material/TuneRounded";
import Wallet from "@mui/icons-material/AccountBalanceWalletOutlined";
import { StrategyPanel } from "@/styles/dashboard/strategy.styles";

const fields = {
  order: "Maximum per buy",
  sell: "Holding to sell",
  reserve: "Cash reserve",
  risk: "Loss allowance per buy",
  decline: "Modeled decline",
  friction: "Costs and slippage",
};
type Key = keyof typeof fields;
type Values = Record<Key, string>;
type Overrides = Record<string, Partial<Pick<Values, "order" | "sell">>>;
type Props = {
  budget?: string;
  settings: Values & { overrides?: Overrides };
  assets: {
    symbol: string;
    name: string;
    quantity?: string;
    icon: React.ReactNode;
  }[];
  edit: () => void;
  save: (data: unknown) => void;
  busy: boolean;
  status: string;
};
const php = (v: Decimal) =>
  "₱" +
  v
    .toDecimalPlaces(2, Decimal.ROUND_DOWN)
    .toNumber()
    .toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
const part = (total: string, p: string) =>
  new Decimal(total).times(+p >= 0 && +p <= 100 && p !== "" ? p : 0).div(100);
export default function Strategy({
  budget,
  settings,
  assets,
  edit,
  save,
  busy,
  status,
}: Props) {
  const [values, set] = useState<Values>(settings);
  const [custom, update] = useState<Overrides>(settings.overrides || {});
  const [dirty, change] = useState(false);
  const cash = budget ?? "0";
  function field(key: Key, symbol?: string) {
    const local = custom[symbol ?? ""] as Partial<Values> | undefined;
    const value = symbol ? (local?.[key] ?? "") : values[key];
    const label = (symbol ? symbol + " " : "") + fields[key] + " (%)";
    return (
      <div className="percent">
        <input
          aria-label={label}
          type="number"
          min={key === "decline" ? 0.01 : 0}
          max={100}
          step="0.01"
          required={!symbol}
          placeholder={String(values[key])}
          value={value}
          onChange={(e) => {
            const n = e.target.value;
            change(true);
            if (symbol)
              update({
                ...custom,
                [symbol]: { ...local, [key]: n || undefined },
              });
            else set({ ...values, [key]: n });
          }}
        />
        <span>%</span>
      </div>
    );
  }
  const valid = (n: string) =>
    n !== "" && Number.isFinite(+n) && +n >= 0 && +n <= 100;
  const amount = (n: string) =>
    budget != null && valid(n) ? php(part(cash, n)) : "—";
  const reserve = valid(values.reserve) ? part(cash, values.reserve) : null;
  const stress = new Decimal(values.decline || 0).add(values.friction || 0);
  const riskCap =
    budget != null && reserve && stress.gt(0) && valid(values.risk)
      ? Decimal.min(
          new Decimal(cash).minus(reserve),
          part(cash, values.risk).mul(100).div(stress),
        )
      : null;
  return (
    <StrategyPanel
      onSubmit={(e) => {
        e.preventDefault();
        save({ action: "Sizing", sizing: { ...values, overrides: custom } });
        change(false);
      }}
    >
      <section className="funds">
        <div>
          <small>
            <Wallet /> Available budget
          </small>
          <strong>{budget == null ? "Not set" : php(new Decimal(cash))}</strong>
          <button type="button" onClick={edit}>
            {budget == null ? "Set budget" : "Edit budget"}
          </button>
        </div>
        <div>
          <div className="row">
            <b>Spendable after reserve</b>
            <b className="mint">
              {reserve && budget != null
                ? php(new Decimal(cash).minus(reserve))
                : "—"}
            </b>
          </div>
          <div className="meter">
            <div
              style={{
                width: reserve ? 100 - Number(values.reserve) + "%" : "0%",
              }}
            />
          </div>
          <small>
            {amount(values.reserve)} reserved · {amount(values.risk)} modeled
            loss allowance per buy
          </small>
          <small>
            Recorded purchases reduce your budget. Add available proceeds
            manually after sales.
          </small>
        </div>
      </section>
      <section>
        <div className="row">
          <h2>Per-coin limits</h2>
          <em>PHP · Per review</em>
        </div>
        <p>
          Enter a percentage to override a global limit. Clear it to use Auto.
          Set 0% to disable sizing for that side.
        </p>
        <div className="line captions">
          <span>Asset</span>
          <span>Buy % of budget</span>
          <span>Buy cap</span>
          <span>Sell % of holding</span>
          <span>Tokens to sell</span>
          <span>Mode</span>
        </div>
        {assets.map(({ symbol: s, name, quantity, icon }) => {
          const local = custom[s],
            buy = local?.order ?? values.order,
            sell = local?.sell ?? values.sell;
          const units =
            quantity && valid(sell)
              ? part(quantity, sell)
                  .toDecimalPlaces(18, Decimal.ROUND_DOWN)
                  .toFixed()
              : "";
          const manual = local?.order != null || local?.sell != null;
          return (
            <div className="line" key={s}>
              <div className="token">
                {icon}
                <div>
                  <b>{s}</b>
                  <small>{name}</small>
                </div>
              </div>
              <div>
                <small className="mobile">Buy %</small>
                {field("order", s)}
              </div>
              <div>
                <small className="mobile">Buy cap</small>
                <b className="mint">{amount(buy)}</b>
                {riskCap && valid(buy) && riskCap.lt(part(cash, buy)) && (
                  <small>Risk cap {php(riskCap)}</small>
                )}
              </div>
              <div>
                <small className="mobile">Sell %</small>
                {field("sell", s)}
              </div>
              <div>
                <small className="mobile">Tokens to sell</small>
                {quantity ? (
                  <b>
                    {units
                      .split(".")
                      .map((v, i) =>
                        i ? v : v.replace(/\B(?=(\d{3})+(?!\d))/g, ","),
                      )
                      .join(".")}{" "}
                    {s}
                  </b>
                ) : (
                  <small>Not held</small>
                )}
              </div>
              {manual ? (
                <button
                  type="button"
                  title={"Reset " + s + " to Auto"}
                  onClick={() => {
                    update({ ...custom, [s]: {} });
                    change(true);
                  }}
                >
                  Reset to Auto
                </button>
              ) : (
                <em>Auto</em>
              )}
            </div>
          );
        })}
        <p>
          Each buy cap uses the full available budget independently. These are
          ceilings, not simultaneous allocations.
        </p>
      </section>
      <section>
        <h2>
          <Tune /> Global limits
        </h2>
        <p>Auto uses these percentages for all coins without an override.</p>
        <div className="global">
          {(Object.keys(fields) as Key[]).map((k) => (
            <label key={k}>
              {fields[k]}
              {field(k)}
              <small>
                {k === "sell"
                  ? "Of each holding"
                  : k === "decline"
                    ? "Minimum downside"
                    : k === "friction"
                      ? "Round trip"
                      : amount(values[k])}
              </small>
            </label>
          ))}
        </div>
        <p>
          Before asset and portfolio checks, reserve and modeled loss limit each
          buy to at most <b>{riskCap ? php(riskCap) : "—"}</b>. Actual reviews
          also check breakout distance, fresh Maya previews and exposure.
        </p>
        <small>
          Equity limits · 50% per asset · 80% total holdings · 12% modeled
          portfolio loss. Actual losses can exceed the model.
        </small>
      </section>
      <section className="row actions">
        <span role="status">
          {dirty
            ? "Unsaved changes"
            : status || "Applies to in-app and email reviews"}
        </span>
        <button className="on" disabled={busy}>
          {busy ? "Saving…" : "Save limits"}
        </button>
      </section>
    </StrategyPanel>
  );
}
