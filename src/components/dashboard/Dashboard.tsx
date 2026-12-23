"use client";
import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import D from "decimal.js";
import Close from "@mui/icons-material/CloseRounded";
import { EntryDialog } from "@/styles/dashboard/dialog.styles";
import { ThemeProvider, createTheme, Select, MenuItem, Tabs, Tab } from "@mui/material";
import Home from "@mui/icons-material/GridViewRounded";
import Wallet from "@mui/icons-material/LayersOutlined";
import Market from "@mui/icons-material/SignalCellularAlt";
import Tech from "@mui/icons-material/CandlestickChartOutlined";
import Trend from "@mui/icons-material/TrendingUp";
import History from "@mui/icons-material/ReceiptLongOutlined";
import Calc from "@mui/icons-material/CalculateOutlined";
import Bell from "@mui/icons-material/NotificationsNoneRounded";
import Strategy from "./Strategy";
import AlertTarget from "./AlertTarget";
import SpokenGreeting from "./SpokenGreeting";
import PushButton from "./PushButton";
import Settings from "@mui/icons-material/SettingsOutlined";
import Menu from "@mui/icons-material/Menu";
import Eye from "@mui/icons-material/VisibilityOutlined";
import EyeOff from "@mui/icons-material/VisibilityOffOutlined";
import Moon from "@mui/icons-material/Contrast";
import Arrow from "@mui/icons-material/ChevronRight";
import { Shell } from "@/styles/dashboard/main.styles";
const Chart = dynamic(() => import("./Chart"), { ssr: false });
const names: Record<string, string> = {
  SHIB: "Shiba Inu",
  BONK: "Bonk",
  PEPE: "Pepe",
  XRP: "XRP",
  BTC: "Bitcoin",
};
const pages = [
  "dashboard",
  "portfolio",
  "markets",
  "analysis",
  "opportunities",
  "transactions",
  "simulator",
  "alerts",
  "settings",
];
const titles = [
  "Dashboard",
  "My Assets",
  "Live Markets",
  "Technical Analysis",
  "Buy Opportunities",
  "Transactions",
  "Investment Simulator",
  "Notifications",
  "Settings",
];
const icons = [
  Home,
  Wallet,
  Market,
  Tech,
  Trend,
  History,
  Calc,
  Bell,
  Settings,
];
const num = (n: any, d = 2) =>
  n == null
    ? "—"
    : Number(n).toLocaleString("en-PH", {
        minimumFractionDigits: Math.min(2, d),
        maximumFractionDigits: d,
      });
const money = (n: any, php = true) =>
  n == null
    ? "—"
    : (php ? "₱" : "$") + num(n, Math.abs(+n) < 1 && +n !== 0 ? 12 : 2);
const pct = (n: any) => (n == null ? "—" : (+n > 0 ? "+" : "") + num(n) + "%");
const time = (v: any) =>
  v
    ? new Date(v).toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";
const tone = (n: any) => (n == null ? "" : +n < 0 ? "red" : "mint");
const sum = (a: any[]) =>
  a.length && a.every((v) => v != null) ? D.sum(...a) : null;
