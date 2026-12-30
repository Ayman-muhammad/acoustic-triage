import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  ClipboardList,
  Eye,
  FileSearch,
  ShieldAlert,
  XCircle
} from "lucide-react";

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

const STATUS_LABEL: Record<TriageStatus, string> = {
  pending: "Pending",
  in_review: "In review",
  reviewed: "Reviewed",
  escalated: "Escalated",
  dismissed: "Dismissed"
};

const STATUS_DESCRIPTION: Record<TriageStatus, string> = {
  pending: "Awaiting an initial review",
  in_review: "Currently being investigated",
  escalated: "Requires further attention",
  reviewed: "Review completed",
  dismissed: "Closed without further action"
};

const STATUS_ICON = {
  pending: Clock3,
  in_review: Eye,
  reviewed: CheckCircle2,
  escalated: ShieldAlert,
  dismissed: XCircle
};

export default async function TriagePage() {
  const session = await getSession();

  if (!session) return null;
  if (session.user.role === "viewer") return <PermissionDenied />;

  const ctx = {
    cookie: session.cookie,
    csrf: session.csrf
  };

  let page: Page<TriageRecord>;

  try {
    page = await triage.list(ctx, { limit: 200 });
  } catch (err) {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Triage queue"
          description="Review and manage observations requiring attention."
          icon={ShieldAlert}
          tone="warning"
        />

        <EmptyState
          title="Unable to load triage queue"
          description={
            err instanceof Error ? err.message : "Unknown error"
          }
        />
      </div>
    );
  }

  const grouped: Record<TriageStatus, TriageRecord[]> = {
    pending: [],
    in_review: [],
    reviewed: [],
    escalated: [],
    dismissed: []
  };

  for (const record of page.items) {
    grouped[record.status].push(record);
  }

  const orderedStatuses: TriageStatus[] = [
    "pending",
    "in_review",
    "escalated",
    "reviewed",
    "dismissed"
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        title="Triage queue"
        description="Review flagged observations, track investigation progress, and manage triage decisions."
        icon={ShieldAlert}
        tone="warning"
        actions={
          <Badge tone="info" className="gap-1.5 px-3 py-1.5">
            <span
              className="h-1.5 w-1.5 rounded-full bg-info"
              aria-hidden
            />
            Decision support
          </Badge>
        }
      />

      {/* Triage context */}
      <RevealOnScroll delay={0.04}>
        <section className="relative overflow-hidden rounded-xl border border-border bg-surface p-5 shadow-elevation-1 sm:p-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-warning/5 blur-3xl"
          />

          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/10 text-warning">
                  <ClipboardList className="h-4 w-4" aria-hidden />
                </span>

                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-warning">
                  Investigation workflow
                </span>
              </div>

              <h2 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                Observation triage
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-fg-muted">
                A centralized workspace for reviewing observations,
                following investigation progress, and tracking decisions
                across the triage workflow.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-lg border border-border bg-surface-alt/60 px-4 py-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <FileSearch className="h-4 w-4" aria-hidden />
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-fg-muted">
                  Records retrieved
                </p>

                <p className="mt-0.5 text-lg font-semibold tabular-nums text-fg">
                  {page.items.length.toLocaleString()}
                  <span className="ml-1 text-xs font-normal text-fg-muted">
                    / 200 max
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-5 flex items-start gap-2 border-t border-border pt-4">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-warning"
              aria-hidden
            />

            <p className="text-xs leading-5 text-fg-muted">
              Triage provides decision support only. It is not a medical
              diagnosis or a substitute for professional assessment.
            </p>
          </div>
        </section>
      </RevealOnScroll>

      {/* Workflow metrics */}
      <section aria-label="Triage workflow metrics">
        <div className="mb-3 flex flex-col gap-1">
          <h2 className="text-sm font-semibold text-fg">
            Workflow overview
          </h2>

          <p className="text-xs text-fg-muted">
            Distribution of records across their current triage statuses.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <RevealOnScroll delay={0.05}>
            <KpiCard
              label="Pending"
              value={grouped.pending.length.toLocaleString()}
              hint="Awaiting review"
              tone="warning"
              imageSrc="/images/kpi/triage.svg"
              imageAlt="Pending reviews"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.1}>
            <KpiCard
              label="In review"
              value={grouped.in_review.length.toLocaleString()}
              hint="Under investigation"
              tone="info"
              imageSrc="/images/kpi/triage.svg"
              imageAlt="Records in review"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.15}>
            <KpiCard
              label="Escalated"
              value={grouped.escalated.length.toLocaleString()}
              hint="Requires further attention"
              tone="danger"
              imageSrc="/images/kpi/triage.svg"
              imageAlt="Escalated records"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.2}>
            <KpiCard
              label="Reviewed"
              value={grouped.reviewed.length.toLocaleString()}
              hint="Review completed"
              tone="success"
              imageSrc="/images/kpi/quality.svg"
              imageAlt="Reviewed records"
              className="h-full rounded-xl"
            />
          </RevealOnScroll>

          <RevealOnScroll delay={0.25}>
            <KpiCard
              label="Dismissed"
              value={grouped.dismissed.length.toLocaleString()}
              hint="Closed without further action"
              tone="neutral"
              imageSrc="/images/kpi/system.svg"
              imageAlt="Dismissed records"
              className="col-span-2 h-full rounded-xl sm:col-span-1"
            />
          </RevealOnScroll>
        </div>
      </section>

      {/* Workflow sections */}
      {page.items.length === 0 ? (
        <RevealOnScroll delay={0.15}>
          <Card className="overflow-hidden rounded-xl">
            <CardBody className="p-5">
              <EmptyState
                title="Triage queue is empty"
                description="Nothing is awaiting review. New records will appear here when they enter the triage workflow."
                illustration="/images/empty-states/no-triage.svg"
                illustrationAlt="Empty triage queue"
                className="mx-auto max-w-lg"
              />
            </CardBody>
          </Card>
        </RevealOnScroll>
      ) : (
        <section aria-label="Triage records" className="space-y-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold text-fg">
              Triage records
            </h2>

            <p className="text-xs text-fg-muted">
              Records grouped by their current workflow status.
            </p>
          </div>

          {orderedStatuses.map((status, idx) => {
            const rows = grouped[status];

            if (rows.length === 0) return null;

            const StatusIcon = STATUS_ICON[status];

            return (
              <RevealOnScroll
                key={status}
                delay={0.2 + idx * 0.05}
              >
                <Card className="overflow-hidden rounded-xl">
                  <CardHeader className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-fg-muted">
                        <StatusIcon
                          className="h-4 w-4"
                          aria-hidden
                        />
                      </div>

                      <div>
                        <CardTitle className="text-sm">
                          {STATUS_LABEL[status]}
                        </CardTitle>

                        <p className="mt-0.5 text-xs text-fg-muted">
                          {STATUS_DESCRIPTION[status]}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        tone={STATUS_TONE[status]}
                        className="capitalize"
                      >
                        {STATUS_LABEL[status]}
                      </Badge>

                      <Badge tone="neutral">
                        {rows.length.toLocaleString()}{" "}
                        {rows.length === 1 ? "record" : "records"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardBody className="p-0">
                    <div className="overflow-x-auto">
                      <Table className="min-w-[760px]">
                        <THead>
                          <TR className="hover:bg-transparent">
                            <TH className="pl-5">Created</TH>
                            <TH>Observation</TH>
                            <TH>Reviewer</TH>
                            <TH>Notes</TH>
                            <TH className="pr-5 text-right">Details</TH>
                          </TR>
                        </THead>

                        <TBody>
                          {rows.map((record) => (
                            <TR key={record.id} className="group">
                              <TD className="whitespace-nowrap py-4 pl-5">
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-fg-muted">
                                    <Clock3
                                      className="h-4 w-4"
                                      aria-hidden
                                    />
                                  </div>

                                  <span className="text-sm text-fg-muted">
                                    {formatDateTime(record.created_at)}
                                  </span>
                                </div>
                              </TD>

                              <TD>
                                <span
                                  title={record.observation_id}
                                  className="inline-flex items-center rounded-md border border-border bg-surface-alt/60 px-2 py-1 font-mono text-xs font-medium text-fg"
                                >
                                  {record.observation_id.slice(0, 8)}
                                </span>
                              </TD>

                              <TD>
                                {record.reviewer_id ? (
                                  <span
                                    title={record.reviewer_id}
                                    className="inline-flex items-center rounded-md bg-primary-soft px-2 py-1 font-mono text-xs text-primary"
                                  >
                                    {record.reviewer_id.slice(0, 8)}
                                  </span>
                                ) : (
                                  <span className="text-sm text-fg-muted">
                                    Unassigned
                                  </span>
                                )}
                              </TD>

                              <TD className="max-w-[280px]">
                                <span
                                  title={record.notes || undefined}
                                  className="block max-w-[280px] truncate text-sm text-fg-muted"
                                >
                                  {record.notes || "No notes added"}
                                </span>
                              </TD>

                              <TD className="pr-5 text-right">
                                <Link
                                  href={`/triage/${record.id}`}
                                  aria-label={`View triage record ${record.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-fg-muted transition-all duration-fast hover:border-primary/40 hover:bg-primary-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                                >
                                  View
                                  <ArrowUpRight
                                    className="h-3.5 w-3.5 transition-transform duration-fast group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                    aria-hidden
                                  />
                                </Link>
                              </TD>
                            </TR>
                          ))}
                        </TBody>
                      </Table>
                    </div>

                    <div className="flex items-center justify-between border-t border-border bg-surface-alt/50 px-4 py-3 text-xs text-fg-muted sm:px-5">
                      <span>
                        {rows.length.toLocaleString()}{" "}
                        {rows.length === 1 ? "record" : "records"} in this stage
                      </span>

                      <span className="font-medium text-fg-muted">
                        {STATUS_LABEL[status]}
                      </span>
                    </div>
                  </CardBody>
                </Card>
              </RevealOnScroll>
            );
          })}
        </section>
      )}
    </div>
  );
}
