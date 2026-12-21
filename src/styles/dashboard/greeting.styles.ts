import {styled} from "@mui/material/styles";
export const GreetingCard=styled("div")`
display:flex;align-items:flex-start;gap:14px;padding:18px 20px;border-radius:16px;
border:1px solid var(--line);background:linear-gradient(115deg,#39d9ad12,transparent 85%),var(--panel);
.welcome-logo{width:44px;height:44px;flex-shrink:0;display:grid;place-items:center;border-radius:13px;background:#46eac212}
.welcome-logo img{width:34px;height:34px;border-radius:0;object-fit:contain}
.welcome-content{min-width:0;flex:1}
.welcome-caption{font-size:9px;font-weight:700;letter-spacing:1.8px;color:var(--mint)}
h2{font-size:19px;line-height:1.4;margin:3px 0 4px;overflow-wrap:anywhere}
p{font-size:13px;color:var(--muted);margin:0 0 10px}
.welcome-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.welcome-actions button,.welcome-close{padding:5px;border-radius:8px;border-color:transparent;background:transparent;color:var(--muted)}
.welcome-actions button:hover,.welcome-close:hover{color:var(--mint);background:#46eac212}
.welcome-actions .welcome-play{display:flex;align-items:center;gap:6px;color:var(--mint);background:#46eac212;padding:7px 9px}
.welcome-actions small{font-size:11px}
.welcome-close{flex-shrink:0;margin:-5px -6px 0 0}
&.floating{position:fixed;right:24px;bottom:24px;width:410px;max-width:calc(100vw - 32px);z-index:1200;box-shadow:0 16px 55px #0005}
@media(max-width:600px){padding:14px;gap:10px;h2{font-size:17px}&.floating{right:16px;bottom:max(16px,env(safe-area-inset-bottom))}}
`;
