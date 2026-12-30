import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  AudioWaveform,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  ShieldAlert
} from "lucide-react";

import { KpiCard } from "@/components/feedback/kpi-card";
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
import type {
  CursorPage,
  Device,
  Observation,
  Page,
  QualityState
} from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatScore } from "@/lib/utils/format";

import { OverviewChart } from "./overview-chart";

export const dynamic = "force-dynamic";

const QUALITY_TONE: Record<
  QualityState,
  "success" | "warning" | "danger" | "neutral"
> = {
  good: "success",
  degraded: "warning",
  invalid: "danger",
  unknown: "neutral"
};

function getQualityIcon(quality: QualityState) {
  switch (quality) {
    case "good":
      return CheckCircle2;
    case "degraded":
    case "invalid":
      return ShieldAlert;
    default:
      return Activity;
  }
}

export default async function OverviewPage() {
  const session = await getSession();
  if (!session) return null;

  const ctx = {
    cookie: session.cookie,
    csrf: session.csrf
  };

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

  const goodQuality = allRecent.filter(
    (observation) => observation.quality_state === "good"
  ).length;

  const flagged = allRecent.filter(
    (observation) =>
      observation.quality_state === "degraded" ||
      observation.quality_state === "invalid"
  ).length;

  return (
    <div className="space-y-7">
      {/* Overview hero */}
      <RevealOnScroll>
        <section
          aria-labelledby="overview-title"
          className="relative isolate flex min-h-[250px] flex-col justify-center overflow-hidden rounded-xl border border-white/10 bg-[#101E36] px-6 py-9 shadow-elevation-3 sm:px-9 sm:py-10 lg:min-h-[270px] lg:px-12"
          style={{
            backgroundImage: `
              linear-gradient(
                90deg,
                rgba(8, 20, 43, 0.97) 0%,
                rgba(8, 20, 43, 0.88) 40%,
                rgba(8, 20, 43, 0.48) 100%
              ),
              linear-gradient(
                0deg,
                rgba(8, 20, 43, 0.35),
                transparent
              ),
              url('/images/overview/overview-background.png')
            `,
            backgroundSize: "cover",
            backgroundPosition: "center"
          }}
        >
          <div className="relative z-10 max-w-2xl">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs font-semibold tracking-[0.16em] text-cyan-200">
                <AudioWaveform className="h-4 w-4" aria-hidden />
                ACOUSTIC INTELLIGENCE
              </span>

              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200">
                <Activity
                  className="h-3.5 w-3.5 text-emerald-300"
                  aria-hidden
                />
                Monitoring platform
              </span>
            </div>

            <h1
              id="overview-title"
              className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem]"
            >
              Acoustic Monitoring
              <span className="block text-cyan-300">Overview</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Intelligent visibility into device health, acoustic
              observations and signal quality. Monitor your platform and
              explore operational insights from one central dashboard.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Device monitoring
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Signal quality
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                Acoustic analytics
              </span>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-cyan-300/10"
          />
        </section>
      </RevealOnScroll>

      {/* Platform statistics */}
      <section aria-label="Platform statistics">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-fg">
              Platform overview
            </h2>
            <p className="mt-0.5 text-xs text-fg-muted">
              Current device and signal-quality statistics.
            </p>
          </div>

          <Badge tone="info" className="gap-1.5">
            <Activity className="h-3 w-3" aria-hidden />
            Operational summary
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <RevealOnScroll delay={0}>
            <KpiCard
              label="Devices"
              value={deviceCount.toLocaleString()}
              hint="Registered devices"
              imageSrc="/images/kpi/devices.svg"
              imageAlt="Devices"
              tone="info"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.05}>
            <KpiCard
              label="Observations"
              value={allRecent.length.toLocaleString()}
              hint="Latest 200 records loaded"
              imageSrc="/images/kpi/observations.svg"
              imageAlt="Observations"
              tone="neutral"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <KpiCard
              label="Good quality"
              value={goodQuality.toLocaleString()}
              hint="Healthy signal classification"
              tone="success"
              imageSrc="/images/kpi/quality.svg"
              imageAlt="Good quality"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.15}>
            <KpiCard
              label="Flagged"
              value={flagged.toLocaleString()}
              hint="Degraded or invalid quality"
              tone="warning"
              imageSrc="/images/kpi/system.svg"
              imageAlt="Flagged observations"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>
        </div>
      </section>

      {/* Observation volume */}
      <RevealOnScroll delay={0.2}>
        <Card className="overflow-hidden rounded-xl">
          <CardHeader className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-primary" aria-hidden />
                Observation activity
              </CardTitle>
              <p className="mt-1 text-xs text-fg-muted">
                Hourly volume of incoming acoustic observations.
              </p>
            </div>


          </CardHeader>

          <CardBody className="px-4 pb-5 pt-3 sm:px-5">
            {allRecent.length === 0 ? (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-alt/50 px-5 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Database className="h-5 w-5" aria-hidden />
                </div>

                <p className="text-sm font-semibold text-fg">
                  No observation data yet
                </p>

                <p className="mt-1 max-w-md text-xs leading-5 text-fg-muted">
                  Run the edge simulator or POST to /api/v1/telemetry to
                  populate this chart.
                </p>
              </div>
            ) : (
              <OverviewChart observations={allRecent} />
            )}
          </CardBody>
        </Card>
      </RevealOnScroll>

      {/* Recent observations */}
      <RevealOnScroll delay={0.25}>
        <Card className="overflow-hidden rounded-xl">
          <CardHeader className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock3 className="h-4 w-4 text-primary" aria-hidden />
                Recent observations
              </CardTitle>
              <p className="mt-1 text-xs text-fg-muted">
                The latest recorded acoustic observations.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge tone="neutral">
                {recent.length} {recent.length === 1 ? "record" : "records"}
              </Badge>

              <Link
                href="/observations"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
              >
                View all
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </CardHeader>

          <CardBody className="p-0">
            {recent.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-alt text-fg-muted">
                  <AudioWaveform className="h-5 w-5" aria-hidden />
                </div>

                <p className="text-sm font-semibold text-fg">
                  No observations available
                </p>

                <p className="mt-1 text-xs text-fg-muted">
                  New observations will appear here when they are recorded.
                </p>
              </div>
            ) : (
              <Table className="min-w-[760px]">
                <THead>
                  <TR className="hover:bg-transparent">
                    <TH className="pl-5">Observed at</TH>
                    <TH>Device</TH>
                    <TH>Quality</TH>
                    <TH>Score</TH>
                    <TH className="pr-5 text-right">Details</TH>
                  </TR>
                </THead>

                <TBody>
                  {recent.map((observation) => {
                    const QualityIcon = getQualityIcon(
                      observation.quality_state
                    );

                    return (
                      <TR key={observation.id} className="group">
                        <TD className="whitespace-nowrap py-4 pl-5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-fg-muted">
                              <Clock3
                                className="h-4 w-4"
                                aria-hidden
                              />
                            </div>

                            <time
                              dateTime={observation.observed_at}
                              className="text-sm font-medium text-fg"
                            >
                              {new Date(
                                observation.observed_at
                              ).toLocaleString()}
                            </time>
                          </div>
                        </TD>

                        <TD>
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                              <AudioWaveform
                                className="h-3.5 w-3.5"
                                aria-hidden
                              />
                            </span>

                            <span
                              title={observation.device_pk}
                              className="font-mono text-xs font-medium text-fg"
                            >
                              {observation.device_pk.slice(0, 8)}
                            </span>
                          </div>
                        </TD>

                        <TD>
                          <Badge
                            tone={QUALITY_TONE[observation.quality_state]}
                            className="gap-1.5 capitalize"
                          >
                            <QualityIcon
                              className="h-3 w-3"
                              aria-hidden
                            />
                            {observation.quality_state}
                          </Badge>
                        </TD>

                        <TD>
                          <span className="font-mono text-sm font-semibold tabular-nums text-fg">
                            {formatScore(
                              observation.score,
                              observation.score_semantic
                            )}
                          </span>
                        </TD>

                        <TD className="pr-5 text-right">
                          <Link
                            href={`/observations/${observation.id}`}
                            aria-label={`View observation ${observation.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-fg-muted transition-all duration-fast hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                          >
                            View
                            <ChevronRight
                              className="h-3.5 w-3.5 transition-transform duration-fast group-hover:translate-x-0.5"
                              aria-hidden
                            />
                          </Link>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            )}
          </CardBody>

          {recent.length > 0 ? (
            <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-alt/50 px-5 py-3">
              <p className="text-xs text-fg-muted">
                Showing the latest {recent.length} observations.
              </p>

              <Link
                href="/observations"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Explore observations
              </Link>
            </div>
          ) : null}
        </Card>
      </RevealOnScroll>
    </div>
  );
}
