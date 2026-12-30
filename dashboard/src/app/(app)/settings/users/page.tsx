import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Users as UsersIcon } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { ApiRequestError } from "@/lib/api/client";
import { users } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";

import { UsersTable } from "./users-table";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") redirect("/overview");

  const ctx = { cookie: (await cookies()).toString() };

  let list: User[] = [];
  let loadError: string | null = null;

  try {
    const data = await users.list(ctx);
    list = data.items;
  } catch (err) {
    loadError =
      err instanceof ApiRequestError
        ? `${err.status} — ${err.message}`
        : "Unable to load users.";
  }

  if (loadError) {
    return (
      <section className="space-y-2">
        <PageHeader
          title="Users"
          description="Unable to load."
          icon={UsersIcon}
          tone="primary"
        />
        <p className="text-sm text-zinc-600">{loadError}</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title="Users"
        description="Assign roles and manage access. Every change is audited."
        icon={UsersIcon}
        tone="primary"
      />
      <UsersTable initial={list} currentUserId={session.user.id} />
    </section>
  );
}