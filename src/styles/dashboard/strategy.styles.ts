import { styled } from "@mui/material/styles";
export const StrategyPanel = styled("form")`
  display: grid;
  gap: 16px;
  max-width: 1360px;
  width: 100%;
  margin: auto;
  section {
    padding: 22px;
  }
  .funds {
    display: grid;
    grid-template-columns: 1fr 2fr;
    align-items: center;
    gap: 28px;
    background:
      linear-gradient(115deg, #42e7bb12, transparent 75%), var(--panel);
  }
  .funds small {
    margin: 6px 0;
  }
  .meter {
    height: 9px;
    border-radius: 20px;
    background: var(--line);
    overflow: hidden;
    margin: 14px 0;
  }
  .meter div {
    background: var(--mint);
    height: 100%;
  }
  h2,
  .token,
  .percent {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  p {
    font-size: 14px;
    margin: 8px 0 14px;
  }
  .line {
    display: grid;
    align-items: center;
    grid-template-columns: 1.2fr 1fr 1fr 1fr 1.6fr 116px;
    gap: 12px;
    padding: 13px 0;
    border-bottom: 1px solid var(--line);
    font-size: 14px;
  }
  .line b {
    overflow-wrap: anywhere;
  }
  .captions {
    font-size: 11px;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }
  .percent {
    background: var(--bg);
    border: 1px solid var(--line);
    border-radius: 10px;
    max-width: 118px;
    gap: 0;
    color: var(--muted);
    padding-right: 10px;
  }
  .percent:focus-within {
    border-color: var(--mint);
  }
  .percent input {
    background: transparent;
    color: var(--text);
    cursor: text;
    width: 100%;
    min-width: 0;
    padding: 10px;
    border: none;
    outline: none;
    font-size: 15px;
  }
  .percent input::placeholder {
    color: var(--muted);
    opacity: 1;
  }
  .global {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
  .global label {
    background: var(--bg);
    border-radius: 12px;
    padding: 14px;
    font-size: 14px;
  }
  .global .percent {
    margin: 9px 0;
    max-width: none;
    background: var(--panel);
  }
  .actions {
    position: sticky;
    bottom: 10px;
    box-shadow: 0 8px 22px #0002;
    color: var(--muted);
    font-size: 14px;
    padding: 13px 22px;
  }
  .mobile {
    display: none;
  }
  @media (max-width: 980px) {
    .line {
      grid-template-columns: 1fr 1fr;
    }
    .captions {
      display: none;
    }
    .mobile {
      display: block;
      margin-bottom: 5px;
    }
    .token {
      grid-column: 1;
    }
    .line > button,
    .line > em {
      grid-area: 1/2;
      justify-self: end;
    }
    .global {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .funds {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    section {
      padding: 15px;
    }
  }
`;
