import { notFound } from "next/navigation";

import { ErrorState } from "@/components/feedback/error-state";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiRequestError } from "@/lib/api/client";
import { devices } from "@/lib/api/endpoints";
import type { Device } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

import { RevokeButton } from "./revoke-button";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 border-b border-border py-2 last:border-b-0">
      <dt className="text-xs uppercase tracking-wide text-fg-muted">{label}</dt>
      <dd className="col-span-2 text-sm text-fg">{value}</dd>
    </div>
  );
}

export default async function DeviceDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;
  if (session.user.role === "viewer") return <PermissionDenied />;

  const ctx = { cookie: session.cookie, csrf: session.csrf };
  let device: Device;
  try {
    device = await devices.get(id, ctx);
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) notFound();
    return (
      <ErrorState
        title="Unable to load device"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-fg">{device.name || "Device"}</h1>
          <p className="text-sm text-fg-muted">
            Registered {formatDateTime(device.created_at)}
          </p>
        </div>
        <Badge tone={device.is_active ? "success" : "neutral"}>
          {device.is_active ? "active" : "revoked"}
        </Badge>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardBody>
          <dl>
            <Row label="Internal id" value={<code className="font-mono text-xs">{device.id}</code>} />
            <Row label="Device id" value={<code className="font-mono text-xs">{device.device_id}</code>} />
            <Row label="Firmware" value={device.firmware_version ?? "—"} />
            <Row label="Last seen" value={formatDateTime(device.last_seen_at)} />
            <Row label="Updated" value={formatDateTime(device.updated_at)} />
          </dl>
        </CardBody>
      </Card>

      {session.user.role === "admin" && device.is_active ? (
        <Card>
          <CardHeader>
            <CardTitle>Danger zone</CardTitle>
          </CardHeader>
          <CardBody className="flex items-center justify-between gap-4">
            <p className="text-sm text-fg-muted">
              Revoking a device immediately invalidates its API key. It can no
              longer send telemetry.
            </p>
            <RevokeButton deviceId={device.id} />
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}