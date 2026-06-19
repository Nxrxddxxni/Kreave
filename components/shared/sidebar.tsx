"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Plug,
  Megaphone,
  Compass,
  LogOut,
} from "lucide-react";
import { signOut } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types";

type NavItem = { href: string; label: string; icon: React.ElementType };

const NAV: Record<Role, NavItem[]> = {
  creator: [
    { href: "/creator/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/creator/accounts", label: "Accounts", icon: Plug },
    { href: "/creator/campaigns", label: "Campaigns", icon: Megaphone },
  ],
  brand: [
    { href: "/brand/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/brand/discover", label: "Discover", icon: Compass },
    { href: "/brand/campaigns", label: "Campaigns", icon: Megaphone },
  ],
};

export function Sidebar({
  role,
  displayName,
  email,
}: {
  role: Role;
  displayName: string;
  email: string;
}) {
  const pathname = usePathname();
  const items = NAV[role];

  return (
    <aside className="flex w-60 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <Link href="/" className="mb-8 px-2 text-xl font-semibold tracking-tight">
        Kreave
      </Link>

      <nav className="flex-1 space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-[var(--color-primary)] text-[var(--color-primary-foreground)]"
                  : "text-[var(--color-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 border-t border-[var(--color-border)] pt-4">
        <p className="truncate px-2 text-sm font-medium">{displayName}</p>
        <p className="truncate px-2 text-xs text-[var(--color-muted)]">
          {email}
        </p>
        <span className="mt-1 inline-block rounded px-2 text-xs capitalize text-[var(--color-secondary)]">
          {role}
        </span>
        <form action={signOut} className="mt-2">
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start gap-3 text-[var(--color-muted)]"
          >
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
