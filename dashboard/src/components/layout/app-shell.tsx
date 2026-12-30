"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { Header } from "./header";
import { Sidebar } from "./sidebar";
import type { User } from "@/lib/api/types";

interface AppShellProps {
  user: User;
  csrf?: string;
  children: ReactNode;
}

const SIDEBAR_STORAGE_KEY = "a-triage-sidebar-collapsed";

const backgroundStyle: CSSProperties = {
  backgroundImage: "url('/images/overview/overview-background.png')",
  backgroundPosition: "top right",
  backgroundRepeat: "no-repeat",
  backgroundSize: "min(100%, 1672px) auto",
  opacity: 0.2,
  maskImage:
    "linear-gradient(to bottom, black 0%, black 42%, transparent 100%)",
  WebkitMaskImage:
    "linear-gradient(to bottom, black 0%, black 42%, transparent 100%)",
};

export function AppShell({ user, csrf, children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Restore the desktop sidebar preference after the component mounts.
  useEffect(() => {
    try {
      const savedPreference = window.localStorage.getItem(
        SIDEBAR_STORAGE_KEY
      );

      if (savedPreference === "true") {
        setSidebarCollapsed(true);
      }
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }, []);

  function handleSidebarToggle() {
    // Mobile uses a drawer; desktop uses a collapsible sidebar.
    if (window.matchMedia("(min-width: 768px)").matches) {
      const nextCollapsed = !sidebarCollapsed;
      setSidebarCollapsed(nextCollapsed);

      try {
        window.localStorage.setItem(
          SIDEBAR_STORAGE_KEY,
          String(nextCollapsed)
        );
      } catch {
        // Persistence is optional; the current session still works.
      }

      return;
    }

    setMobileSidebarOpen((current) => !current);
  }

  function closeMobileSidebar() {
    setMobileSidebarOpen(false);
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas">
      {mobileSidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={closeMobileSidebar}
        />
      ) : null}

      <Sidebar
        role={user.role}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onNavigate={closeMobileSidebar}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          user={user}
          csrf={csrf}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={handleSidebarToggle}
        />

        <main className="relative isolate flex-1 overflow-y-auto bg-canvas p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={backgroundStyle}
          />

          <div className="relative z-10 space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
