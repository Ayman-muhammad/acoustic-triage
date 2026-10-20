import { EmptyState } from "@/components/feedback/empty-state";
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
        <header>
          <h1 className="text-lg font-semibold text-fg">Analytics</h1>
          <p className="text-sm text-fg-muted">
            Observation volume and quality distribution.
          </p>
        </header>
        <EmptyState
          title="Not enough data yet"
          description="Charts appear once observations have been received. Run the edge simulator to populate the system."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-fg">Analytics</h1>
        <p className="text-sm text-fg-muted">
          Observation volume and quality distribution over the most recent
          {` ${page.items.length} `}observations.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Observation volume</CardTitle>
        </CardHeader>
        <CardBody>
          <ObservationsChart observations={page.items} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Quality distribution</CardTitle>
        </CardHeader>
        <CardBody>
          <QualitySummary observations={page.items} />
        </CardBody>
      </Card>
    </div>
  );
}