const phTime = () => new Date(Date.now() + 28800000).toISOString().slice(0, 19);
function Spark({ values: v = [] }: any) {
  const id = React.useId().replaceAll(":", "");
  if (v.length < 2) return <>—</>;
  const min = Math.min(...v),
    span = Math.max(...v) - min || 1,
    c = v.at(-1) >= v[0] ? "#5af3be" : "#ff797b";
  const path = v
    .map(
      (x: number, i: number) =>
        (i ? "L" : "M") +
        (i * 156) / (v.length - 1) +
        " " +
        (34 - ((x - min) / span) * 30),
    )
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 156 42">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={c} stopOpacity=".32" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " L156 42H0Z"} fill={"url(#" + id + ")"} />
      <path d={path} stroke={c} strokeWidth="2" fill="none" />
    </svg>
  );
}
function logo(s: string) {
  return (
    <img
      alt={s}
      src={"/icons/" + (s === "BTC" ? "bitcoin" : s.toLowerCase()) + ".png"}
    />
  );
}
async function request(path: string, body?: any) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!r.ok)
    throw Error(
      "Could not " +
        (body
          ? "save. Check the amounts, time and available units."
          : "load " + path),
    );
  return r.json();
}
export default function Dashboard({ page = "dashboard", detail = "" }) {
  const [feed, F] = useState<any>({}),
    [loadedPositions, P] = useState<any[] | null>(null),
    [quotes, Q] = useState<any[]>([]),
    [log, L] = useState<any>({
      history: [],
      trades: [],
      alerts: [],
      rules: [],
    }),
    [coin, C] = useState(detail || "SHIB"),
    [now, N] = useState(0),
    [light, T] = useState(false),
    [hide, H] = useState(false),
    [php, U] = useState(true),
    [wide, W] = useState(false),
    [error, E] = useState(""),
    [dialog, B] = useState(""),
    [asset, A] = useState("SHIB"),
    [busy, Y] = useState(false),
    [range, R] = useState(7),
    [search, S] = useState(""),
    [dir, G] = useState("Trend"),
    [spend, J] = useState(""),
    [exit, X] = useState("");
  const positions = loadedPositions ?? [];
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [limitsSaved, setLimitsSaved] = useState(false);
  async function refresh() {
    await Promise.allSettled(
      [
        ["positions", P],
        ["quotes", Q],
        ["monitor", L],
        ["markets", F],
      ].map(async ([path, fn]: any) => {
        try {
          fn(await request(path));
        } catch (e: any) {
          E(e.message);
        }
      }),
    );
  }
  const [masked, setMasked] = useState(false);
  const maskLabel =
    (masked ? "Show" : "Hide") + " market estimate and invested capital";
  useEffect(() => {
    setMasked(localStorage.maskPortfolioTotals === "yes");
    N(Date.now());
    refresh();
    const a = setInterval(refresh, 15000),
      b = setInterval(() => N(Date.now()), 1000);
    T(localStorage.theme === "light");
    H(localStorage.private === "yes");
    U(localStorage.currency !== "USD");
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);
  const fresh = !!feed.at && now - feed.at < 35000,
    rate = feed.rate,
    fx = php ? rate : 1;
  const rows = Object.keys(names)
    .map((symbol) => {
      const p = positions.find((x) => x.symbol === symbol && +x.quantity > 0),
        m = feed.rows?.find((x: any) => x.symbol === symbol) || {},
        cost = p?.remainingCost;
      const value = p && fresh && m.php ? new D(m.php).mul(p.quantity) : null;
      const gain = value && cost != null ? value.minus(cost) : null;
      return {
        ...m,
        symbol,
        p,
        cost,
        value,
        gain,
        avg: p && cost != null ? new D(cost).div(p.quantity) : null,
        ret: gain && +cost ? gain.div(cost).mul(100) : null,
        a: fresh ? m.analysis : null,
      };
    })
    .sort((a, b) => Number(!!b.p) - Number(!!a.p));
  const held = rows.filter((r) => r.p),
    selected = rows.find((r) => r.symbol === coin)!,
    a = selected.a;
  const price = (v: any) =>
    v != null && fx ? money(new D(v).mul(fx), php) : "—";
  const total = sum(held.map((r) => r.value)),
    cost = sum(held.map((r) => r.cost)),
    gain = total && cost ? total.minus(cost) : null;
  const units = held
    .map((r) => r.symbol + r.p.quantity)
    .sort()
    .join();
  const start = log.history.find(
    (x: any) =>
      x.time * 1000 >=
      Math.floor((now + 28800000) / 86400000) * 86400000 - 28800000,
  );
  const day =
    start &&
    log.history.length > 1 &&
    total &&
    start.units === units &&
    !log.history.some((x: any) => x.time >= start.time && x.units !== units)
      ? total.minus(start.value)
      : null;
  const hist = log.history.filter(
    (x: any) => !range || x.time * 1000 >= now - range * 86400000,
  );
  const unread = log.alerts.filter((x: any) => !x.read).length;
  const home = page === "dashboard" && !detail,
    portfolio = page === "portfolio",
    alerts = page === "alerts";
  const current = positions.find((p) => p.symbol === asset);
  const [review, setReview] = useState("");
  function open(action: string, s = coin) {
    setPreview(null);
    setBudgetSaved(false);
    if (hide && action !== "Alert") {
      E("Turn off privacy mode to edit financial details.");
      return;
    }
    E("");
    setReview("");
    A(s);
    G("Trend");
    B(action);
  }
  async function post(data: any, path = "monitor") {
    Y(true);
    try {
      await request(path, data);
      if (data.action === "Sizing") {
        setBudgetSaved(false);
        setLimitsSaved(true);
      }
      F((old: any) => ({ ...old, plans: {} }));
      if (data.action === "Budget") {
        L((previous: any) => ({ ...previous, budget: data.amount }));
        setBudgetSaved(true);
      }
      B("");
      E("");
      await refresh();
    } catch (e: any) {
      E(e.message);
    } finally {
      Y(false);
    }
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v: any = Object.fromEntries(new FormData(e.currentTarget));
    if (["Sale", "Purchase", "Holding"].includes(dialog) && !review) {
      setReview(
        dialog === "Holding"
          ? "Save " +
              v.quantity +
              " " +
              asset +
              " with " +
              (v.cost ? "PHP " + v.cost + " remaining cost" : "unknown cost") +
              (v.balance
                ? " and PHP " + v.balance + " Maya balance"
                : " without a Maya balance") +
              "?"
          : "Record " +
              dialog.toLowerCase() +
              " of " +
              v.quantity +
              " " +
              asset +
              " for PHP " +
              v.amount +
              "?",
      );
      return;
    }
    const stamp = (v: string) =>
      v ? new Date(v + "+08:00").toISOString() : null;
    if (dialog === "Holding")
      return post(
        {
          symbol: asset,
          quantity: v.quantity,
          remainingCost: v.cost || null,
          balanceSnapshot: v.balance || null,
          balanceAt: v.balance ? stamp(v.when) : null,
        },
        "positions",
      );
    if (dialog === "Maya quote")
      return post(
        {
          symbol: asset,
          side: v.side,
          phpAmount: v.amount,
          tokenAmount: v.quantity,
          fee: v.fee,
          observedAt: stamp(v.when),
          expiresAt: stamp(v.expiry),
        },
        "quotes",
      );
    post({ ...v, action: dialog, symbol: asset, direction: dir });
  }
  const controls = (s: string) => (
    <div className="tools">
      {[
        "Holding",
        "Purchase",
        ...(held.some((x) => x.symbol === s) ? ["Sale"] : []),
        "Maya quote",
        "Alert",
      ].map((k) => (
        <button key={k} onClick={() => open(k, s)}>
          {k === "Holding"
            ? held.some((x) => x.symbol === s)
              ? "Edit holding"
              : "Add holding"
            : k === "Maya quote"
              ? "Update Maya quote"
              : k}
        </button>
      ))}
      <Link href={"/markets/" + s}>Chart & history</Link>
    </div>
  );
  const picker = (
    <div className="tools">
      {rows.map((r) => (
        <button
          key={r.symbol}
          className={coin === r.symbol ? "selected" : ""}
          onClick={() =>
            detail ? location.assign("/markets/" + r.symbol) : C(r.symbol)
          }
        >
          {logo(r.symbol)}
          {r.symbol}
        </button>
      ))}
    </div>
  );
  const summary = (
    <div className="stats">
      {[total, cost, gain, day].map((v, i) => {
        const Icon = [Wallet, Calc, Trend, Market][i];
        return (
          <section key={i}>
            <small>
              <Icon />{" "}
              {
                [
                  "Live Market Estimate",
                  "Invested capital",
                  "Unrealized P/L",
                  "Today · since first reading",
                ][i]
              }
              {i < 2 && (
                <button
                  className="mask-totals"
                  title={maskLabel}
                  aria-label={maskLabel}
                  onClick={() => {
                    setMasked(!masked);
                    localStorage.maskPortfolioTotals = masked ? "no" : "yes";
                  }}
                >
                  {masked ? (
                    <EyeOff fontSize="small" />
                  ) : (
                    <Eye fontSize="small" />
                  )}
                </button>
              )}
            </small>
            <strong
              key={masked && i < 2 ? "masked" : String(v)}
              className={i >= 2 ? tone(v) : ""}
            >
              {masked && i < 2 ? "••••••••" : money(v)}
            </strong>
            <small>
              {i === 0
                ? total
                  ? "Portfolio value · PHP"
                  : "Waiting for complete prices"
                : i === 1
                  ? "Remaining cost basis"
                  : i === 2
                    ? pct(gain && cost?.gt(0) ? gain.div(cost).mul(100) : null)
                    : day
                      ? pct(day.div(start.value).mul(100))
                      : "Tracking from first stable balance"}
            </small>
            {(i === 0 || i === 3) && (
              <Spark values={hist.slice(-60).map((x: any) => +x.value)} />
            )}
          </section>
        );
      })}
    </div>
  );
  const analysis = (
    <section>
      <div className="row">
        <h3>Trend analysis</h3>
        <em>{a?.signal || "Warming up"}</em>
      </div>
      {a ? (
        <>
          <h2>{a.up ? "Above daily average" : "Below daily average"}</h2>
          <p>
            4h score {a.score}/100 ·{" "}
            {a.vol >= 1.5 ? "Strong volume" : "Volume below breakout threshold"}
          </p>
          <div className="pairs">
            {Object.entries({
              "RSI (14)": a.rsi,
              "Volume / average": num(a.vol) + "×",
              MACD: price(a.macd),
              Support: price(a.low),
              Resistance: price(a.high),
              "Range risk": pct(((a.high - a.low) / a.high) * 100),
            }).map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                {String(v)}
              </div>
            ))}
          </div>
          <p>
            Entry review requires a 4h close above resistance, 1.5× volume and a
            daily close above SMA50. Exit review requires a close below support.
            Price must still confirm.
          </p>
          <small>
            20 points each · daily trend, RSI 50–70, bullish MACD, bullish high
            volume and breakout.
          </small>
        </>
      ) : (
        <p>Waiting for fresh, continuous 4h and daily candles.</p>
      )}
    </section>
  );
  const chart = (
    <div className="split">
      <section>
        {picker}
        <div className="row">
          <Link href={"/markets/" + coin}>
            <h2>
              {coin} / {php ? "PHP" : "USD"}　{price(selected.usd)}
            </h2>
          </Link>
          <b className={tone(selected.changes?.[1])}>
            {pct(selected.changes?.[1])} · 24h
          </b>
        </div>
        <small>
          {money(selected.php)} · {money(selected.usd, false)}　 High{" "}
          {price(selected.high)}　 Low {price(selected.low)}　 Vol{" "}
          {num(selected.volume)} {coin}
        </small>
        <Chart
          symbol={coin}
          rate={fx}
          price={php ? selected.php : selected.usd}
          levels={[
            ["Support", a?.low * fx],
            ["Resistance", a?.high * fx],
            ["Stress ? 2% below low", a?.low * fx * 0.98],
            ...(!hide && selected.avg && rate
              ? [["Average / break-even", (+selected.avg * fx) / rate]]
              : []),
            ...log.rules
              .filter(
                (r: any) => r.symbol === coin && r.enabled && r.target && rate,
              )
              .map((r: any) => ["Target", (r.target * fx) / rate]),
          ]}
          trades={
            hide
              ? []
              : log.trades.filter(
                  (t: any) => t.symbol === coin && t.action === "Purchase",
                )
          }
        />
      </section>
      {analysis}
    </div>
  );
  const assets = (
    <section>
      <h2>My assets</h2>
      {!held.length && <p>No open holdings</p>}
      {held
        .filter((x) => !detail || x.symbol === coin)
        .map((r) => {
          const { symbol: s, p } = r,
            q = quotes.find((x) => x.symbol === s && x.side === "sell"),
            expiry = q
              ? Math.min(
                  Date.parse(q.observedAt) + 60000,
                  q.expiresAt ? Date.parse(q.expiresAt) : Infinity,
                )
              : 0;
          const matched =
            q && now < expiry && new D(q.tokenAmount).eq(p.quantity);
          return (
            <article key={s}>
              <Link className="asset" href={"/markets/" + s}>
                {logo(s)}
                <div>
                  <b>
                    {names[s]} · {s}
                  </b>
                  <small>{num(p.quantity, 18)} tokens</small>
                </div>
                <div>
                  {money(r.value)}
                  <small className={tone(r.gain)}>
                    {money(r.gain)} ({pct(r.ret)})
                  </small>
                </div>
                <div>
                  {money(r.php)}
                  <small>
                    24h {pct(r.changes?.[1])} · {r.a?.signal || "Warming up"}
                  </small>
                </div>
                <Spark values={r.spark} />
                <Arrow />
              </Link>
              <p>
                Cost {money(r.cost)}　 Average {money(r.avg)}　 Allocation{" "}
                {pct(total?.gt(0) ? r.value.div(total).mul(100) : null)}　 Last
                Maya Balance {money(p.balanceSnapshot)} · {time(p.balanceAt)}　
                Difference{" "}
                {money(
                  r.value && p.balanceSnapshot != null
                    ? r.value.minus(p.balanceSnapshot)
                    : null,
                )}
              </p>
              {(portfolio || detail) && (
                <p>
                  Maya sell preview ·{" "}
                  {q
                    ? num(q.tokenAmount, 18) +
                      " units · " +
                      time(q.observedAt) +
                      " → " +
                      time(expiry) +
                      " · " +
                      (matched
                        ? money(q.phpAmount) +
                          " net at " +
                          money(new D(q.phpAmount).div(q.tokenAmount)) +
                          " per token"
                        : now >= expiry
                          ? "Expired"
                          : "Size mismatch")
                    : "No preview saved"}
                </p>
              )}
              {controls(s)}
            </article>
          );
        })}
    </section>
  );
  type MarketRow = (typeof rows)[number];
  const columns: Record<
    string,
    (row: MarketRow) => string | number | undefined
  > = {
    Asset: (r) => r.symbol,
    Price: (r) => r.usd,
    "1h": (r) => r.changes?.[0],
    "24h": (r) => r.changes?.[1],
    "7d": (r) => r.changes?.[2],
    "24h trend": (r) =>
      r.spark?.length > 1 && r.spark[0] > 0
        ? r.spark.at(-1) / r.spark[0] - 1
        : undefined,
    Volume: (r) => r.volume,
    "Daily trend": (r) => (r.a ? Number(r.a.up) : undefined),
    Signal: (r) => r.a?.score,
  };
  const [sort, setSort] = useState({
    key: page === "opportunities" ? "Signal" : "",
    ascending: false,
  });
  const markets = (
    <section>
      <div className="row">
        <h2>
          {page === "opportunities" ? "Buy opportunities" : "Live markets"}
        </h2>
        <input
          aria-label="Search markets"
          placeholder="Search markets"
          value={search}
          onChange={(e) => S(e.target.value)}
        />
      </div>
      <div className="scroll">
        <div className="market head">
          {Object.keys(columns).map((k) => (
            <button
              key={k}
              type="button"
              className={sort.key === k ? "mint" : ""}
              title={
                k === "24h trend"
                  ? "Sort by sparkline percentage change"
                  : k === "Signal"
                    ? "Sort by technical score"
                    : "Sort by " + k
              }
              aria-label={
                k +
                (sort.key === k
                  ? sort.ascending
                    ? ", ascending"
                    : ", descending"
                  : ", sort")
              }
              onClick={() =>
                setSort({
                  key: k,
                  ascending: sort.key === k ? !sort.ascending : k === "Asset",
                })
              }
            >
              {k}
              <span aria-hidden="true">
                {sort.key === k ? (sort.ascending ? "↑" : "↓") : "↕"}
              </span>
            </button>
          ))}
        </div>
        {rows
          .filter((r) =>
            (names[r.symbol] + r.symbol)
              .toLowerCase()
              .includes(search.toLowerCase()),
          )
          .sort((x, y) => {
            if (!sort.key) return 0;
            const get = columns[sort.key],
              left = get(x),
              right = get(y);
            if (left == null || right == null)
              return Number(left == null) - Number(right == null);
            const order =
              sort.key === "Asset"
                ? String(left).localeCompare(String(right))
                : Number(left) - Number(right);
            return sort.ascending ? order : -order;
          })
          .map((r) => (
            <div key={r.symbol} className="market">
              <Link href={"/markets/" + r.symbol}>
                {logo(r.symbol)}
                <div>
                  {r.symbol}
                  <small>{names[r.symbol]}</small>
                </div>
                {r.p && !hide && <em>Owned</em>}
              </Link>
              <div>
                {price(r.usd)}
                <small>{php ? money(r.usd, false) : money(r.php)}</small>
              </div>
              {[0, 1, 2].map((i) => (
                <span key={i} className={tone(r.changes?.[i])}>
                  {pct(r.changes?.[i])}
                </span>
              ))}
              <Spark values={r.spark} />
              <span>{num(r.volume, 0)}</span>
              <span>{r.a ? (r.a.up ? "Rising bias" : "Weak bias") : "—"}</span>
              <em>{r.a ? r.a.signal + " · " + r.a.score : "Warming up"}</em>
              <button
                aria-label={"Alert " + r.symbol}
                onClick={() => open("Alert", r.symbol)}
              >
                <Bell />
              </button>
            </div>
          ))}
      </div>
      <small>
        Kraken · {time(feed.at)} PHT · USD returns from hourly closes · Volume
        in tokens
      </small>
    </section>
  );
  const [noticeTab, setNoticeTab] = useState(0);
  const visibleRules = log.rules.filter((x: any) => !detail || x.symbol === coin);
  const visibleAlerts = log.alerts.filter((x: any) => !detail || x.symbol === coin);
  const notices = (
    <section>
      <div className="row">
        <h2>Notification center</h2>
        {noticeTab === 0 && <button disabled={!visibleAlerts.some((x: any) => !x.read)} onClick={() => post({ action: "read" })}>Mark all read</button>}
      </div>
      <Tabs value={noticeTab} onChange={(_, value) => setNoticeTab(value)} aria-label="Notification views" className="notice-tabs" variant="scrollable" scrollButtons="auto">
        <Tab id="notification-feed-tab" aria-controls="notification-feed-panel" icon={<Bell fontSize="small"/>} iconPosition="start" label={"Notification Feed (" + visibleAlerts.length + ")"}/>
        <Tab id="alert-rules-tab" aria-controls="alert-rules-panel" icon={<Settings fontSize="small"/>} iconPosition="start" label={"Alert Rules (" + visibleRules.length + ")"}/>
      </Tabs>
      <div role="tabpanel" id="alert-rules-panel" aria-labelledby="alert-rules-tab" hidden={noticeTab !== 1}>
      <p>Manage the price thresholds and trend conditions you want to monitor. Pause a rule to stop its alerts, or remove it.</p>
      <p><small>Trend alerts check enabled coins for buy reviews. Sell reviews apply only to holdings.</small></p>
      {!visibleRules.length && <div className="notice-empty">No alert rules yet. Choose Create alert to start monitoring a coin.</div>}
      {visibleRules
        .map((x: any) => (
          <article className="row" key={x.id}>
            <Link href={"/markets/" + x.symbol}>
              {x.symbol} · {x.direction} {x.target && money(x.target)}
            </Link>
            <div className="tools">
              <button onClick={() => post({ action: "toggle", id: x.id })}>
                {x.enabled ? "Enabled" : "Paused"}
              </button>
              <button onClick={() => post({ action: "delete", id: x.id })}>
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>
      <div role="tabpanel" id="notification-feed-panel" aria-labelledby="notification-feed-tab" hidden={noticeTab !== 0}>
      <div className="notice-intro"><p>Your triggered price alerts and market reviews, newest first.</p><PushButton /></div>
      {!visibleAlerts.length && <div className="notice-empty"><Bell/><h3>You're all caught up</h3><p>When an alert condition is met, its update will appear here. Manage what you follow in Alert Rules.</p></div>}
      {visibleAlerts
        .slice(0, alerts ? 100 : 5)
        .map((x: any) => (
          <article key={x.id}>
            <Link href={"/markets/" + x.symbol}>
              {x.read ? "" : "● "}
              {x.symbol} · {hide ? "Market update" : x.message} ·{" "}
              {time(x.created)} PHT
              {x.expires && !hide && (
                <small>
                  {fresh &&
                  now < x.expires &&
                  rows.some((r) => r.signal?.id === x.id)
                    ? "Active · " +
                      x.reason +
                      " Valid until " +
                      time(x.expires) +
                      " PHT unless invalidated."
                    : "Historical · No confirmed active signal"}
                </small>
              )}
            </Link>
            {!hide &&
              fresh &&
              now < x.expires &&
              feed.plans?.[x.id] &&
              (() => {
                const plan = feed.plans[x.id];
                if (plan.until && now >= plan.until)
                  return <p>Preview expired · Refresh Maya prices.</p>;
                return (
                  <>
                    {plan.outcome && (
                      <h3
                        className={
                          plan.loss === undefined
                            ? ""
                            : plan.loss
                              ? "red"
                              : "mint"
                        }
                      >
                        {plan.outcome}
                      </h3>
                    )}
                    <p>{plan.text}</p>
                    {plan.until && (
                      <small>
                        Valid for up to {Math.ceil((plan.until - now) / 1000)}s
                        · Verify final Maya price. Losses may exceed the model.
                      </small>
                    )}
                    <div className="tools">
                      {plan.side && (
                        <button
                          onClick={() => {
                            open("Maya quote", x.symbol);
                            setPreview(plan);
                          }}
                        >
                          Update Maya {plan.side} preview
                        </button>
                      )}
                      <Link href="/settings">Sizing limits</Link>
                    </div>
                  </>
                );
              })()}
          </article>
        ))}
      </div>
    </section>
  );
  const trades = (
    <section>
      <h2>Transactions</h2>
      {!detail && picker}
      {controls(coin)}
      <p>Opening balances have no assumed purchase date.</p>
      {log.trades
        .filter((x: any) => !detail || x.symbol === coin)
        .map((x: any) => (
          <article key={x.id}>
            {time(x.created)} · {x.action} · {x.quantity} {x.symbol} ·{" "}
            {money(x.amount)} · Realized {money(x.realized)}
          </article>
        ))}
    </section>
  );
  const sim = (
    <section>
      <h2>Investment simulator</h2>
      {picker}
      <div className="tools">
        <input
          placeholder="Additional PHP"
          type="number"
          min="0"
          value={spend}
          onChange={(e) => J(e.target.value)}
        />
        <input
          placeholder="Exit PHP per token"
          type="number"
          min="0"
          value={exit}
          onChange={(e) => X(e.target.value)}
        />
      </div>
      {fresh &&
        selected.php &&
        +spend > 0 &&
        (() => {
          const n = new D(spend)
              .div(selected.php)
              .add(selected.p?.quantity || 0),
            c =
              selected.p && selected.cost == null
                ? null
                : new D(spend).add(selected.cost || 0);
          return (
            <p>
              {num(n, 10)} tokens · Average {money(c?.div(n))} · Before fees{" "}
              {money(+exit > 0 && c ? n.mul(exit).minus(c) : null)}
            </p>
          );
        })()}
    </section>
  );
  const nav = (i: number) => {
    const Icon = icons[i];
    return (
      <Link
        key={i}
        title={titles[i]}
        className={(detail ? "markets" : page) === pages[i] ? "selected" : ""}
        href={"/" + pages[i]}
      >
        <Icon />
        <span>{titles[i]}</span>
      </Link>
    );
  };
  return (
    <ThemeProvider
      theme={createTheme({
        palette: {
          mode: light ? "light" : "dark",
          primary: { main: "#64edc6" },
        },
      })}
    >
      <Shell className={(light ? "light " : "") + (wide ? "wide" : "")}>
        <header>
          <button aria-label="Toggle sidebar" onClick={() => W(!wide)}>
            <Menu />
          </button>
          <Link className="brand" href="/dashboard">
            <img src="/brand/tidefolio-mark.png" width={44} height={44} alt="" />
            Tidefolio
          </Link>
          <nav>{[0, 2, 1, 7].map(nav)}</nav>
          <div className="tools">
            <select
              aria-label="Currency"
              value={php ? "PHP" : "USD"}
              onChange={(e) => {
                localStorage.currency = e.target.value;
                U(e.target.value === "PHP");
              }}
            >
              <option>PHP</option>
              <option>USD</option>
            </select>
            <button
              title="Privacy"
              onClick={() => {
                localStorage.private = hide ? "no" : "yes";
                H(!hide);
              }}
            >
              <Eye />
            </button>
            <button
              title="Theme"
              onClick={() => {
                localStorage.theme = light ? "dark" : "light";
                T(!light);
              }}
            >
              <Moon />
            </button>
            <Link title="Notifications" href="/alerts">
              <Bell />
              {unread || ""}
            </Link>
            <Link className="avatar" href="/settings">
              H
            </Link>
          </div>
        </header>
        <aside className="rail">{pages.map((_, i) => nav(i))}</aside>
        <main>
          {log.ownerName !== undefined && <SpokenGreeting name={log.ownerName} privateMode={hide} floating/>}
          <div className="row">
            <div>
              <h1>
                {detail ? (
                  <>
                    {logo(coin)}
                    {names[coin]} · {coin}
                  </>
                ) : home ? (
                  "My portfolio"
                ) : (
                  titles[pages.indexOf(page)]
                )}
              </h1>
              <small>
                <span className={fresh ? "mint" : "red"}>
                  ● {fresh ? "Connected" : "Waiting for feed"}
                </span>
                　{time(feed.at)} PHT · Kraken × Frankfurter{" "}
                {rate
                  ? "₱" + rate + " / USD · " + feed.date
                  : "· PHP unavailable"}{" "}
                · Charts use current FX
              </small>
            </div>
            <button
              className="on"
              hidden={page === "settings"}
              style={page === "settings" ? { display: "none" } : undefined}
              disabled={!loadedPositions && !detail && !alerts}
              onClick={() =>
                open(
                  detail || alerts ? "Alert" : "Holding",
                  detail || alerts
                    ? coin
                    : rows.find((x) => !x.p)?.symbol || coin,
                )
              }
            >
              ＋ {detail || alerts ? "Create alert" : "Add holding"}
            </button>
          </div>
          {error && (
            <button className="red" onClick={() => E("")}>
              {error} ×
            </button>
          )}
          {!hide && (home || portfolio) && summary}
          {portfolio && !hide && (
            <section>
              <h2>Portfolio performance</h2>
              <p>
                Available budget {money(log.budget)} · Realized{" "}
                {money(
                  sum(
                    log.trades
                      .filter((x: any) => x.action === "Sale")
                      .map((x: any) => x.realized),
                  ),
                )}{" "}
                · Values include changes in holdings
              </p>
              <div className="tools">
                {[1, 7, 30, 90, 180, 365, 0].map((n, i) => (
                  <button
                    key={n}
                    className={range === n ? "on" : ""}
                    onClick={() => R(n)}
                  >
                    {["24H", "7D", "30D", "3M", "6M", "1Y", "ALL"][i]}
                  </button>
                ))}
                {total?.gt(0) && (
                  <svg width="90" height="90" viewBox="-20 -20 40 40">
                    {held.map((r, i) => (
                      <a href={"/markets/" + r.symbol} key={r.symbol}>
                        <circle
                          r="15.9155"
                          fill="none"
                          stroke={
                            [
                              "#54ecc4",
                              "#7098fc",
                              "#ffba60",
                              "#ef75ab",
                              "#bb86fb",
                            ][i]
                          }
                          strokeWidth="6"
                          strokeDasharray={(100 * r.value) / +total + " 100"}
                          strokeDashoffset={
                            -held
                              .slice(0, i)
                              .reduce((n, v) => n + (100 * v.value) / +total, 0)
                          }
                        >
                          <title>
                            {r.symbol} {pct((100 * r.value) / +total)}
                          </title>
                        </circle>
                      </a>
                    ))}
                  </svg>
                )}
              </div>
              {hist.length > 1 ? (
                <Chart key={range} history={hist} rate={1} />
              ) : (
                <p>Collecting portfolio history…</p>
              )}
            </section>
          )}
          {(home || detail || page === "analysis") && chart}
          {!hide && (home || detail || portfolio) && assets}
          {(home || page === "markets" || page === "opportunities") && markets}
          {!hide && (detail || page === "transactions") && trades}
          {!hide && (detail || page === "simulator") && sim}
          {(home || alerts || detail) && notices}
          {page === "settings" &&
            !hide &&
            (log.sizing ? (
              <Strategy
                key={log.sizing.id || "defaults"}
                settings={log.sizing}
                budget={log.budget}
                assets={rows.map((r) => ({
                  symbol: r.symbol,
                  name: names[r.symbol],
                  quantity: r.p?.quantity,
                  icon: logo(r.symbol),
                }))}
                edit={() => open("Budget")}
                save={post}
                busy={busy}
                status={
                  error ||
                  (budgetSaved
                    ? "Budget saved"
                    : limitsSaved
                      ? "Limits saved"
                      : "")
                }
              />
            ) : (
              <p>Loading settings...</p>
            ))}
          {hide && <p>Privacy mode · Use the eye icon to show holdings.</p>}
        </main>
        <EntryDialog
          open={!!dialog}
          aria-labelledby="entry-title"
          onClose={() => !busy && B("")}
        >
          <form
            key={asset + dialog}
            onSubmit={submit}
            onChange={() => setReview("")}
          >
            <div className="heading">
              <div className="badge">
                {dialog === "Alert" ? <Bell /> : <Wallet />}
              </div>
              <div>
                <h2 id="entry-title">
                  {dialog === "Holding"
                    ? current
                      ? "Edit holding"
                      : "Add holding"
                    : dialog === "Alert"
                      ? "Create alert"
                      : dialog}
                </h2>
                <small>
                  {dialog === "Holding"
                    ? "Record the tokens you currently own."
                    : "Tidefolio · " + (dialog === "Budget" ? "PHP" : asset)}
                </small>
              </div>
              <button
                type="button"
                className="close"
                aria-label="Close"
                disabled={busy}
                onClick={() => B("")}
              >
                <Close fontSize="small" />
              </button>
            </div>
            {dialog !== "Budget" && (
              <div style={{ display: "grid", gap: 7 }}>
                <b id="asset-label">Asset</b>
                <Select
                  labelId="asset-label"
                  variant="standard"
                  disableUnderline
                  sx={{
                    font: "inherit",
                    color: "inherit",
                    background: "var(--field)",
                    border: "1px solid var(--edge)",
                    borderRadius: "11px",
                    "&:focus-within": { borderColor: "var(--accent)" },
                    "& .MuiSelect-select": {
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "9px 13px",
                    },
                    "& img": { width: 26, height: 26, borderRadius: "50%" },
                  }}
                  MenuProps={{
                    slotProps: {
                      paper: {
                        sx: {
                          mt: 0.5,
                          borderRadius: "12px",
                          background: light ? "#fff" : "#0d1622",
                          border: light
                            ? "1px solid #cddce6"
                            : "1px solid #304259",
                          "& .MuiMenuItem-root": {
                            gap: "10px",
                            font: '14px "Segoe UI",sans-serif',
                            padding: "10px 13px",
                          },
                          "& img": {
                            width: 26,
                            height: 26,
                            borderRadius: "50%",
                          },
                          "& .Mui-selected": {
                            color: light ? "#00755c" : "#65efca",
                            backgroundColor: "#38deb71a",
                          },
                        },
                      },
                    },
                  }}
                  value={asset}
                  onChange={(e) => {
                    setReview("");
                    setPreview(null);
                    A(e.target.value);
                  }}
                >
                  {Object.keys(names).map((s) => (
                    <MenuItem
                      key={s}
                      value={s}
                      aria-label={names[s] + " · " + s}
                    >
                      {logo(s)} {names[s]} · {s}
                    </MenuItem>
                  ))}
                </Select>
              </div>
            )}
            {dialog === "Alert" && (
              <label>
                Alert condition
                <select value={dir} onChange={(e) => G(e.target.value)}>
                  <option>Trend</option>
                  <option>Above</option>
                  <option>Below</option>
                </select>
              </label>
            )}
            {dialog === "Maya quote" && (
              <label>
                Preview side
                <select
                  name="side"
                  key={preview?.side}
                  defaultValue={preview?.side ?? "sell"}
                  onChange={(e) => setPreview({ side: e.target.value })}
                >
                  <option value="sell">Sell</option>
                  <option value="buy">Buy</option>
                </select>
              </label>
            )}
            {!["Alert", "Budget"].includes(dialog) && (
              <label>
                Token quantity
                <div className="field">
                  <input
                    required
                    name="quantity"
                    key={preview?.side}
                    inputMode="decimal"
                    placeholder="0"
                    defaultValue={
                      dialog === "Maya quote" && preview
                        ? (preview.units ?? "")
                        : ["Holding", "Maya quote"].includes(dialog)
                          ? current?.quantity
                          : ""
                    }
                  />
                  <span>{asset}</span>
                </div>
              </label>
            )}
            {dialog === "Holding" ? (
              <>
                <label>
                  Remaining cost
                  <div className="field">
                    <span>PHP</span>
                    <input
                      inputMode="decimal"
                      name="cost"
                      placeholder="0.00"
                      defaultValue={current?.remainingCost}
                    />
                  </div>
                  <small>
                    Include fees for the tokens still held. Leave blank if
                    unknown.
                  </small>
                </label>
                <label>
                  <span>
                    Maya balance <small>· Optional</small>
                  </span>
                  <div className="field">
                    <span>PHP</span>
                    <input
                      name="balance"
                      inputMode="decimal"
                      placeholder="0.00"
                      defaultValue={current?.balanceSnapshot}
                    />
                  </div>
                </label>
              </>
            ) : dialog === "Alert" ? (
              dir !== "Trend" && (
                <AlertTarget
                  key={asset + dir}
                  friction={log.sizing?.friction}
                  ready={!!loadedPositions && !!log.sizing}
                  symbol={asset}
                  position={current}
                  privateMode={hide || masked}
                  direction={dir}
                  market={
                    fresh ? rows.find((r) => r.symbol === asset) : undefined
                  }
                  rate={rate}
                />
              )
            ) : (
              <label>
                {dialog === "Budget"
                  ? "Available budget"
                  : "Amount including fees"}
                <div className="field">
                  <span>PHP</span>
                  <input
                    required
                    name="amount"
                    key={preview?.side}
                    defaultValue={
                      dialog === "Budget"
                        ? log.budget
                        : dialog === "Maya quote"
                          ? preview?.amount
                          : undefined
                    }
                    inputMode="decimal"
                    placeholder="0.00"
                  />
                </div>
                {dialog === "Budget" && (
                  <small>
                    For planning only. Saving this amount won’t move money or
                    place a trade.
                  </small>
                )}
              </label>
            )}
            {["Holding", "Maya quote"].includes(dialog) && (
              <label>
                {dialog === "Holding" ? "Balance as of" : "Observed at"} · PHT
                <input
                  name="when"
                  type="datetime-local"
                  step="1"
                  required
                  defaultValue={
                    dialog === "Holding" && current?.balanceAt
                      ? new Date(Date.parse(current.balanceAt) + 28800000)
                          .toISOString()
                          .slice(0, 19)
                      : phTime()
                  }
                />
              </label>
            )}
            {dialog === "Maya quote" && (
              <>
                <label>
                  Included fee (PHP)
                  <input name="fee" defaultValue="0" />
                </label>
                <label>
                  Expiry · PHT (optional)
                  <input type="datetime-local" step="1" name="expiry" />
                </label>
                <small>
                  Verify the final price in Maya. Previews expire after 60
                  seconds or earlier.
                </small>
              </>
            )}
            {dialog === "Purchase" && (
              <small>
                Confirming this purchase deducts the debit from your available
                budget.
              </small>
            )}
            {review && (
              <div className="review" role="status">
                {review}
              </div>
            )}
            {error && <div role="alert">{error}</div>}
            <footer>
              <button type="button" disabled={busy} onClick={() => B("")}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy
                  ? "Saving..."
                  : review
                    ? "Confirm and save"
                    : dialog === "Holding"
                      ? "Review holding"
                      : ["Purchase", "Sale"].includes(dialog)
                        ? "Review transaction"
                        : "Save"}
              </button>
            </footer>
          </form>
        </EntryDialog>
      </Shell>
    </ThemeProvider>
  );
}
