import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { getSession } from "@/lib/auth/session";

/*
 * Auth-guarded layout for all application routes.
 *
 * A user without a valid session is redirected to /login before any child
 * Server Component runs. This is the authorization gate; UI hiding is not.
 */
export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <AppShell user={session.user} csrf={session.csrf}>
      {children}
    </AppShell>
  );
}