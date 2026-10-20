import Link from "next/link";
import { Activity } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { FilterChips } from "@/components/feedback/filter-chips";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { observations } from "@/lib/api/endpoints";
import type { CursorPage, Observation } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatScore } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ quality?: string }>;
}

export default async function ObservationsPage({ searchParams }: PageProps) {
  const { quality } = await searchParams;
  const session = await getSession();
  if (!session) return null;
  const ctx = { cookie: session.cookie, csrf: session.csrf };

  let page: CursorPage<Observation>;
  try {
    page = await observations.list(ctx, { limit: 100 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load observations"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  const items = quality
    ? page.items.filter((o) => o.quality_state === quality)
    : page.items;

  const counts = {
    good: items.filter((o) => o.quality_state === "good").length,
    degraded: items.filter((o) => o.quality_state === "degraded").length,
    invalid: items.filter((o) => o.quality_state === "invalid").length
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Observations"
        description={`Newest first. Showing the most recent ${page.items.length}.`}
        icon={Activity}
        tone="primary"
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <RevealOnScroll delay={0.00}>
          <KpiCard
            label="Loaded"
            value={items.length}
            imageSrc="/images/kpi/observations.svg"
            imageAlt="Observations"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="Good quality"
            value={counts.good}
            tone="success"
            imageSrc="/images/kpi/quality.svg"
            imageAlt="Good quality"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.10}>
          <KpiCard
            label="Degraded"
            value={counts.degraded}
            tone="warning"
            imageSrc="/images/kpi/system.svg"
            imageAlt="Degraded"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.15}>
          <KpiCard
            label="Invalid"
            value={counts.invalid}
            tone="danger"
            imageSrc="/images/kpi/triage.svg"
            imageAlt="Invalid"
          />
        </RevealOnScroll>
      </section>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Filter by quality
        </p>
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

      <RevealOnScroll delay={0.20}>
        <Card>
          <CardBody className="p-0">
            {items.length === 0 ? (
              <EmptyState
                title="No observations match this filter"
                description="Change the filter or wait for new observations to arrive."
                illustration="/images/empty-states/no-observations.svg"
                illustrationAlt="No observations"
                className="m-5"
              />
            ) : (
              <Table>
                <THead>
                  <TR>
                    <TH>Observed at</TH>
                    <TH>Observation id</TH>
                    <TH>Device</TH>
                    <TH>Quality</TH>
                    <TH>Score</TH>
                    <TH className="text-right">Detail</TH>
                  </TR>
                </THead>
                <TBody>
                  {items.map((o) => (
                    <TR key={o.id}>
                      <TD className="whitespace-nowrap">
                        {new Date(o.observed_at).toLocaleString()}
                      </TD>
                      <TD className="font-mono text-xs">
                        {o.device_observation_id}
                      </TD>
                      <TD className="font-mono text-xs">
                        {o.device_pk.slice(0, 8)}
                      </TD>
                      <TD>
                        <Badge
                          tone={
                            o.quality_state === "good"
                              ? "success"
                              : o.quality_state === "degraded"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {o.quality_state}
                        </Badge>
                      </TD>
                      <TD className="tabular-nums">
                        {formatScore(o.score, o.score_semantic)}
                      </TD>
                      <TD className="text-right">
                        <Link
                          href={`/observations/${o.id}`}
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