"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { auth } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";

interface HeaderProps {
  user: User;
  csrf?: string;
  breadcrumbs?: string[];
}

export function Header({ user, csrf, breadcrumbs }: HeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await auth.logout({ csrf: csrf ?? readCsrfToken() });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
      <div className="flex items-center gap-3 text-sm text-fg-muted">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            {breadcrumbs.map((crumb, idx) => (
              <span key={idx} className="flex items-center gap-2">
                {idx > 0 ? <span className="text-fg-subtle">/</span> : null}
                <span className={idx === breadcrumbs.length - 1 ? "text-fg" : ""}>
                  {crumb}
                </span>
              </span>
            ))}
          </nav>
        ) : (
          <span>
            Signed in as{" "}
            <span className="font-medium text-fg">
              {user.full_name || user.email}
            </span>{" "}
            <span className="text-fg-subtle">({user.role})</span>
          </span>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        loading={busy}
        iconLeft={<LogOut className="h-4 w-4" aria-hidden />}
        aria-label="Log out"
      >
        {busy ? "Signing out" : "Sign out"}
      </Button>
    </header>
  );
}