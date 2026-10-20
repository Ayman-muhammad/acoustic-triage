import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { observations } from "@/lib/api/endpoints";
import type { CursorPage, Observation } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ObservationsPage() {
  const session = await getSession();
  if (!session) return null;
  const ctx = { cookie: session.cookie, csrf: session.csrf };

  let page: CursorPage<Observation>;
  try {
    page = await observations.list(ctx, { limit: 50 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load observations"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-fg">Observations</h1>
        <p className="text-sm text-fg-muted">
          Newest first. Cursor pagination is enabled on the backend; this page
          shows the first 50.
        </p>
      </header>

      <Card>
        <CardBody className="p-0">
          {page.items.length === 0 ? (
            <EmptyState
              title="No observations yet"
              description="Once a device or the edge simulator sends telemetry, observations will appear here."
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
                {page.items.map((o) => (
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
                    <TD>
                      {o.score !== null ? o.score.toFixed(3) : "—"}{" "}
                      {o.score_semantic ? (
                        <span className="text-xs text-fg-subtle">
                          ({o.score_semantic})
                        </span>
                      ) : null}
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
    </div>
  );
}