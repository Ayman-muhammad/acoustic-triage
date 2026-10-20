"use client";

import {
  Activity,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  ScrollText,
  Settings as SettingsIcon,
  ShieldAlert
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Array<"admin" | "nurse" | "viewer">;
}

const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/observations", label: "Observations", icon: Activity },
  { href: "/devices", label: "Devices", icon: Cpu, roles: ["admin", "nurse"] },
  { href: "/triage", label: "Triage", icon: ShieldAlert, roles: ["admin", "nurse"] },
  { href: "/analytics", label: "Analytics", icon: ClipboardList },
  { href: "/audit", label: "Audit", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: SettingsIcon }
];

export function Sidebar({ role }: { role: "admin" | "nurse" | "viewer" }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-60 flex-col bg-navy text-navy-fg">
      <div className="flex h-14 items-center gap-2 px-5">
        <Activity className="h-5 w-5" aria-hidden />
        <span className="text-sm font-semibold tracking-tight">A-Triage</span>
      </div>

      <nav className="flex-1 px-2 py-2" aria-label="Primary">
        {NAV.map((item) => {
          if (item.roles && !item.roles.includes(role)) return null;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                "transition-colors duration-instant ease-standard",
                isActive
                  ? "bg-navy-active text-navy-fg"
                  : "text-navy-fg/80 hover:bg-navy-hover hover:text-navy-fg"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {isActive ? (
                <span
                  aria-hidden
                  className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-pill bg-primary"
                />
              ) : null}
              <Icon className="h-4 w-4" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}