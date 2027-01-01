"use client";

import { usePathname } from "next/navigation";
import { Banknote, House, Users } from "lucide-react";
import AppShell, { type NavLink } from "@/app/components/AppShell";
import { admin, useAdminSignedIn } from "@/lib/api/admin";
import AdminSignIn from "./AdminSignIn";

const LINKS: NavLink[] = [
  { href: "/admin", label: "Overview", icon: House },
  { href: "/admin/people", label: "People", icon: Users },
  { href: "/admin/payments", label: "Payments", icon: Banknote },
];

/** Shows the admin sign-in until someone is signed in, then the page they asked for. */
export default function AdminFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const signedIn = useAdminSignedIn();

  if (pathname === "/admin/set-password") return children;
  if (signedIn === undefined) return null;
  if (!signedIn) return <AdminSignIn />;
  return (
    <AppShell
      role="admin"
      links={LINKS}
      user={{ name: "Folio admin" }}
      onSignOut={admin.signOut}
    >
      {children}
    </AppShell>
  );
}
