import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { triage } from "@/lib/api/endpoints";
import type { Page, TriageRecord, TriageStatus } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<TriageStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  pending: "warning",
  in_review: "info",
  reviewed: "success",
  escalated: "danger",
  dismissed: "neutral"
};

export default async function TriagePage() {
  const session = await getSession();
  if (!session) return null;
  if (session.user.role === "viewer") return <PermissionDenied />;

  const ctx = { cookie: session.cookie, csrf: session.csrf };
  let page: Page<TriageRecord>;
  try {
    page = await triage.list(ctx, { limit: 100 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load triage queue"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-fg">Triage queue</h1>
        <p className="text-sm text-fg-muted">
          Observations awaiting review. Decision support only; not a diagnosis.
        </p>
      </header>

      <Card>
        <CardBody className="p-0">
          {page.items.length === 0 ? (
            <EmptyState
              title="Triage queue is empty"
              description="Nothing is awaiting review."
              className="m-5"
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Created</TH>
                  <TH>Observation</TH>
                  <TH>Reviewer</TH>
                  <TH>Status</TH>
                  <TH>Notes</TH>
                  <TH className="text-right">Detail</TH>
                </TR>
              </THead>
              <TBody>
                {page.items.map((r) => (
                  <TR key={r.id}>
                    <TD className="whitespace-nowrap">
                      {formatDateTime(r.created_at)}
                    </TD>
                    <TD className="font-mono text-xs">
                      {r.observation_id.slice(0, 8)}
                    </TD>
                    <TD className="font-mono text-xs">
                      {r.reviewer_id ? r.reviewer_id.slice(0, 8) : "—"}
                    </TD>
                    <TD>
                      <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                    </TD>
                    <TD className="max-w-xs truncate text-fg-muted">
                      {r.notes || "—"}
                    </TD>
                    <TD className="text-right">
                      <Link
                        href={`/triage/${r.id}`}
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