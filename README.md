<div align="center">

<img src="public/brand/tidefolio-mark.png" width="140" alt="Tidefolio logo">

<h1>Tidefolio</h1>

<p><strong>Your portfolio. Your market. In focus.</strong></p>
<p>A personal crypto portfolio and alert desk built for Philippine peso tracking.</p>

<p>
  <img alt="Version 4.0" src="https://img.shields.io/badge/version-4.0-5DE5C1?style=flat-square&amp;labelColor=0D1722">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-5DE5C1?style=flat-square&amp;labelColor=0D1722">
  <img alt="TypeScript" src="https://img.shields.io/badge/language-TypeScript-5DE5C1?style=flat-square&amp;labelColor=0D1722">
  <img alt="MySQL" src="https://img.shields.io/badge/database-MySQL-5DE5C1?style=flat-square&amp;labelColor=0D1722">
  <img alt="PHP currency" src="https://img.shields.io/badge/currency-PHP-5DE5C1?style=flat-square&amp;labelColor=0D1722">
</p>

<p>
  <a href="#what-tidefolio-does">Features</a> &nbsp; / &nbsp;
  <a href="#installation">Install</a> &nbsp; / &nbsp;
  <a href="#production-mode">Run</a> &nbsp; / &nbsp;
  <a href="#daily-use">User guide</a> &nbsp; / &nbsp;
  <a href="#email-delivery">Email alerts</a> &nbsp; / &nbsp;
  <a href="#troubleshooting">Help</a>
</p>

<p><strong>SHIB &nbsp; / &nbsp; BONK &nbsp; / &nbsp; PEPE &nbsp; / &nbsp; XRP &nbsp; / &nbsp; BTC</strong></p>

</div>

---

Track cryptocurrency holdings in Philippine pesos, explore interactive charts, and receive in-app price and trend alerts. Tidefolio monitors **SHIB, BONK, PEPE, XRP, and BTC**, including coins you do not own.

> **Local use only.** This version has no sign-in or API access controls. Run it on a trusted computer and restrict network access to port 3002. The eye buttons only mask the display. Tidefolio never places orders or asks for Maya credentials.

## What Tidefolio does

| Portfolio & performance | Markets & alerts | Your daily routine |
| :--- | :--- | :--- |
| **PHP accounting**<br>Track holdings, purchases, sales, costs, and estimated gains or losses. | **Live charts**<br>Explore candlesticks, indicators, and sortable market tables. | **Personal welcome**<br>Name-based greetings with browser text-to-speech. |
| **Maya records**<br>Keep reported balances and quotes separate from public market estimates. | **Notifications**<br>Price and trend reviews, with optional email and browser push. | **Your preferred view**<br>Dark/light themes, coin icons, and balance masking. |
| **Adjustable sizing**<br>Calculate review amounts from your budget and per-coin limits. | **Watch without owning**<br>Follow all five supported coins before adding a position. | **Local data**<br>Keep your portfolio records in your own MySQL database. |

Tidefolio **does not place trades or move money**. Complete trades in your trading app, then record them here. Analysis and modeled profit targets are estimates, not guarantees of returns.

## Installation

### Before you start

| Requirement | Used for |
| :--- | :--- |
| **Node.js 22 + npm** | Web app, dependencies, and monitoring worker |
| **MySQL 8** | Holdings, quotes, settings, and notification records |
| **Git** | Cloning and updating the repository |
| **Internet access** | Market data and optional notification delivery |

The commands below work in Windows Git Bash. Run them from the folder containing `package.json` after cloning or downloading the repository.

### 1. Download and install dependencies

Clone the repository or download and extract its ZIP:

```bash
git clone https://github.com/exezick/tidefolio.git
cd tidefolio
```

```bash
node --version
npm ci
cp -n .env.example .env
```

Wait for installation to finish before starting the app. The copy command preserves an existing `.env`.

In PowerShell, use this instead of `cp -n`:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

### 2. Connect MySQL

Start MySQL. In phpMyAdmin, choose **New**, enter `tidefolio`, and click **Create**. You can also run this in the SQL tab.

