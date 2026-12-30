import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  ShieldAlert,
  Waves
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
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

  const ctx = {
    cookie: session.cookie,
    csrf: session.csrf
  };

  let page: Page<Device>;

  try {
    page = await devices.list(ctx, { limit: 100 });
  } catch (err) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Devices"
          description="Manage registered edge devices and review their activity."
          icon={Cpu}
          tone="info"
        />

        <EmptyState
          title="Unable to load devices"
          description={
            err instanceof Error ? err.message : "Unknown error"
          }
        />
      </div>
    );
  }

  const active = page.items.filter((device) => device.is_active).length;
  const revoked = page.items.length - active;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Devices"
        description="Manage registered edge devices, review device metadata, and inspect their latest recorded activity."
        icon={Cpu}
        tone="info"
        actions={
          <Link
            href="/devices/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-fg shadow-sm transition-colors duration-fast hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Cpu className="h-4 w-4" aria-hidden />
            Register device
          </Link>
        }
      />

      {/* Device inventory context */}
      <RevealOnScroll delay={0.04}>
        <section className="relative overflow-hidden rounded-xl border border-border bg-surface p-5 shadow-elevation-1 sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-primary/5 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Waves className="h-4 w-4" aria-hidden />
                </span>

                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                  Edge infrastructure
                </span>
              </div>

              <h2 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                Device inventory
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-fg-muted">
                A centralized view of registered acoustic monitoring devices,
                their registration status, firmware information, and latest
                reported activity.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-lg border border-border bg-surface-alt/60 px-4 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Database className="h-4 w-4" aria-hidden />
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
                  Devices retrieved
                </p>

                <p className="mt-0.5 text-lg font-semibold tabular-nums text-fg">
                  {page.items.length.toLocaleString()}
                  <span className="ml-1 text-xs font-normal text-fg-muted">
                    / 100 max
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>
      </RevealOnScroll>

      {/* Device metrics */}
      <section aria-label="Device inventory metrics">
        <div className="mb-3 flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-fg">
            Registration overview
          </h2>

          <p className="text-xs text-fg-muted">
            Registration status across the loaded device records.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <RevealOnScroll delay={0.05}>
            <KpiCard
              label="Total devices"
              value={page.items.length.toLocaleString()}
              hint="Loaded registered devices"
              tone="info"
              imageSrc="/images/kpi/devices.svg"
              imageAlt="Device inventory"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <KpiCard
              label="Active"
              value={active.toLocaleString()}
              hint="Devices with active registration"
              tone="success"
              imageSrc="/images/kpi/quality.svg"
              imageAlt="Active devices"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.15}>
            <KpiCard
              label="Revoked"
              value={revoked.toLocaleString()}
              hint="Devices with revoked registration"
              tone="warning"
              imageSrc="/images/kpi/system.svg"
              imageAlt="Revoked devices"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>
        </div>
      </section>

      {/* Device records */}
      <RevealOnScroll delay={0.15}>
        <Card className="overflow-hidden rounded-xl">
          <CardHeader className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Cpu className="h-4 w-4 text-primary" aria-hidden />
                Registered devices
              </CardTitle>

              <p className="mt-1 text-xs text-fg-muted">
                Device identifiers, firmware versions, and latest reported activity.
              </p>
            </div>

            <Badge tone="neutral">
              {page.items.length.toLocaleString()}{" "}
              {page.items.length === 1 ? "device" : "devices"}
            </Badge>
          </CardHeader>

          <CardBody className="p-0">
            {page.items.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No devices registered yet"
                  description="Register a device to begin receiving telemetry. The API key is shown once and cannot be recovered."
                  illustration="/images/empty-states/no-devices.svg"
                  illustrationAlt="No devices"
                  className="mx-auto max-w-lg"
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table className="min-w-[850px]">
                    <THead>
                      <TR className="hover:bg-transparent">
                        <TH className="pl-5">Device</TH>
                        <TH>Device ID</TH>
                        <TH>Firmware</TH>
                        <TH>Last seen</TH>
                        <TH>Registration status</TH>
                        <TH className="pr-5 text-right">Details</TH>
                      </TR>
                    </THead>

                    <TBody>
                      {page.items.map((device) => (
                        <TR key={device.id} className="group">
                          <TD className="py-4 pl-5">
                            <div className="flex min-w-[150px] items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                                <Cpu
                                  className="h-4 w-4"
                                  aria-hidden
                                />
                              </div>

                              <div className="min-w-0">
                                <p
                                  title={device.name || undefined}
                                  className="truncate text-sm font-semibold text-fg"
                                >
                                  {device.name || "Unnamed device"}
                                </p>

                                <p className="mt-0.5 text-[11px] text-fg-muted">
                                  Edge device
                                </p>
                              </div>
                            </div>
                          </TD>

                          <TD>
                            <span
                              title={device.device_id}
                              className="block max-w-[180px] truncate font-mono text-xs text-fg-muted"
                            >
                              {device.device_id.slice(0, 12)}
                            </span>
                          </TD>

                          <TD>
                            <span className="inline-flex items-center rounded-md border border-border bg-surface-alt/60 px-2 py-1 font-mono text-xs text-fg">
                              {device.firmware_version ?? "—"}
                            </span>
                          </TD>

                          <TD className="whitespace-nowrap">
                            <div className="flex items-center gap-2 text-sm text-fg-muted">
                              <Clock3
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden
                              />
                              <span>
                                {formatRelativeTime(device.last_seen_at)}
                              </span>
                            </div>
                          </TD>

                          <TD>
                            <Badge
                              tone={device.is_active ? "success" : "neutral"}
                              className="gap-1.5 capitalize"
                            >
                              {device.is_active ? (
                                <CheckCircle2
                                  className="h-3 w-3"
                                  aria-hidden
                                />
                              ) : (
                                <ShieldAlert
                                  className="h-3 w-3"
                                  aria-hidden
                                />
                              )}

                              {device.is_active ? "Active" : "Revoked"}
                            </Badge>
                          </TD>

                          <TD className="pr-5 text-right">
                            <Link
                              href={`/devices/${device.id}`}
                              aria-label={`View device ${device.name || device.device_id}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-fg-muted transition-all duration-fast hover:border-primary/40 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                            >
                              View
                              <ArrowUpRight
                                className="h-3.5 w-3.5 transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                aria-hidden
                              />
                            </Link>
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                </div>

                <div className="flex flex-col gap-2 border-t border-border bg-surface-alt/50 px-4 py-3 text-xs text-fg-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p>
                    Showing{" "}
                    <span className="font-semibold tabular-nums text-fg">
                      {page.items.length}
                    </span>{" "}
                    loaded{" "}
                    {page.items.length === 1 ? "device" : "devices"}
                  </p>

                  <p className="flex items-center gap-1.5">
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden
                    />
                    Select a device to inspect its details
                  </p>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </RevealOnScroll>
    </div>
  );
}
