import { notFound } from "next/navigation";

import { ErrorState } from "@/components/feedback/error-state";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api/client";
import { ApiRequestError } from "@/lib/api/client";
import type { TriageRecord, TriageStatus } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

import { TransitionForm } from "./transition-form";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

const STATUS_TONE: Record<TriageStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "warning",
  in_review: "info",
  reviewed: "success",
  escalated: "danger",
  dismissed: "neutral"
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-3 border-b border-border py-2 last:border-b-0">
      <dt className="text-xs uppercase tracking-wide text-fg-muted">{label}</dt>
      <dd className="col-span-2 text-sm text-fg">{value}</dd>
    </div>
  );
}

export default async function TriageDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;
  if (session.user.role === "viewer") return <PermissionDenied />;

  const ctx = { cookie: session.cookie, csrf: session.csrf };
  let record: TriageRecord;
  try {
    record = await apiFetch<TriageRecord>(`/api/v1/triage/${id}`, {
      cookie: ctx.cookie
    });
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) notFound();
    return (
      <ErrorState
        title="Unable to load triage record"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-fg">Triage record</h1>
          <p className="text-sm text-fg-muted">
            Created {formatDateTime(record.created_at)}
          </p>
        </div>
        <Badge tone={STATUS_TONE[record.status]}>{record.status}</Badge>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Record</CardTitle>
        </CardHeader>
        <CardBody>
          <dl>
            <Row label="Observation" value={<code className="font-mono text-xs">{record.observation_id}</code>} />
            <Row label="Reviewer" value={record.reviewer_id ? <code className="font-mono text-xs">{record.reviewer_id}</code> : "unassigned"} />
            <Row label="Notes" value={record.notes || "—"} />
            <Row label="Updated" value={formatDateTime(record.updated_at)} />
          </dl>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transition status</CardTitle>
        </CardHeader>
        <CardBody>
          <TransitionForm observationId={record.observation_id} currentStatus={record.status} />
        </CardBody>
      </Card>
    </div>
  );
}