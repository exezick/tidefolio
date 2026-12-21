"use client";
import { useState, useEffect, useRef } from "react";
import {
  createChart,
  AreaSeries,
  LineSeries,
  CandlestickSeries,
  HistogramSeries,
  createSeriesMarkers,
} from "lightweight-charts";
import { EMA, RSI, MACD, BollingerBands } from "technicalindicators";
import Fullscreen from "@mui/icons-material/Fullscreen";
const green = "#62efc8",
  red = "#ff737c";
export default function Chart({
  symbol,
  rate,
  price,
  history,
  levels = [],
  trades = [],
}: any) {
  const [interval, set] = useState(60),
    [type, style] = useState(history ? "Area" : "Candles"),
    [flags, toggle] = useState(["Volume"]),
    [data, load] = useState<any>(null),
    [tip, show] = useState("");
  const host = useRef<HTMLDivElement>(null),
    api = useRef<any>(null);
  const key = symbol + "-" + interval;
  useEffect(() => {
    if (history) return;
    let alive = true;
    async function pull() {
      try {
        const r = await fetch(
          "/api/markets?symbol=" + symbol + "&interval=" + interval,
        );
        if (!r.ok) throw Error();
        const rows = await r.json();
        if (alive) load({ key, rows });
      } catch {
        if (alive) load({ key, rows: [] });
      }
    }
    pull();
    const timer = setInterval(pull, 45000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [key, !!history]);
  const rows = history || (data?.key === key ? data.rows : null);
  const ready = !!rows?.length && !!rate;
  useEffect(() => {
    if (!ready || !host.current) return;
    const el = host.current;
    const chart = createChart(el, {
      layout: { background: { color: "transparent" }, textColor: "#92a6bb" },
      grid: {
        vertLines: { color: "#8297bb21" },
        horzLines: { color: "#8297bb21" },
      },
      timeScale: { timeVisible: true },
      localization: {
        timeFormatter: (t: any) =>
          new Date(t * 1000).toLocaleString("en-PH", { timeZone: "UTC" }),
      },
    });
    const main: any = chart.addSeries(
      type === "Area"
        ? AreaSeries
        : type === "Line"
          ? LineSeries
          : (CandlestickSeries as any),
      {
        upColor: green,
        downColor: red,
        wickUpColor: green,
        wickDownColor: red,
        borderVisible: false,
        color: green,
        lineColor: green,
        topColor: "#40edb644",
        bottomColor: "#40edb600",
        priceFormat: {
          type: "price",
          precision:
            history || symbol === "BTC" ? 2 : symbol === "XRP" ? 5 : 10,
          minMove:
            history || symbol === "BTC"
              ? 0.01
              : symbol === "XRP"
                ? 1e-5
                : 1e-10,
        },
      } as any,
    );
    const vol =
      flags.includes("Volume") && !history
        ? chart.addSeries(HistogramSeries, {
            priceScaleId: "volume",
            priceFormat: { type: "volume" },
            lastValueVisible: false,
            priceLineVisible: false,
          })
        : null;
    vol?.priceScale().applyOptions({ scaleMargins: { top: 0.83, bottom: 0 } });
    const lines = new Map<string, any>();
    let last = 0;
    api.current = (rows: any[], price: any) => {
      const points: any[] = rows.map((r: any) =>
        history
          ? { time: r.time + 28800, value: +r.value }
          : {
              time: r[0] + 28800,
              open: r[1] * rate,
              high: r[2] * rate,
              low: r[3] * rate,
              close: r[4] * rate,
            },
      );
      if (
        !history &&
        price &&
        Math.floor(Date.now() / 60000 / interval) * interval * 60 ===
          rows.at(-1)[0]
      ) {
        const p = points.at(-1);
        p.close = +price;
        p.high = Math.max(p.high, p.close);
        p.low = Math.min(p.low, p.close);
      }
      const values = points.map((p: any) => p.close ?? p.value);
      const bars =
        type === "Candles"
          ? points
          : points.map((p: any, i: number) => ({
              time: p.time,
              value: values[i],
            }));
      if (!last) main.setData(bars);
      else
        bars
          .filter((p: any) => p.time >= last)
          .forEach((p: any) => main.update(p));
      last = bars.at(-1).time;
      vol?.setData(
        points.map((p: any, i: number) => ({
          time: p.time,
          value: rows[i][5],
          color: p.close >= p.open ? "#53dfb888" : "#fc657488",
        })),
      );
      function line(name: string, a: any[], pane = 0) {
        if (!lines.has(name))
          lines.set(
            name,
            chart.addSeries(
              LineSeries,
              {
                color: ["#f8c860", "#7eabff", "#da92ff"][lines.size % 3],
                lineWidth: 1,
                priceLineVisible: false,
                lastValueVisible: false,
              },
              pane,
            ),
          );
        lines
          .get(name)
          .setData(
            a
              .map((value, i) => ({
                value,
                time: points[points.length - a.length + i].time,
              }))
              .filter((p) => Number.isFinite(p.value)),
          );
      }
      for (const f of flags) {
        if (f.startsWith("EMA"))
          line(f, EMA.calculate({ values, period: +f.slice(3) }));
        if (f === "Bands") {
          const bands = BollingerBands.calculate({
            values,
            period: 20,
            stdDev: 2,
          });
          line(
            "upper",
            bands.map((v) => v.upper),
          );
          line(
            "lower",
            bands.map((v) => v.lower),
          );
        }
        if (f === "RSI") line(f, RSI.calculate({ values, period: 14 }), 1);
        if (f === "MACD") {
          const m = MACD.calculate({
            values,
            fastPeriod: 12,
            slowPeriod: 26,
            signalPeriod: 9,
            SimpleMAOscillator: false,
            SimpleMASignal: false,
          });
          line(
            f,
            m.map((x) => x.MACD),
            flags.includes("RSI") ? 2 : 1,
          );
          line(
            "signal",
            m.map((x) => x.signal),
            flags.includes("RSI") ? 2 : 1,
          );
        }
      }
    };
    api.current(rows, price);
    const priceLines: any[] = [];
    const markers = createSeriesMarkers(main, []);
    api.current = { update: api.current, main, markers, priceLines };
    chart.timeScale().fitContent();
    if (!history && rows.length > 100)
      chart
        .timeScale()
        .setVisibleLogicalRange({
          from: rows.length - 95,
          to: rows.length + 2,
        });
    chart.subscribeCrosshairMove((e) => {
      const p: any = e.seriesData.get(main);
      show(
        p
          ? new Date(+p.time * 1000)
              .toISOString()
              .slice(0, 16)
              .replace("T", " ") +
              " PHT  " +
              (p.value != null
                ? p.value.toFixed(2)
                : ["open", "high", "low", "close"]
                    .map(
                      (k) =>
                        k[0].toUpperCase() + " " + Number(p[k].toPrecision(8)),
                    )
                    .join("  "))
          : "",
      );
    });
    const observer = new ResizeObserver(() =>
      chart.resize(el.clientWidth, el.clientHeight),
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      chart.remove();
      api.current = null;
      show("");
    };
  }, [ready, key, type, flags, rate]);
  useEffect(() => {
    const a = api.current;
    if (!a) return;
    // Refresh the existing series while retaining its visible range.
    a.update(rows, price);
  }, [rows, price]);
  useEffect(() => {
    const a = api.current;
    if (!a || history) return;
    a.priceLines.forEach((l: any) => a.main.removePriceLine(l));
    a.priceLines = levels
      .filter((l: any) => l[1] > 0)
      .map(([title, price]: any) =>
        a.main.createPriceLine({
          price: +price,
          title,
          color: title === "Support" ? green : "#ecaa73",
          lineWidth: 1,
          lineStyle: 2,
        }),
      );
    a.markers.setMarkers(
      trades
        .slice()
        .reverse()
        .map((t: any) => ({
          time: Math.floor(Date.parse(t.created) / 1000) + 28800,
          position: "belowBar",
          shape: "arrowUp",
          color: green,
          text: "Buy",
        }))
        .filter((t: any) => t.time >= rows[0][0] + 28800),
    );
  }, [
    ready,
    key,
    type,
    flags,
    rate,
    JSON.stringify(levels),
    JSON.stringify(trades),
  ]);
  return (
    <div className="chart">
      <div className="tools">
        {!history && (
          <>
            <select
              aria-label="Chart type"
              value={type}
              onChange={(e) => style(e.target.value)}
            >
              {["Candles", "Area", "Line"].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            {[1, 5, 15, 60, 240, 1440, 10080].map((v, i) => (
              <button
                className={interval === v ? "on" : ""}
                key={v}
                onClick={() => set(v)}
              >
                {["1m", "5m", "15m", "1h", "4h", "1D", "1W"][i]}
              </button>
            ))}
            <details>
              <summary>Indicators</summary>
              <aside>
                {[
                  "EMA9",
                  "EMA21",
                  "EMA50",
                  "EMA200",
                  "Bands",
                  "RSI",
                  "MACD",
                  "Volume",
                ].map((f) => (
                  <label key={f}>
                    <input
                      type="checkbox"
                      checked={flags.includes(f)}
                      onChange={() =>
                        toggle(
                          flags.includes(f)
                            ? flags.filter((x) => x !== f)
                            : [...flags, f],
                        )
                      }
                    />
                    {f}
                  </label>
                ))}
              </aside>
            </details>
          </>
        )}
        <button
          aria-label="Fullscreen"
          onClick={(e) =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : e.currentTarget.closest("section")?.requestFullscreen()
          }
        >
          <Fullscreen />
        </button>
      </div>
      <small>
        {tip ||
          (history
            ? "Recorded market values · PHP"
            : "Kraken · PHT · Last candle provisional")}
      </small>
      {ready ? (
        <div className="plot" ref={host} />
      ) : (
        <p>{rows ? "Chart data unavailable" : "Loading candles…"}</p>
      )}
      <small>
        <a href="https://www.tradingview.com/">
          Lightweight Charts™ by TradingView
        </a>
      </small>
    </div>
  );
}
