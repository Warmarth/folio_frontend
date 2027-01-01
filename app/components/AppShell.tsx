"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { logout } from "@/lib/api/serverRequests";
import InstallButton from "./InstallButton";
import { Avatar, Logo } from "./ui";

export type NavLink = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
};

type ShellUser = { name?: string; email?: string; image_url?: string };

const ROLES = {
  learner: { label: "Learner", home: "/dashboard", panel: "bg-learner" },
  mentor: { label: "Mentor", home: "/mentor/dashboard", panel: "bg-mentor" },
  admin: { label: "Admin", home: "/admin", panel: "bg-admin" },
};

const MENU_KEY = "folio-menu";
const listeners = new Set<() => void>();
let small: boolean | undefined; // read from the browser once, then kept here

function isSmall() {
  if (small === undefined) {
    try {
      small = localStorage.getItem(MENU_KEY) === "small";
    } catch {
      small = false;
    }
  }
  return small;
}

function setSmall(next: boolean) {
  small = next;
  try {
    localStorage.setItem(MENU_KEY, next ? "small" : "full");
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The frame around every signed-in page. */
export default function AppShell({
  role,
  links,
  user,
  actions,
  onSignOut,
  children,
}: {
  role: keyof typeof ROLES;
  links: NavLink[];
  user: ShellUser;
  actions?: React.ReactNode;
  onSignOut?: () => void; // instead of the usual one
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Wide screens only: icons without their names. Phones always get the full menu.
  const mini = useSyncExternalStore(subscribe, isSmall, () => false);
  const label = mini ? "lg:sr-only" : "";
  const row = mini ? "lg:justify-center lg:px-0" : "";
  // Pages with a code editor use all the room there is.
  const hasEditor = /\/(playground|web|exercises\/.+|create_exercise)$/.test(
    pathname,
  );
  const { home, panel, label: roleName } = ROLES[role];

  // The most specific link that matches the page we are on.
  const current = links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className={`min-h-screen ${mini ? "lg:pl-18" : "lg:pl-60"}`}>
      <aside
        id="menu"
        className={`fixed inset-y-0 left-0 z-50 w-64 flex-col overflow-y-auto p-4 text-white lg:flex ${
          mini ? "lg:w-18 lg:px-3" : "lg:w-60"
        } ${panel} ${open ? "flex" : "hidden"}`}
      >
        <div className={`flex items-start justify-between px-2 pt-1 ${row}`}>
          <Link
            href={home}
            onClick={() => setOpen(false)}
            className={mini ? "lg:hidden" : ""}
          >
            <Logo onDark />
            <span className="block text-sm text-white/70">{roleName}</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            className="p-2 lg:hidden"
          >
            <X size={20} />
          </button>
          <button
            type="button"
            onClick={() => setSmall(!mini)}
            aria-label={mini ? "Show menu names" : "Show icons only"}
            title={mini ? "Show menu names" : "Show icons only"}
            className="hidden size-11 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-marker lg:flex"
          >
            {mini ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
          </button>
        </div>

        <nav aria-label="Main" className="mt-8 space-y-1">
          {links.map(({ href, label: name, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              title={mini ? name : undefined}
              aria-current={current === href ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-[15px] font-medium transition-colors focus-visible:outline-marker ${row} ${
                current === href
                  ? "bg-white text-ink"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={mini ? 20 : 18} />
              <span className={label}>{name}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-auto pt-8">
          <div
            className={`flex items-center gap-3 border-t border-white/15 px-2 pt-4 ${row}`}
          >
            <Avatar name={user.name || user.email} src={user.image_url} />
            <div className={`min-w-0 ${label}`}>
              <p className="truncate text-sm font-semibold">
                {user.name || "No profile yet"}
              </p>
              <p className="truncate text-xs text-white/70">{user.email}</p>
            </div>
          </div>
          <InstallButton
            className={`mt-3 flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-marker ${row}`}
            labelClassName={label}
            icon
          />
          <button
            type="button"
            onClick={() => {
              if (onSignOut) return onSignOut();
              logout();
              router.push("/login");
            }}
            title={mini ? "Sign out" : undefined}
            className={`mt-1 flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-marker ${row}`}
          >
            <LogOut size={18} />
            <span className={label}>Sign out</span>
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

      <main
        className={`mx-auto px-4 py-8 sm:px-8 lg:py-10 ${
          !mini ? "max-w-6xl" : hasEditor ? "" : "max-w-[96rem]"
        }`}
      >
        {children}
      </main>
    </div>
  );
}
