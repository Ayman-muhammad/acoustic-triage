import { notFound } from "next/navigation";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { ApiRequestError } from "@/lib/api/client";
import { observations } from "@/lib/api/endpoints";
import type { ObservationDetail } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 border-b border-border py-2 last:border-b-0">
      <dt className="text-xs uppercase tracking-wide text-fg-muted">{label}</dt>
      <dd className="col-span-2 text-sm text-fg">{value}</dd>
    </div>
  );
}

export default async function ObservationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;
  const ctx = { cookie: session.cookie, csrf: session.csrf };

  let obs: ObservationDetail;
  try {
    obs = await observations.get(id, ctx);
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) {
      notFound();
    }
    return (
      <ErrorState
        title="Unable to load observation"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-fg">
            Observation {obs.device_observation_id}
          </h1>
          <p className="text-sm text-fg-muted">
            Captured {new Date(obs.observed_at).toLocaleString()}
          </p>
        </div>
        {obs.triage_status ? (
          <Badge tone="info">Triage: {obs.triage_status}</Badge>
        ) : null}
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardBody>
          <dl>
            <Row label="Internal id" value={<code className="font-mono text-xs">{obs.id}</code>} />
            <Row label="Device" value={<code className="font-mono text-xs">{obs.device_pk}</code>} />
            <Row label="Quality state" value={<Badge>{obs.quality_state}</Badge>} />
            <Row label="Ingested at" value={new Date(obs.ingested_at).toLocaleString()} />
            <Row label="Model" value={obs.model_id ? `${obs.model_id}@${obs.model_version}` : "—"} />
            <Row
              label="Score"
              value={
                obs.score !== null ? (
                  <>
                    {obs.score.toFixed(4)}{" "}
                    {obs.score_semantic ? (
                      <span className="text-xs text-fg-subtle">
                        ({obs.score_semantic})
                      </span>
                    ) : null}
                  </>
                ) : (
                  "—"
                )
              }
            />
          </dl>
        </CardBody>
      </Card>

      {obs.feature_vector ? (
        <Card>
          <CardHeader>
            <CardTitle>Derived features</CardTitle>
          </CardHeader>
          <CardBody>
            <pre className="overflow-x-auto rounded-md bg-surface-alt p-3 text-xs">
              {JSON.stringify(obs.feature_vector, null, 2)}
            </pre>
          </CardBody>
        </Card>
      ) : null}

      {obs.inference ? (
        <Card>
          <CardHeader>
            <CardTitle>Model inference</CardTitle>
          </CardHeader>
          <CardBody>
            <dl>
              <Row label="Model" value={`${obs.inference.model_id}@${obs.inference.model_version}`} />
              <Row label="Produced at" value={new Date(obs.inference.produced_at).toLocaleString()} />
            </dl>
            <pre className="mt-3 overflow-x-auto rounded-md bg-surface-alt p-3 text-xs">
              {JSON.stringify(obs.inference.output, null, 2)}
            </pre>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <p className="text-sm text-fg-muted">
              No model inference has been recorded for this observation.
            </p>
          </CardBody>
        </Card>
      )}
    </div>
  );
}