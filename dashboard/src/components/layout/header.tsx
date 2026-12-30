"use client";

import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FlowRibbon } from "@/components/feedback/flow-ribbon";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { ApiRequestError } from "@/lib/api/client";
import { auth } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";
import { cn } from "@/lib/utils/cn";

interface HeaderProps {
  user: User;
  csrf?: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

export function Header({
  user,
  csrf,
  sidebarCollapsed,
  onToggleSidebar
}: HeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function handleLogout() {
    setBusy(true);
    const csrfToken = csrf ?? readCsrfToken();

    try {
      await auth.logout({ csrf: csrfToken });

      toast.show({
        tone: "info",
        title: "Signed out",
        description: "You have been signed out."
      });

      router.replace("/login");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        toast.show({
          tone: "error",
          title: "Sign out failed",
          description:
            err.code === "csrf_failure"
              ? "Session token mismatch. Refresh the page and try again."
              : err.message
        });
      } else {
        toast.show({
          tone: "error",
          title: "Sign out failed",
          description: "Network error. Check your connection and try again."
        });
      }
    } finally {
      setBusy(false);
    }
  }

  const SidebarIcon = sidebarCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <>
      <FlowRibbon active={busy} tone="primary" label="Signing out" />

      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
            title="Toggle sidebar"
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
              "text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg",
              "focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
            )}
          >
            <SidebarIcon className="h-5 w-5" aria-hidden />
          </button>

          <div className="flex min-w-0 items-center gap-2 text-sm text-fg-muted">
            <span className="hidden truncate sm:inline">
              Signed in as{" "}
              <span className="font-medium text-fg">
                {user.full_name || user.email}
              </span>
            </span>

            <span className="truncate font-medium text-fg sm:hidden">
              {user.full_name || user.email}
            </span>

            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                user.role === "admin" && "bg-red-100 text-red-800",
                user.role === "nurse" && "bg-green-100 text-green-800",
                user.role === "viewer" && "bg-blue-100 text-blue-800"
              )}
            >
              {user.role}
            </span>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          loading={busy}
          iconLeft={<LogOut className="h-4 w-4" aria-hidden />}
          aria-label="Log out"
        >
          <span className="hidden sm:inline">
            {busy ? "Signing out" : "Sign out"}
          </span>
        </Button>
      </header>
    </>
  );
}
