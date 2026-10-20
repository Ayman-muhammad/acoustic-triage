"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FlowRibbon } from "@/components/feedback/flow-ribbon";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";

interface HeaderProps {
  user: User;
  csrf?: string;
}

export function Header({ user, csrf }: HeaderProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function handleLogout() {
    setBusy(true);
    try {
      await auth.logout({ csrf: csrf ?? readCsrfToken() });
      toast.show({
        tone: "info",
        title: "Signed out",
        description: "You have been signed out."
      });
    } catch {
      // Even if the backend fails, clear the local session by navigating.
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <>
      <FlowRibbon active={busy} tone="primary" label="Signing out" />
      <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
        <div className="text-sm text-fg-muted">
          Signed in as{" "}
          <span className="font-medium text-fg">
            {user.full_name || user.email}
          </span>{" "}
          <span className="text-fg-subtle">({user.role})</span>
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
    </>
  );
}