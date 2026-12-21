import type { Metadata } from "next";
import React from "react";
export const metadata: Metadata = {
  title: "Tidefolio",
  description: "Private portfolio and market watch",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
