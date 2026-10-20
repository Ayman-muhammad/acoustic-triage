"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ApiRequestError } from "@/lib/api/client";
import { apiFetch } from "@/lib/api/client";
import { readCsrfToken } from "@/lib/utils/csrf";

export function RevokeButton({ deviceId }: { deviceId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRevoke() {
    if (!window.confirm("Revoke this device? This cannot be undone.")) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/devices/${deviceId}/revoke`, {
        method: "POST",
        csrf: readCsrfToken()
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Revoke failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button variant="danger" onClick={handleRevoke} disabled={busy}>
        {busy ? "Revoking..." : "Revoke device"}
      </Button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}