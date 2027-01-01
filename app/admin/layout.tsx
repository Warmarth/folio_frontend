import type { Metadata } from "next";
import AdminFrame from "./AdminFrame";

export const metadata: Metadata = {
  title: "Folio admin",
  robots: { index: false, follow: false }, // keep it out of search engines
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminFrame>{children}</AdminFrame>;
}
