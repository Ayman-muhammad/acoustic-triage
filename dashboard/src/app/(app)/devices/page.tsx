import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { devices } from "@/lib/api/endpoints";
import type { Device, Page } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatRelativeTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const session = await getSession();
  if (!session) return null;

  if (session.user.role === "viewer") {
    return <PermissionDenied />;
  }

  const ctx = { cookie: session.cookie, csrf: session.csrf };
  let page: Page<Device>;
  try {
    page = await devices.list(ctx, { limit: 100 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load devices"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold text-fg">Devices</h1>
          <p className="text-sm text-fg-muted">
            Registered edge devices. Registration and revocation are admin-only.
          </p>
        </div>
        <Link
          href="/devices/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:opacity-90"
        >
          Register device
        </Link>
      </header>

      <Card>
        <CardBody className="p-0">
          {page.items.length === 0 ? (
            <EmptyState
              title="No devices registered yet"
              description="Register a device to begin receiving telemetry. The API key is shown once at registration and cannot be recovered."
              className="m-5"
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Name</TH>
                  <TH>Device ID</TH>
                  <TH>Firmware</TH>
                  <TH>Last seen</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Detail</TH>
                </TR>
              </THead>
              <TBody>
                {page.items.map((d) => (
                  <TR key={d.id}>
                    <TD>{d.name || "—"}</TD>
                    <TD className="font-mono text-xs">
                      {d.device_id.slice(0, 12)}
                    </TD>
                    <TD>{d.firmware_version ?? "—"}</TD>
                    <TD>{formatRelativeTime(d.last_seen_at)}</TD>
                    <TD>
                      <Badge tone={d.is_active ? "success" : "neutral"}>
                        {d.is_active ? "active" : "revoked"}
                      </Badge>
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`/devices/${d.id}`}
                        className="text-primary hover:underline"
                      >
                        View
                      </Link>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}