import { bars, scan } from "@/server/feed";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  try {
    return Response.json(
      p.has("symbol")
        ? await bars(p.get("symbol")!, Number(p.get("interval")))
        : await scan(),
    );
  } catch {
    return Response.json({ error: "Market feed unavailable" }, { status: 503 });
  }
}