```sql
CREATE DATABASE IF NOT EXISTS tidefolio CHARACTER SET utf8mb4;
```

Edit `.env` with a MySQL account that can create and modify tables in this database. Replace the username, password, host, and port as needed. URL-encode special characters in the credentials.

```dotenv
DATABASE_URL="mysql://USERNAME:PASSWORD@localhost:3306/tidefolio"
```

For a local MySQL account named `root` with no password, use `mysql://root@localhost:3306/tidefolio`. phpMyAdmin is the database administration interface; MySQL itself must be running.

Set `OWNER_NAME="Your name"` in `.env` for personalized greetings and emails. Restart the app and worker after changing it.

Keep `.env` private. The repository includes only the configuration template. Your holdings and alerts live in MySQL. To move them to another computer, privately export the database in phpMyAdmin and import it on the new machine.

### 3. Create tables

**Fresh database** — run the following once. Prisma creates `Position`, `MayaQuote`, `MarketQuote`, and `Monitor`.

```bash
npx prisma db push
npx prisma generate
```

**Existing installation** — back up your database first. If you already have all four tables, run only `npx prisma generate`. If the only missing table is `Monitor`, use the additive script below. The SQL file adds monitoring to the original three tables and cannot initialize a blank database by itself.

```bash
npx prisma db execute --schema prisma/schema.prisma --file prisma/migrations/20261221_monitor/migration.sql
npx prisma generate
```

### 4. Start Tidefolio

```bash
npm run dev:all
```

