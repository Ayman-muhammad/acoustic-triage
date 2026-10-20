import Link from "next/link";

import { FadeIn } from "@/components/motion/fade-in";
import { StaggerItem, StaggerList } from "@/components/motion/stagger-list";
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
  let loadError: string | null = null;

  try {
    [devicePage, obsPage] = await Promise.all([
      devices.list(ctx, { limit: 50 }).catch(() => null),
      observations.list(ctx, { limit: 200 }).catch(() => null)
    ]);
  } catch (err) {
    loadError = err instanceof Error ? err.message : "Unable to load data";
  }

  const recent = obsPage?.items.slice(0, 10) ?? [];
  const allRecent = obsPage?.items ?? [];
  const deviceCount = devicePage?.meta.total ?? 0;

  return (
    <div className="space-y-6">
      <FadeIn>
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            Overview
          </h1>
          <p className="text-sm text-fg-muted">
            Current state of the acoustic monitoring platform.
          </p>
        </header>
      </FadeIn>

      {loadError ? (
        <p className="rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          {loadError}
        </p>
      ) : null}

      <StaggerList>
        <section
          className="grid grid-cols-1 gap-4 md:grid-cols-3"
          aria-label="Summary metrics"
        >
          <StaggerItem>
            <Card>
              <CardBody>
                <p className="text-xs uppercase tracking-wide text-fg-muted">
                  Registered devices
                </p>
                <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-fg">
                  {deviceCount}
                </p>
              </CardBody>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardBody>
                <p className="text-xs uppercase tracking-wide text-fg-muted">
                  Observations (recent page)
                </p>
                <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-fg">
                  {allRecent.length}
                </p>
              </CardBody>
            </Card>
          </StaggerItem>
          <StaggerItem>
            <Card>
              <CardBody>
                <p className="text-xs uppercase tracking-wide text-fg-muted">
                  System status
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-fg">
                  <Badge tone="success">Ready</Badge>
                </p>
              </CardBody>
            </Card>
          </StaggerItem>
        </section>
      </StaggerList>

      <FadeIn delay={0.1}>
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
      </FadeIn>

      <FadeIn delay={0.15}>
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
      </FadeIn>
    </div>
  );
}