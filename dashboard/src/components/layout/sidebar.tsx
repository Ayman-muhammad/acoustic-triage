"use client";

import {
  Activity,
  ClipboardList,
  Cpu,
  LayoutDashboard,
  ScrollText,
  Settings as SettingsIcon,
  ShieldAlert,
  Users
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Array<"admin" | "nurse" | "viewer">;
}

interface SidebarProps {
  role: "admin" | "nurse" | "viewer";
  collapsed: boolean;
  mobileOpen: boolean;
  onNavigate: () => void;
}

const NAV: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/observations", label: "Observations", icon: Activity },
  { href: "/devices", label: "Devices", icon: Cpu, roles: ["admin", "nurse"] },
  { href: "/triage", label: "Triage", icon: ShieldAlert, roles: ["admin", "nurse"] },
  { href: "/analytics", label: "Analytics", icon: ClipboardList },
  { href: "/audit", label: "Audit", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
  { href: "/settings/users", label: "Users", icon: Users, roles: ["admin"] }
];

export function Sidebar({
  role,
  collapsed,
  mobileOpen,
  onNavigate
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex h-full w-60 shrink-0 flex-col",
        "text-navy-fg transition-[width,transform] duration-300 ease-in-out",
        "md:relative md:z-auto md:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
        collapsed ? "md:w-16" : "md:w-60"
      )}
      style={{
        background:
          "linear-gradient(180deg, var(--color-navy) 0%, oklch(18% 0.04 260) 100%)"
      }}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center gap-2 px-5",
          collapsed && "md:justify-center md:px-0"
        )}
      >
        <div
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
          style={{
            background:
              "linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%)"
          }}
        >
          <Activity className="h-4 w-4 text-white" aria-hidden />
        </div>

        <span
          className={cn(
            "whitespace-nowrap text-sm font-semibold tracking-tight",
            collapsed && "md:hidden"
          )}
        >
          A-Triage
        </span>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2" aria-label="Primary">
        {NAV.map((item) => {
          if (item.roles && !item.roles.includes(role)) return null;

          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm",
                "transition-colors duration-instant ease-standard",
                collapsed && "md:justify-center md:px-0",
                isActive
                  ? "bg-navy-active text-navy-fg"
                  : "text-navy-fg/80 hover:bg-navy-hover hover:text-navy-fg"
              )}
            >
              {isActive ? (
                <motion.span
                  aria-hidden
                  layoutId="sidebar-active"
                  className="absolute bottom-1.5 left-0 top-1.5 w-1 rounded-r-full"
                  style={{
                    background:
                      "linear-gradient(180deg, var(--color-primary) 0%, var(--color-accent) 100%)"
                  }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                />
              ) : null}

              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-primary-glow" : ""
                )}
                aria-hidden
              />

              <span className={cn("whitespace-nowrap", collapsed && "md:hidden")}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
