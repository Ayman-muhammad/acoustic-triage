import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  ShieldAlert,
  SlidersHorizontal,
  Waves
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { FilterChips } from "@/components/feedback/filter-chips";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { observations } from "@/lib/api/endpoints";
import type { CursorPage, Observation } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatScore } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ quality?: string }>;
}

function getQualityTone(
  quality: string
): "success" | "warning" | "danger" | "neutral" {
  switch (quality) {
    case "good":
      return "success";
    case "degraded":
      return "warning";
    case "invalid":
      return "danger";
    default:
      return "neutral";
  }
}

function getQualityIcon(quality: string) {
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

function formatObservedAt(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return {
      date: "Unknown date",
      time: "—"
    };
  }

  return {
    date: date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }),
    time: date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit"
    })
  };
}

export default async function ObservationsPage({ searchParams }: PageProps) {
  const { quality } = await searchParams;
  const session = await getSession();

  if (!session) return null;

  const ctx = {
    cookie: session.cookie,
    csrf: session.csrf
  };

  let page: CursorPage<Observation>;

  try {
    page = await observations.list(ctx, { limit: 100 });
  } catch (err) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Observations"
          description="Acoustic intelligence and signal quality monitoring."
          icon={Activity}
          tone="primary"
        />

        <EmptyState
          title="Unable to load observations"
          description={
            err instanceof Error ? err.message : "Unknown error"
          }
        />
      </div>
    );
  }

  const validQualities = ["good", "degraded", "invalid"];
  const activeQuality = validQualities.includes(quality ?? "")
    ? quality
    : null;

  const items = activeQuality
    ? page.items.filter(
        (observation) => observation.quality_state === activeQuality
      )
    : page.items;

  const counts = {
    good: items.filter((observation) => observation.quality_state === "good")
      .length,
    degraded: items.filter(
      (observation) => observation.quality_state === "degraded"
    ).length,
    invalid: items.filter(
      (observation) => observation.quality_state === "invalid"
    ).length
  };

  const isFiltered = activeQuality !== null;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Observations"
        description="Monitor incoming acoustic observations, inspect signal quality, and investigate individual records."
        icon={Activity}
        tone="primary"
        actions={
          <Badge tone="info" className="gap-1.5 px-3 py-1.5">
            <span
              className="h-1.5 w-1.5 rounded-full bg-info"
              aria-hidden
            />
            Observation monitor
          </Badge>
        }
      />

      {/* Page context */}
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
                  Acoustic intelligence
                </span>
              </div>

              <h2 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                Observation activity
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-fg-muted">
                Explore recorded observations, review their quality
                classifications, and follow individual records for further
                investigation.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-lg border border-border bg-surface-alt/60 px-4 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <Database className="h-4 w-4" aria-hidden />
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
                  Records retrieved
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

      {/* Quality metrics */}
      <section aria-label="Observation quality metrics">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-fg">
              Quality overview
            </h2>

            <p className="mt-0.5 text-xs text-fg-muted">
              {isFiltered
                ? "Classification counts for the selected view."
                : "Classification counts across the loaded observations."}
            </p>
          </div>

          <Badge tone={isFiltered ? "primary" : "neutral"}>
            {isFiltered ? "Filtered view" : "Latest records"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <RevealOnScroll delay={0.05}>
            <KpiCard
              label="Visible observations"
              value={items.length.toLocaleString()}
              hint="Records in the current view"
              tone="info"
              imageSrc="/images/kpi/observations.svg"
              imageAlt="Observation activity"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <KpiCard
              label="Good quality"
              value={counts.good.toLocaleString()}
              hint="Healthy signal classification"
              tone="success"
              imageSrc="/images/kpi/quality.svg"
              imageAlt="Good quality"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.15}>
            <KpiCard
              label="Degraded"
              value={counts.degraded.toLocaleString()}
              hint="Signals requiring attention"
              tone="warning"
              imageSrc="/images/kpi/system.svg"
              imageAlt="Degraded signal"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.2}>
            <KpiCard
              label="Invalid"
              value={counts.invalid.toLocaleString()}
              hint="Invalid signal classification"
              tone="danger"
              imageSrc="/images/kpi/triage.svg"
              imageAlt="Invalid signal"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>
        </div>
      </section>

      {/* Quality filters */}
      <RevealOnScroll delay={0.1}>
        <Card className="overflow-hidden rounded-xl">
          <CardBody className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <SlidersHorizontal className="h-4 w-4" aria-hidden />
              </div>

              <div>
                <h2 className="text-sm font-semibold text-fg">
                  Filter observations
                </h2>

                <p className="mt-1 text-xs text-fg-muted">
                  Narrow the current results by signal quality.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FilterChips
                basePath="/observations"
                param="quality"
                chips={[
                  { label: "All", value: null },
                  { label: "Good", value: "good" },
                  { label: "Degraded", value: "degraded" },
                  { label: "Invalid", value: "invalid" }
                ]}
              />
            </div>
          </CardBody>
        </Card>
      </RevealOnScroll>

      {/* Observation records */}
      <RevealOnScroll delay={0.15}>
        <Card className="overflow-hidden rounded-xl">
          <CardHeader className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-primary" aria-hidden />
                Observation records
              </CardTitle>

              <p className="mt-1 text-xs text-fg-muted">
                Detailed records, ordered by the latest available observations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">
                {items.length.toLocaleString()}{" "}
                {items.length === 1 ? "record" : "records"}
              </Badge>

              {isFiltered ? (
                <Badge tone="primary" className="capitalize">
                  {activeQuality}
                </Badge>
              ) : null}
            </div>
          </CardHeader>

          <CardBody className="p-0">
            {items.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title={
                    isFiltered
                      ? "No observations in this quality category"
                      : "No observations available"
                  }
                  description={
                    isFiltered
                      ? "Try another quality filter or return to all observations."
                      : "New observations will appear here when they are recorded."
                  }
                  illustration="/images/empty-states/no-observations.svg"
                  illustrationAlt="No observations"
                  className="mx-auto max-w-lg"
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table className="min-w-[850px]">
                    <THead>
                      <TR className="hover:bg-transparent">
                        <TH className="pl-5">Observed at</TH>
                        <TH>Observation ID</TH>
                        <TH>Device</TH>
                        <TH>Quality state</TH>
                        <TH>Score</TH>
                        <TH className="pr-5 text-right">Details</TH>
                      </TR>
                    </THead>

                    <TBody>
                      {items.map((observation) => {
                        const observedAt = formatObservedAt(
                          observation.observed_at
                        );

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

                                <div>
                                  <p className="text-sm font-medium text-fg">
                                    {observedAt.date}
                                  </p>

                                  <p className="mt-0.5 text-xs tabular-nums text-fg-muted">
                                    {observedAt.time}
                                  </p>
                                </div>
                              </div>
                            </TD>

                            <TD className="max-w-[220px]">
                              <span
                                title={observation.device_observation_id}
                                className="block truncate font-mono text-xs text-fg-muted"
                              >
                                {observation.device_observation_id}
                              </span>
                            </TD>

                            <TD>
                              <div className="flex items-center gap-2">
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                                  <Waves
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
                                tone={getQualityTone(
                                  observation.quality_state
                                )}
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
                                aria-label={`View observation ${observation.device_observation_id}`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-fg-muted transition-all duration-fast hover:border-primary/40 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
                </div>

                <div className="flex flex-col gap-2 border-t border-border bg-surface-alt/50 px-4 py-3 text-xs text-fg-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p>
                    Showing{" "}
                    <span className="font-semibold tabular-nums text-fg">
                      {items.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold tabular-nums text-fg">
                      {page.items.length}
                    </span>{" "}
                    loaded observations
                  </p>

                  <p className="flex items-center gap-1.5">
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden
                    />
                    Select a record to inspect its details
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
