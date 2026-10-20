import Link from "next/link";
import { Cpu } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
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
  if (session.user.role === "viewer") return <PermissionDenied />;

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

  const active = page.items.filter((d) => d.is_active).length;
  const revoked = page.items.length - active;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Devices"
        description="Registered edge devices. Registration and revocation are admin-only."
        icon={Cpu}
        tone="info"
        actions={
          <Link
            href="/devices/new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-fg hover:bg-primary-hover"
          >
            Register device
          </Link>
        }
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <RevealOnScroll delay={0.00}>
          <KpiCard
            label="Total devices"
            value={page.items.length}
            imageSrc="/images/kpi/devices.svg"
            imageAlt="Devices"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="Active"
            value={active}
            tone="success"
            imageSrc="/images/kpi/quality.svg"
            imageAlt="Active"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.10}>
          <KpiCard
            label="Revoked"
            value={revoked}
            tone="warning"
            imageSrc="/images/kpi/system.svg"
            imageAlt="Revoked"
          />
        </RevealOnScroll>
      </section>

      <RevealOnScroll delay={0.15}>
        <Card>
          <CardBody className="p-0">
            {page.items.length === 0 ? (
              <EmptyState
                title="No devices registered yet"
                description="Register a device to begin receiving telemetry. The API key is shown once and cannot be recovered."
                illustration="/images/empty-states/no-devices.svg"
                illustrationAlt="No devices"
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
      </RevealOnScroll>
    </div>
  );
}