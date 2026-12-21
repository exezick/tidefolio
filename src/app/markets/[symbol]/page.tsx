import Dashboard from "@/components/dashboard/Dashboard";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params;
  if (!["SHIB", "BONK", "PEPE", "XRP", "BTC"].includes(symbol)) notFound();
  return <Dashboard detail={symbol} />;
}
