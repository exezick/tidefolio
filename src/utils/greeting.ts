export function greeting(name: string | undefined, at: number = Date.now()) {
  const local = new Date(at + 8 * 60 * 60 * 1000);
  const hour = local.getUTCHours();
  const salutation = local.getUTCMonth() === 11 && local.getUTCDate() === 25
    ? "Merry Christmas"
    : hour >= 5 && hour < 12 ? "Good morning"
    : hour >= 12 && hour < 18 ? "Good afternoon" : "Good evening";
  const owner = name?.trim();
  return salutation + ", boss" + (owner ? " " + owner : "") + "!";
}
