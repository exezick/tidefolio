import { styled } from "@mui/material/styles";
export const Shell = styled("div")`
  --bg: #050911;
  --panel: #0c141f;
  --line: #29394b;
  --text: #f4f7fc;
  --muted: #a1b1c6;
  --mint: #63efcb;
  --rail: 68px;
  .notice-tabs {
    margin-top: 16px;
    border-bottom: 1px solid var(--line);
    .MuiTab-root { color: var(--muted); text-transform: none; font-weight: 600; min-height: 56px; padding: 12px 18px; }
    .Mui-selected { color: var(--mint); background: #4ff1c40a; }
    .MuiTabs-indicator { background: var(--mint); height: 3px; border-radius: 3px 3px 0 0; }
  }
  .notice-intro { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding: 16px 0; }
  .notice-intro p { margin: 0; color: var(--muted); }
  .notice-empty { padding: 40px 16px; text-align: center; color: var(--muted); }
  .notice-empty svg { color: var(--mint); font-size: 32px; }
  .notice-empty h3 { color: var(--text); }
  &.light {
    --bg: #eff5f8;
    --panel: white;
    --line: #c7d5df;
    --text: #15263a;
    --muted: #546882;
    --mint: #00755c;
    color-scheme: light;
  }
  color-scheme: dark;
  color: var(--text);
  background: var(--bg);
  min-height: 100vh;
  font:
    15px/1.45 "Segoe UI",
    sans-serif;
  font-variant-numeric: tabular-nums;
  * {
    box-sizing: border-box;
  }
  a,
  button,
  select,
  input,
  summary {
    color: inherit;
    text-decoration: none;
    font: inherit;
    cursor: pointer;
  }
  button,
  select,
  input,
  nav a,
  .rail a,
  .avatar {
    border-radius: 10px;
    padding: 8px 12px;
    background: transparent;
    border: 1px solid transparent;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  select,
  input,
  button {
    border-color: var(--line);
    background: var(--panel);
    font-size: 13px;
  }
  a:hover,
  button:hover,
  .selected,
  .market:hover {
    background: #4ff1c414;
    color: var(--mint);
    border-color: #57dcbe52;
  }
  header,
  .row,
  .tools,
  nav,
  .brand,
  h1,
  .market a,
  small,
  .asset {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  header,
  .row {
    justify-content: space-between;
    flex-wrap: wrap;
  }
  header {
    min-height: 68px;
    padding: 10px 2%;
    border-bottom: 1px solid var(--line);
  }
  header button {
    border: 0;
    background: none;
    padding: 6px;
  }
  .brand img {
    width: 44px;
    height: 44px;
    border-radius: 0;
    object-fit: contain;
  }
  .brand {
    font-size: 25px;
    letter-spacing: -1px;
    font-weight: 750;
    margin-right: auto;
  }
  nav {
    margin-right: auto;
  }
  .avatar {
    background: #1b483e;
    color: white;
    border-radius: 50%;
  }
  .rail {
    position: fixed;
    top: 80px;
    bottom: 0;
    left: 0;
    background: var(--bg);
    width: var(--rail);
    overflow: auto;
    padding: 8px;
    z-index: 5;
  }
  .rail a {
    display: flex;
    margin-bottom: 9px;
  }
  .rail span {
    display: none;
  }
  &.wide {
    --rail: 225px;
  }
  &.wide .rail span {
    display: block;
  }
  main {
    margin-left: var(--rail);
    padding: 23px 2%;
    display: grid;
    gap: 18px;
    grid-template-columns: minmax(0, 1fr);
  }
  section,
  details aside {
    background: linear-gradient(120deg, #6289ad06, transparent), var(--panel);
    border: 1px solid var(--line);
    padding: 18px;
    border-radius: 17px;
    min-width: 0;
  }
  h1,
  h2,
  h3 {
    margin: 0 0 8px;
    letter-spacing: -0.6px;
    line-height: 1.2;
  }
  h1 {
    font-size: 32px;
  }
  h2 {
    font-size: 23px;
  }
  h3 {
    font-size: 18px;
  }
  small,
  p,
  .head {
    color: var(--muted);
  }
  small,
  .head {
    font-size: 12px;
  }
  .head {
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }
  .mint,
  em {
    color: var(--mint);
  }
  .red {
    color: #ff7884;
  }
  .light .red {
    color: #b42340;
  }
  em {
    font-size: 12px;
    font-style: normal;
    background: #3beec416;
    border: 1px solid #47edbb44;
    border-radius: 16px;
    padding: 4px 9px;
    width: fit-content;
  }
  .stats,
  .split,
  .pairs {
    display: grid;
    gap: 15px;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .stats section {
    position: relative;
  }
  .stats .mask-totals {
    margin: -5px -5px -5px auto;
    padding: 6px;
    background: transparent;
    border: 0;
    color: var(--muted);
  }
  .stats .mask-totals:hover,
  .stats .mask-totals:focus-visible {
    color: var(--mint);
    background: #4ff1c414;
  }
  .stats .spark {
    position: absolute;
    right: 6%;
    bottom: 6%;
    width: 26%;
    height: 26%;
  }
  strong {
    display: block;
    font-size: clamp(21px, 2vw, 32px);
    letter-spacing: -1px;
    margin: 4px 0;
    animation: fade 0.5s;
  }
  .split {
    grid-template-columns: minmax(0, 7fr) minmax(310px, 3fr);
  }
  .pairs {
    grid-template-columns: 1fr 1fr;
    font-weight: 600;
    margin: 18px 0;
  }
  .tools {
    gap: 6px;
    flex-wrap: wrap;
    margin: 5px 0 12px;
  }
  header .tools {
    margin: 0;
  }
  .tools a {
    font-size: 13px;
    color: var(--mint);
  }
  .on {
    background: #66f5cf;
    color: #051b18;
    font-weight: 700;
  }
  .row > .on {
    padding: 11px 18px;
    font-size: 15px;
  }
  img {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    object-fit: cover;
  }
  .tools img {
    width: 21px;
    height: 21px;
  }
  .chart {
    margin-top: 12px;
  }
  .plot {
    height: 340px;
    animation: fade 0.65s;
  }
  section:fullscreen {
    overflow: auto;
  }
  section:fullscreen .plot {
    height: 65vh;
  }
  details {
    position: relative;
  }
  details aside {
    position: absolute;
    z-index: 9;
    display: grid;
    min-width: 150px;
    right: 0;
  }
  summary {
    font-size: 14px;
  }
  article,
  .market {
    padding: 12px 6px;
    border-top: 1px solid var(--line);
  }
  .asset {
    display: grid;
    grid-template-columns: auto 1.4fr 1fr 1fr 1fr auto;
    font-weight: 600;
  }
  .asset small,
  .market small {
    font-weight: 400;
  }
  .spark {
    width: 100%;
    max-width: 170px;
    animation: fade 0.7s;
  }
  .scroll {
    overflow: auto;
  }
  .market {
    position: relative;
    display: grid;
    grid-template-columns: 1.7fr 1.15fr repeat(
        3,
        0.6fr
      ) 1.15fr 1.15fr 0.85fr 1fr 46px;
    gap: 10px;
    min-width: 1190px;
    align-items: center;
    font-size: 14px;
    font-weight: 600;
  }
  .market a:after {
    content: "";
    position: absolute;
    inset: 0;
  }
  .market button {
    position: relative;
    border: 0;
    background: transparent;
  }
  .market.head button {
    padding: 5px 0;
    gap: 5px;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
  }
  .market.head button:hover, .market.head button.mint {
    color: var(--mint);
  }
  .market.head button span { font-size: 14px; }
  .head {
    font-size: 11px;
    border: 0;
  }
  @keyframes fade {
    from {
      opacity: 0.4;
      transform: translateY(3px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    * {
      animation: none !important;
    }
  }
  @media (max-width: 1100px) {
    nav {
      display: none;
    }
    .stats {
      grid-template-columns: 1fr 1fr;
    }
    .split {
      grid-template-columns: 100%;
    }
  }
  @media (max-width: 720px) {
    --rail: 0px;
    .rail {
      display: none;
    }
    &.wide .rail {
      display: block;
      top: 0;
      padding-top: 75px;
    }
    &.wide main {
      margin: 0;
    }
    header {
      position: relative;
      z-index: 6;
      background: var(--bg);
    }
    main {
      padding: 14px;
      gap: 12px;
    }
    section {
      padding: 12px;
    }
    .asset {
      grid-template-columns: auto 1fr 1fr;
    }
    .asset > svg,
    .asset > div:nth-child(4),
    .stats .spark {
      display: none;
    }
    .stats {
      gap: 8px;
    }
    strong {
      font-size: 19px;
    }
    small {
      font-size: 11px;
    }
    .tools button {
      padding: 6px;
    }
    .plot {
      height: 295px;
    }
    .brand {
      font-size: 21px;
    }
    h1 {
      font-size: 26px;
    }
  }
`;
