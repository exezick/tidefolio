import nodemailer from "nodemailer";
import {greeting} from "../utils/greeting";
import { db } from "./db";
import { save, scan } from "./feed";
import type { Plan } from "./sizing";

type Feed = Awaited<ReturnType<typeof scan>>;
const stamp = (n: number) =>
  new Date(n).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }) + " PHT";
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const mint = "#6af0cc";
const price = (x?: string | null) =>
  x
    ? "₱" +
      Number(x).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: +x < 1 ? 12 : 2,
      })
    : "PHP unavailable";

export function describe(plan: Plan | undefined, symbol: string, now: number) {
  if (!plan || (plan.until && plan.until <= now))
    return "Amount unavailable. Refresh Maya previews in Tidefolio.";
  const prefix = plan.outcome ? plan.outcome + "\n" : plan.units
    ? "Preview quantity only · " + plan.units + " " + symbol + ". "
    : plan.amount
      ? "Preview budget only · ₱" + plan.amount + ". "
      : "";
  return (
    prefix +
    plan.text +
    (plan.until ? " Amount expires by " + stamp(plan.until) + "." : "")
  );
}

export function compose(
  feed: Feed,
  mode: "setup" | "daily" | "signal",
  id = "",
  now = Date.now(),
) {
  const active = feed.rows.find((r) => r.signal?.id === id);
  if (
    mode === "signal" &&
    (!active?.signal || active.signal.expires <= now || now - feed.at > 20000)
  )
    throw Error("Inactive review");
  const title = active?.signal
    ? active.symbol + " · " + active.signal.message
    : mode === "daily"
      ? "Your morning market brief"
      : "Email alerts are connected";
  const color = active?.signal?.message === "Sell review" ? "#ff929c" : mint;
  const intro = active?.signal
    ? active.signal.reason +
      " Review ends by " +
      stamp(active.signal.expires) +
      " or sooner if the trend reverses."
    : mode === "daily"
      ? "Here is your daily snapshot of the five tracked markets."
      : "Your daily brief is scheduled for 8:00 AM Philippine time. New confirmed trend reviews arrive separately.";
  const hello = greeting(process.env.OWNER_NAME,now);
  const text = [hello,title, stamp(feed.at), intro];
  const cards = (active ? [active] : feed.rows)
    .map((r) => {
      const live = r.signal && r.signal.expires > now ? r.signal : null;
      const label =
        live?.message ??
        (!r.analysis
          ? "Warming up"
          : r.analysis.signal === "Wait"
            ? "Wait"
            : "No active alert");
      const plan = live ? feed.plans[live.id] : undefined;
      const amount = live ? describe(plan, r.symbol, now) : "";
      const headline = plan?.outcome && amount.startsWith(plan.outcome) ? plan.outcome : "";
      const change = r.changes?.[1];
      const movement =
        change == null
          ? ""
          : (change > 0 ? "+" : "") + change.toFixed(2) + "% · 24h USD";
      const quote = price(r.php);
      text.push(
        [r.symbol, label, quote, movement, amount].filter(Boolean).join(" · "),
      );
      return `<tr><td style="padding:18px 0;border-bottom:1px solid #2b3b4c">
 <table role="presentation" width="100%"><tr><td style="color:#f3f8ff;font-size:18px;font-weight:bold">${r.symbol}</td><td align="right" style="font-size:17px;color:#f3f8ff">${quote}</td></tr>
 <tr><td style="color:${label === "Sell review" ? "#ff929c" : mint};font-size:14px">${label}</td><td align="right" style="font-size:12px;color:#aec0d2">${movement}</td></tr></table>
 ${amount ? `<div style="padding:16px;background:#142937;border-radius:12px;margin-top:14px;line-height:1.65;color:#e5f5f7"><b style="color:${color}">${headline ? "If you sell" : "Amount review"}</b><br>${headline ? `<div style="font-size:21px;font-weight:bold;color:${plan?.loss===undefined?"#edf6ff":plan.loss?"#ff929c":mint}">${esc(headline)}</div>` : ""}${esc(amount.slice(headline.length))}</div>` : ""}</td></tr>`;
    })
    .join("");
  const footer =
    "Kraken spot · Frankfurter FX " +
    (feed.date || "unavailable") +
    ". Public PHP prices are estimates. A sell review can occur at a loss. Check the active signal and final Maya price before deciding. No trade was placed.";
  const url =
    "http://localhost:3002/" + (active ? "markets/" + active.symbol : "alerts");
  text.push(footer, "Open on your Tidefolio PC: " + url);
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#060c14;font:15px Arial,sans-serif;color:#edf6ff">
 <div style="display:none;max-height:0;overflow:hidden">Tidefolio · Private market update</div>
 <table role="presentation" width="100%" bgcolor="#060c14"><tr><td align="center" style="padding:28px 12px">
 <table role="presentation" width="100%" cellspacing="0" style="max-width:580px;border:1px solid #2b3b4c;border-radius:20px;background:#0e1926"><tr><td style="padding:26px">
 <div style="font-size:22px;font-weight:bold;color:${mint}">Tidefolio</div>
 <p style="font-size:12px;letter-spacing:1px;color:#adc1d4">${mode === "signal" ? "4H TREND ALERT" : "MARKET UPDATE"} &nbsp; · &nbsp; ${stamp(feed.at)}</p>
 <p style="font-size:18px;color:#edf6ff">${esc(hello)}</p>
 <h1 style="font-size:27px;line-height:1.2;color:${color};margin:24px 0 10px">${title}</h1><p style="line-height:1.6;color:#c4d3e2">${esc(intro)}</p>
 <table role="presentation" width="100%" cellspacing="0">${cards}</table>
 <p style="margin:28px 0 12px"><a href="${url}" style="display:inline-block;padding:14px 22px;border-radius:10px;color:#05251e;background:${mint};font-weight:bold;text-decoration:none">Open Tidefolio &rarr;</a></p>
 <div style="font-size:12px;color:#9eb4c9;line-height:1.6">Open on your Tidefolio PC.<br><br>${esc(footer)}</div></td></tr></table></td></tr></table></body></html>`;
  return { subject: "Tidefolio | " + title, text: text.join("\n\n"), html };
}

const env = process.env;
export async function sendUpdates(feed: Feed, setup = false) {
  const {
    MAIL_USERNAME: user,
    MAIL_PASSWORD: pass,
    MAIL_TO_ADDRESS: to,
    MAIL_HOST: host,
  } = env;
  if (!user || !pass || !to || !host) {
    if (setup) throw Error("SMTP not configured");
    return;
  }
  const smtp = nodemailer.createTransport({
    host,
    port: Number(env.MAIL_PORT || 587),
    secure: env.MAIL_PORT === "465",
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });
  const name =
    env.MAIL_FROM_NAME?.replace("${APP_NAME}", env.APP_NAME || "Tidefolio") ||
    "Tidefolio";
  async function send(
    id: string,
    mode: "setup" | "daily" | "signal",
    symbol = "ALL",
  ) {
    const key = "mail-" + id;
    if (
      mode === "signal" &&
      (Date.now() - feed.at > 20000 ||
        !feed.rows.some(
          (r) => r.signal?.id === id && r.signal.expires > Date.now(),
        ))
    )
      return;
    if (!(await save(key, "email", symbol, { status: "pending" }))) return;
    let status = "sent";
    try {
      await smtp.sendMail({
        from: { name, address: env.MAIL_FROM_ADDRESS || user },
        to: { address: to, name: "" },
        ...compose(feed, mode, id),
      });
    } catch (e: any) {
      status = "failed";
      console.error(
        "Email delivery failed",
        e.code || "SMTP",
        e.responseCode || "",
      );
      if (setup) throw Error("Setup email failed");
    } finally {
      await db.$executeRaw`UPDATE Monitor SET payload=${JSON.stringify({ status })} WHERE id=${key}`;
    }
  }
  if (setup) return send("setup-" + crypto.randomUUID(), "setup");
  const local = new Date(Date.now() + 28800000);
  const jobs = feed.rows.flatMap((r) =>
    r.signal ? [send(r.signal.id, "signal", r.symbol)] : [],
  );
  if (local.getUTCHours() >= 8)
    jobs.push(send(local.toISOString().slice(0, 10), "daily"));
  await Promise.all(jobs);
}