Open [the dashboard](http://localhost:3002/dashboard). This starts the web app and one monitoring worker. Keep the terminal open. Press **Ctrl+C** to stop both. For later sessions, start MySQL and run the same command.

### Production mode

Stop the development server before starting production on the same port:

```bash
npm run build
npm start -- --hostname 127.0.0.1
```

In a second terminal:

```bash
npm run worker:start
```

Open **http://localhost:3002/dashboard**. Keep MySQL and both processes running. Rebuild after changing application code. Keep development dependencies installed because the worker uses `tsx`.

### Run automatically with PM2

PM2 manages the web server and notification worker as separate processes. After installing dependencies and building the app, stop any manually started Tidefolio processes and run:

```bash
npm run pm2:start
npm run pm2:status
```

The launcher starts one **tidefolio-web** and one **tidefolio-worker**, saves the PM2 process list, and opens the dashboard when the database-backed app responds. You can close the terminal and VS Code; PM2 keeps both processes running and restarts them after a crash.

| Command | Purpose |
| :--- | :--- |
| `npm run pm2:status` | Check both processes |
| `npm run pm2:logs` | View logs; Ctrl+C stops viewing, not the app |
| `npm run pm2:restart` | Restart after configuration changes |
| `npm run pm2:stop` | Stop both processes |
| `npm run pm2:start` | Start again without duplicating running processes |

On PowerShell systems that block npm.ps1, use **npm.cmd** instead of npm. PM2 log files are stored in your user profile's `.pm2` folder. Keep those files private.

### Windows sign-in startup

Create a Windows Task Scheduler task to run PM2 after signing in:

1. Choose **Create Task**, name it **Tidefolio**, and select **Run only when user is logged on**.
2. Add only an **At log on** trigger for your account. Remove old timed triggers and leave **Repeat task every** disabled. PM2 keeps the processes running after the launcher exits; a recurring task would unnecessarily reopen the launcher and dashboard.
3. Add a **Start a program** action. Set Program to `C:\Windows\System32\wscript.exe`. Set Arguments to `//B //NoLogo "FULL-PROJECT-PATH\scripts\windows-start-hidden.vbs" "FULL-PATH-TO-NODE.EXE"`. Replace both paths; find Node with `node -p "process.execPath"`. Set **Start in** to the project folder. This wrapper starts Node without a PowerShell or command-prompt window.
4. Choose **Do not start a new instance**, and allow the task to run on battery if desired.
5. Configure MySQL to start automatically, then run the task to verify it.

Replace an existing Tidefolio startup action rather than creating a second launcher. Do not run the legacy `scripts/windows-start.cjs` alongside PM2. Cloning the repository does not install this task or a MySQL service. Use the same Windows account for PM2 commands and the scheduled task.

This starts after **Windows sign-in**, not while the PC is powered off or asleep. To disable automatic operation, disable the task and run `npm run pm2:stop`. For app updates, stop the PM2 apps, run `npm run build`, then `npm run pm2:start`. [PM2 startup documentation](https://pm2.keymetrics.io/docs/usage/startup/) explains persistence and platform differences.

## Daily use

1. **Watch markets** — open **Live Markets** to follow all five coins without entering holdings. Select a row to open its chart. Use the interval buttons, chart type, and **Indicators** menu to change the view.
2. **Add a holding** — choose **Add holding**, pick a coin, and enter the exact tokens you hold. Enter the PHP cost of those remaining tokens including acquisition fees. Leave cost blank if unknown. Optionally enter the Maya balance and its observation time in Philippine time. Review and confirm.
3. **Record changes** — use **Edit holding** to correct an existing balance. Use **Purchase** or **Sale** for a completed trade. Enter the token quantity and final PHP debit or proceeds including fees once. Trades use the time you record them. Avoid recording a purchase already included in an opening balance.
4. **Review performance** — open **My Assets** for allocation, history, and gains. The chart starts with the first complete valuation and includes changes in token quantities. Today's change uses the first reading of the Manila day and is withheld when tracked quantities change.
5. **Explore scenarios** — use **Investment Simulator** to test an additional purchase and exit price before fees. It does not change your holdings.
6. **Control visibility** — either eye on the first two summary cards masks both totals. The header eye hides broader portfolio details. Use the header currency selector for market prices. Portfolio accounting stays in PHP.

### Greetings and voice

The bottom-right welcome uses `OWNER_NAME`, Manila time, and a Christmas greeting on December 25. You can close it. Dismissal and successful automatic speech are remembered for the day in that browser tab.

Browser TTS prefers a recognized English female voice from those installed on your system. It attempts to speak automatically. If autoplay is blocked, click the page or press a key. **Play greeting** replays it; **Mute greetings** saves your preference in that browser. Available voices and audio depend on your browser and operating system. Privacy mode hides your name in the greeting.

### Understanding prices

| Display | Meaning |
| --- | --- |
| Live Market Estimate | Kraken USD spot price × Frankfurter daily USD/PHP rate × tokens held. Estimates can differ from Maya. |
| Last Maya Balance | Manually recorded balance at the displayed time. Update it through **Edit holding**. |
| Maya sell preview | Choose **Update Maya quote**, select sell, and enter the units, net proceeds, observation time, and optional expiry. Only a matching full holding qualifies. The preview expires after 60 seconds or earlier if Maya specifies. |

Quote fees are informational when already included in the final amount. Saving a preview leaves holdings unchanged. Verify the final price in Maya. Market percentage changes use USD hourly closes. Historical PHP candles use the current conversion rate.

## Alerts

Use **Settings → Per-coin limits** to enter a buy percentage of available PHP budget or a sell percentage of held tokens. Check the calculated amounts and click **Save limits**. Clear either field to inherit that global percentage, or use **Reset to Auto** for both. Zero disables sizing for that side while trend alerts continue. Each cap is calculated independently and recalculates when the saved budget or holdings change.

**Global limits** default to a 50% reserve, 5% buy cap and 0.5% modeled loss allowance per buy. Stress assumes at least 10% decline plus 3% round-trip costs. Sell reviews use 10% of held units. These assumptions are adjustable and do not guarantee a maximum loss.

Open an active trend alert for its Maya preview form. Enter actual preview figures without confirming a trade. Buy sizing requires fresh full-position sell previews for all held assets, no pending downside review and a matching buy preview. The first matching candidate in watchlist processing order takes priority. In-app figures expire with the quotes. Browser previews remain discreet. Recording a purchase reduces the budget automatically. Confirm available proceeds manually after sales.

1. Open **Live Markets** and select the bell beside a coin.
2. Choose **Trend**, **Above**, or **Below**. For a price threshold, enter the target PHP price per token.
3. Save and open **Notifications** to check the rule. You can pause, resume, remove, or mark notifications as read.

A price rule can trigger immediately if the first observation meets the threshold. It rearms once the condition clears. Trend reviews use completed 4-hour candles and the preceding 20 bars.

- **Buy review** requires a close above the previous high, at least 1.5 times average volume, a daily close above the 50-day average, and a current price still above the breakout.
- **Sell review** requires an owned coin, a close below the previous low, and a current price still below it.
- **Wait** means no confirmed setup. **Warming up** means the app lacks sufficient fresh, continuous data.

The experimental score counts five overlapping factors and does not predict the probability of a profit. Alerts appear **inside Tidefolio**. For optional Web Push, open **Notifications → Enable browser alerts** on localhost or HTTPS and allow notifications on each device. This requires a supported browser and access to its push service. Previews are discreet. Open the inbox to see whether a review is still active. New trend reviews are eligible once per coin, direction and confirmed 4-hour candle. PHP threshold alerts stay in the inbox.

Keep the worker, MySQL and web app running. The worker checks roughly every 15 seconds while the computer is awake and online. In-app alerts continue when the tab closes. Browser delivery depends on browser and OS background settings. Keep database backups private because they include subscription details and local push keys.

## Email delivery

Copy the optional mail fields from `.env.example` into your local `.env`. Use a Gmail app password, port 587 with STARTTLS, and a single private recipient. Restart the worker after changing credentials. Leave the mail credentials blank to disable email. Never commit credentials.

The worker emails each active trend setup once per direction, asset and 4-hour candle, plus a daily summary at 08:00 Manila time or the first successful scan afterward that day. The PC must be awake, online and running the worker. Email amounts reflect the snapshot at send time. Check the latest review and Maya preview before acting. The dashboard link works on the host PC. The Monitor table stores email submission status without message bodies.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev:all` | Start development server and worker together |
| `npm run dev` | Start the web app only on port 3002 |
| `npm run worker:start` | Start one worker separately if needed |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run Vitest tests |
| `npm run build` | Create a production build |
| `npm start` | Serve the built app locally on port 3002 |

For production, follow [Production mode](#production-mode). Run only one monitoring worker.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Next.js command missing or npm reports ENOTEMPTY | Stop running installs and Tidefolio processes. Run `npm ci` once and wait for completion. |
| Prisma cannot connect or tables are missing | Confirm MySQL is running, check `DATABASE_URL`, and follow the matching database setup above. |
| Windows reports EPERM during Prisma generation | Stop the web app and worker before running `npx prisma generate` again. |
| No PHP estimates | Check the internet connection and FX date. Missing or stale rates can prevent conversion. |
| No alerts while the browser is closed | Check that one worker is running, the computer is awake, and the rule is enabled. |

## Publishing on GitHub

GitHub displays this `README.md` on the repository homepage. Include the source, `public/` assets, Prisma schema/migrations, scripts, `package.json`, `package-lock.json`, and `.env.example`.

The included `.gitignore` excludes credentials, dependencies, builds, logs, and database exports. Inspect `git status` and your staged files before committing. Never publish your actual `.env`, SMTP app password, or personal database backups. Ignoring a file does not remove it from existing commits; replace credentials if they were published.

A fresh installation uses its own database; your personal holdings are not bundled with the app. GitHub hosts the source. GitHub Pages cannot run this Next.js server, MySQL database, or monitoring worker.

Suggested repository **About** description:

> Personal PHP crypto portfolio tracker with live charts, Maya balance records, configurable alerts, email updates, and browser voice greetings.

## Built with

Next.js App Router, TypeScript, Material UI, Prisma, MySQL, Decimal.js, and a Node.js worker. Market data comes from [Kraken](https://www.kraken.com/) and [Frankfurter](https://frankfurter.dev/). Interactive charts use [TradingView Lightweight Charts™](https://www.tradingview.com/) under Apache 2.0.

# tidefolio
