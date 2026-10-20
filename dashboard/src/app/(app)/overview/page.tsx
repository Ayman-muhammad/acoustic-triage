import Link from "next/link";
import { LayoutDashboard } from "lucide-react";

import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardBody,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { devices, observations } from "@/lib/api/endpoints";
import type { CursorPage, Device, Observation, Page } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatScore } from "@/lib/utils/format";

import { OverviewChart } from "./overview-chart";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const session = await getSession();
  if (!session) return null;
  const ctx = { cookie: session.cookie, csrf: session.csrf };

  let devicePage: Page<Device> | null = null;
  let obsPage: CursorPage<Observation> | null = null;

  try {
    [devicePage, obsPage] = await Promise.all([
      devices.list(ctx, { limit: 50 }).catch(() => null),
      observations.list(ctx, { limit: 200 }).catch(() => null)
    ]);
  } catch {
    // Non-fatal: cards show 0 when the call fails.
  }

  const allRecent = obsPage?.items ?? [];
  const recent = allRecent.slice(0, 10);
  const deviceCount = devicePage?.meta.total ?? 0;
  const goodQuality = allRecent.filter((o) => o.quality_state === "good").length;
  const flagged = allRecent.filter(
    (o) => o.quality_state === "degraded" || o.quality_state === "invalid"
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Current state of the acoustic monitoring platform."
        icon={LayoutDashboard}
        tone="primary"
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <RevealOnScroll delay={0.0}>
          <KpiCard
            label="Devices"
            value={deviceCount}
            imageSrc="/images/kpi/devices.svg"
            imageAlt="Devices"
            tone="info"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="Observations"
            value={allRecent.length}
            imageSrc="/images/kpi/observations.svg"
            imageAlt="Observations"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.10}>
          <KpiCard
            label="Good quality"
            value={goodQuality}
            tone="success"
            imageSrc="/images/kpi/quality.svg"
            imageAlt="Quality"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.15}>
          <KpiCard
            label="Flagged"
            value={flagged}
            tone="warning"
            hint="Degraded or invalid quality"
            imageSrc="/images/kpi/system.svg"
            imageAlt="Flagged"
          />
        </RevealOnScroll>
      </section>

      <RevealOnScroll delay={0.20}>
        <Card>
          <CardHeader>
            <CardTitle>Observation volume</CardTitle>
          </CardHeader>
          <CardBody>
            {allRecent.length === 0 ? (
              <p className="text-sm text-fg-muted">
                No observations yet. Run the edge simulator or POST to
                /api/v1/telemetry to populate this chart.
              </p>
            ) : (
              <OverviewChart observations={allRecent} />
            )}
          </CardBody>
        </Card>
      </RevealOnScroll>

      <RevealOnScroll delay={0.25}>
        <Card>
          <CardHeader>
            <CardTitle>Recent observations</CardTitle>
          </CardHeader>
          <CardBody className="p-0">
            {recent.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-fg-muted">
                No observations yet.
              </p>
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Observed at</TH>
                    <TH>Device</TH>
                    <TH>Quality</TH>
                    <TH>Score</TH>
                    <TH className="text-right">Detail</TH>
                  </TR>
                </THead>
                <TBody>
                  {recent.map((obs) => (
                    <TR key={obs.id}>
                      <TD className="whitespace-nowrap">
                        <time dateTime={obs.observed_at}>
                          {new Date(obs.observed_at).toLocaleString()}
                        </time>
                      </TD>
                      <TD className="font-mono text-xs">
                        {obs.device_pk.slice(0, 8)}
                      </TD>
                      <TD>
                        <Badge
                          tone={
                            obs.quality_state === "good"
                              ? "success"
                              : obs.quality_state === "degraded"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {obs.quality_state}
                        </Badge>
                      </TD>
                      <TD className="tabular-nums">
                        {formatScore(obs.score, obs.score_semantic)}
                      </TD>
                      <TD className="text-right">
                        <Link
                          href={`/observations/${obs.id}`}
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