import "dotenv/config";
import { scan } from "../server/feed";
import { sendUpdates } from "../server/email";
import { deliver } from "../server/push";
async function run() {
  try {
    const feed = await scan();
    await Promise.all([deliver(feed), sendUpdates(feed)]);
  } catch {
    console.error("Market sync failed. Retrying.");
  } finally {
    setTimeout(run, 15000);
  }
}
run();
