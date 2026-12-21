import Dashboard from "@/components/dashboard/Dashboard";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (
    ![
      "markets",
      "portfolio",
      "analysis",
      "opportunities",
      "transactions",
      "simulator",
      "alerts",
      "settings",
    ].includes(section)
  )
    notFound();
  return <Dashboard page={section} />;
}
