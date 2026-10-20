import type { ReactNode } from "react";

import { Header } from "./header";
import { Sidebar } from "./sidebar";
import type { User } from "@/lib/api/types";

interface AppShellProps {
  user: User;
  csrf?: string;
  children: ReactNode;
}

export function AppShell({ user, csrf, children }: AppShellProps) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas">
      <Sidebar role={user.role} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header user={user} csrf={csrf} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}