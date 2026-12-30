"use client";

import { useState } from "react";

import { ApiRequestError } from "@/lib/api/client";
import { users as usersApi } from "@/lib/api/endpoints";
import type { User } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";

type PatchBody = Partial<Pick<User, "role" | "is_active">>;

export function UsersTable({
  initial,
  currentUserId,
}: {
  initial: User[];
  currentUserId: string;
}) {
  const [list, setList] = useState(initial);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(id: string, body: PatchBody) {
    setPendingId(id);
    setError(null);
    try {
      const updated = await usersApi.update(id, body, {
        csrf: readCsrfToken(),
      });
      setList((prev) => prev.map((u) => (u.id === id ? updated : u)));
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : "Update failed."
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p
          role="alert"
          className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Role</th>
              <th className="px-3 py-2 font-medium">Active</th>
              <th className="px-3 py-2 font-medium">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 bg-white">
            {list.map((u) => {
              const isSelf = u.id === currentUserId;
              const busy = pendingId === u.id;
              return (
                <tr key={u.id} className={busy ? "opacity-60" : undefined}>
                  <td className="px-3 py-2 font-mono text-xs text-zinc-800">
                    {u.email}
                  </td>
                  <td className="px-3 py-2 text-zinc-700">
                    {u.full_name || <span className="text-zinc-400">—</span>}
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={u.role}
                      disabled={busy || isSelf}
                      onChange={(e) =>
                        patch(u.id, { role: e.target.value as User["role"] })
                      }
                      className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label={`Role for ${u.email}`}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="nurse">Nurse</option>
                      <option value="admin">Admin</option>
                    </select>
                    {isSelf && (
                      <span className="ml-2 text-xs text-zinc-500">(you)</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={u.is_active}
                      disabled={busy || isSelf}
                      onChange={(e) =>
                        patch(u.id, { is_active: e.target.checked })
                      }
                      className="h-4 w-4 disabled:cursor-not-allowed disabled:opacity-60"
                      aria-label={`Active status for ${u.email}`}
                    />
                  </td>
                  <td className="px-3 py-2 text-zinc-600">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-zinc-500">
        {list.length} user{list.length === 1 ? "" : "s"} · Role changes are
        recorded in the audit trail.
      </p>
    </div>
  );
}