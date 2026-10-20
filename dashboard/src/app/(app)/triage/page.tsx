import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PermissionDenied } from "@/components/feedback/permission-denied";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { triage } from "@/lib/api/endpoints";
import type { Page, TriageRecord, TriageStatus } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

const STATUS_TONE: Record<
  TriageStatus,
  "neutral" | "info" | "success" | "warning" | "danger"
> = {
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
    page = await triage.list(ctx, { limit: 200 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load triage queue"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  const grouped: Record<TriageStatus, TriageRecord[]> = {
    pending: [],
    in_review: [],
    reviewed: [],
    escalated: [],
    dismissed: []
  };
  for (const r of page.items) grouped[r.status].push(r);

  const orderedStatuses: TriageStatus[] = [
    "pending",
    "in_review",
    "escalated",
    "reviewed",
    "dismissed"
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Triage queue"
        description="Decision support only. Not a diagnosis."
        icon={ShieldAlert}
        tone="warning"
      />

      <section className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <RevealOnScroll delay={0.00}>
          <KpiCard
            label="Pending"
            value={grouped.pending.length}
            tone="warning"
            imageSrc="/images/kpi/triage.svg"
            imageAlt="Pending"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="In review"
            value={grouped.in_review.length}
            tone="info"
            imageSrc="/images/kpi/triage.svg"
            imageAlt="In review"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.10}>
          <KpiCard
            label="Reviewed"
            value={grouped.reviewed.length}
            tone="success"
            imageSrc="/images/kpi/quality.svg"
            imageAlt="Reviewed"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.15}>
          <KpiCard
            label="Escalated"
            value={grouped.escalated.length}
            tone="danger"
            imageSrc="/images/kpi/triage.svg"
            imageAlt="Escalated"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.20}>
          <KpiCard
            label="Dismissed"
            value={grouped.dismissed.length}
            imageSrc="/images/kpi/system.svg"
            imageAlt="Dismissed"
          />
        </RevealOnScroll>
      </section>

      {page.items.length === 0 ? (
        <EmptyState
          title="Triage queue is empty"
          description="Nothing is awaiting review."
          illustration="/images/empty-states/no-triage.svg"
          illustrationAlt="Empty triage queue"
        />
      ) : (
        orderedStatuses.map((status, idx) => {
          const rows = grouped[status];
          if (rows.length === 0) return null;
          return (
            <RevealOnScroll key={status} delay={0.25 + idx * 0.05}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <span className="flex items-center gap-2">
                      <Badge tone={STATUS_TONE[status]}>{status}</Badge>
                      <span className="text-xs font-normal text-fg-muted">
                        {rows.length} record{rows.length === 1 ? "" : "s"}
                      </span>
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardBody className="p-0">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Created</TH>
                        <TH>Observation</TH>
                        <TH>Reviewer</TH>
                        <TH>Notes</TH>
                        <TH className="text-right">Detail</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {rows.map((r) => (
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
                </CardBody>
              </Card>
            </RevealOnScroll>
          );
        })
      )}
    </div>
  );
}