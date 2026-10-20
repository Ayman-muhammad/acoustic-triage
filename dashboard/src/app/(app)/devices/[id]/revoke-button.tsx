"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FlowRibbon } from "@/components/feedback/flow-ribbon";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { ApiRequestError, apiFetch } from "@/lib/api/client";
import { readCsrfToken } from "@/lib/utils/csrf";

export function RevokeButton({ deviceId }: { deviceId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function handleRevoke() {
    if (!window.confirm("Revoke this device? This cannot be undone.")) return;
    setBusy(true);
    try {
      await apiFetch(`/api/v1/devices/${deviceId}/revoke`, {
        method: "POST",
        csrf: readCsrfToken()
      });
      toast.show({
        tone: "success",
        title: "Device revoked",
        description: "The device's API key no longer authenticates."
      });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        toast.show({
          tone: "error",
          title: "Revoke failed",
          description: err.message
        });
      } else {
        toast.show({
          tone: "error",
          title: "Revoke failed",
          description: "An unexpected error occurred."
        });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <FlowRibbon active={busy} tone="danger" label="Revoking" />
      <Button variant="danger" onClick={handleRevoke} loading={busy}>
        {busy ? "Revoking" : "Revoke device"}
      </Button>
    </>
  );
}