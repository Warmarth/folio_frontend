"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { logout } from "@/lib/api/serverRequests";
import { Avatar, Logo } from "./ui";

export type NavLink = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

type ShellUser = { name?: string; email?: string; image_url?: string };

/** The frame around every signed-in page, for learners and mentors. */
export default function AppShell({
  role,
  links,
  user,
  actions,
  children,
}: {
  role: "learner" | "mentor";
  links: NavLink[];
  user: ShellUser;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const home = role === "mentor" ? "/mentor/dashboard" : "/dashboard";

  // The most specific link that matches the page we are on.
  const current = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="min-h-screen lg:pl-60">
      <aside
        id="menu"
        className={`fixed inset-y-0 left-0 z-50 w-64 flex-col overflow-y-auto p-4 text-white lg:flex lg:w-60 ${
          role === "mentor" ? "bg-mentor" : "bg-learner"
        } ${open ? "flex" : "hidden"}`}
      >
        <div className="flex items-start justify-between px-2 pt-1">
          <Link href={home} onClick={() => setOpen(false)}>
            <Logo onDark />
            <span className="block text-sm text-white/70">
              {role === "mentor" ? "Mentor" : "Learner"}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="p-2 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav aria-label="Main" className="mt-8 space-y-1">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={current === href ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium transition-colors focus-visible:outline-marker ${
                current === href
                  ? "bg-white text-ink"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-8">
          <div className="flex items-center gap-3 border-t border-white/15 px-2 pt-4">
            <Avatar name={user.name || user.email} src={user.image_url} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user.name || "No profile yet"}
              </p>
              <p className="truncate text-xs text-white/70">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/login");
            }}
            className="mt-3 flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-marker"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
        />
      )}

      <header
        className={`sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-line bg-surface px-4 sm:px-8 ${
          actions ? "" : "lg:hidden"
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="menu"
          className="-ml-2 p-2 lg:hidden"
        >
          <Menu size={22} />
        </button>
        <Link href={home} className="lg:hidden">
          <Logo />
        </Link>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
