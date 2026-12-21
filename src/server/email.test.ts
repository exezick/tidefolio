import { expect, it } from "vitest";
import { compose, describe } from "./email";
it("shows a loss separately from proceeds in both email formats",()=>{
  const feed={at:1000,rows:[{symbol:"SHIB",signal:{id:"sale",expires:50000,message:"Sell review",reason:"Support broken"}}],plans:{sale:{text:"Maya net preview ₱90",outcome:"Estimated loss ₱10",loss:true,until:9000}}} as unknown as Parameters<typeof compose>[0]
  const mail=compose(feed,"signal","sale",2000)
  for(const body of [mail.text,mail.html]){
    expect(body).toContain("Estimated loss ₱10")
    expect(body).toContain("Maya net preview ₱90")
  }
  expect(compose(feed,"signal","sale",10000).html).not.toContain("₱10")
})
it("hides expired amounts and keeps unconfirmed sizes labeled", () => {
  expect(
    describe({ text: "Maya net ₱123", until: 100 }, "SHIB", 101),
  ).not.toContain("123");
  expect(describe({ text: "Check Maya", units: "123" }, "BONK", 10)).toContain(
    "Preview quantity only · 123 BONK",
  );
  expect(describe({ text: "Check Maya", amount: "50" }, "BTC", 10)).toContain(
    "Preview budget only · ₱50",
  );
});
it("includes a matching review in both formats and rejects stale signals", () => {
  const feed = {
    at: 1000,
    rows: [
      {
        symbol: "BTC",
        signal: {
          id: "key",
          expires: 50000,
          message: "Buy review",
          reason: "Breakout",
        },
      },
    ],
    plans: { key: { text: "Buy review · ₱120", until: 9000 } },
  } as unknown as Parameters<typeof compose>[0];
  const mail = compose(feed, "signal", "key", 2000);
  expect(mail.text).toContain("₱120");
  expect(mail.html).toContain("₱120");
  expect(() => compose(feed, "signal", "key", 22000)).toThrow();
});
