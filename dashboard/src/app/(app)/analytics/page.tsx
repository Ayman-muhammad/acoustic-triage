import { ClipboardList } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { observations } from "@/lib/api/endpoints";
import type { CursorPage, Observation } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";

import { ObservationsChart } from "./observations-chart";
import { QualitySummary } from "./quality-summary";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await getSession();
  if (!session) return null;
  const ctx = { cookie: session.cookie, csrf: session.csrf };

  let page: CursorPage<Observation>;
  try {
    page = await observations.list(ctx, { limit: 200 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load analytics"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  if (page.items.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Analytics"
          description="Observation volume and quality distribution."
          icon={ClipboardList}
          tone="success"
        />
        <EmptyState
          title="Not enough data yet"
          description="Charts appear once observations have been received."
          illustration="/images/empty-states/no-observations.svg"
          illustrationAlt="No data"
        />
      </div>
    );
  }

  const items = page.items;
  const withScore = items.filter((o) => o.score !== null);
  const avgScore =
    withScore.length > 0
      ? (
          withScore.reduce((sum, o) => sum + (o.score ?? 0), 0) /
          withScore.length
        ).toFixed(3)
      : "—";
  const high = items.filter(
    (o) => o.score !== null && o.score >= 0.5
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description={`Observation volume and quality distribution over the most recent ${items.length} observations.`}
        icon={ClipboardList}
        tone="success"
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <RevealOnScroll delay={0.00}>
          <KpiCard
            label="Observations analyzed"
            value={items.length}
            imageSrc="/images/kpi/observations.svg"
            imageAlt="Observations"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="Average score"
            value={avgScore}
            tone="info"
            hint="Mean calibrated probability across observations with a score"
            imageSrc="/images/kpi/quality.svg"
            imageAlt="Average score"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.10}>
          <KpiCard
            label="High-score observations"
            value={high}
            tone="warning"
            hint="Score >= 0.5 (needs review)"
            imageSrc="/images/kpi/triage.svg"
            imageAlt="High score"
          />
        </RevealOnScroll>
      </section>

      <RevealOnScroll delay={0.15}>
        <Card>
          <CardHeader>
            <CardTitle>Observation volume</CardTitle>
          </CardHeader>
          <CardBody>
            <ObservationsChart observations={items} />
          </CardBody>
        </Card>
      </RevealOnScroll>

      <RevealOnScroll delay={0.20}>
        <Card>
          <CardHeader>
            <CardTitle>Quality distribution</CardTitle>
          </CardHeader>
          <CardBody>
            <QualitySummary observations={items} />
          </CardBody>
        </Card>
      </RevealOnScroll>
    </div>
  );
}