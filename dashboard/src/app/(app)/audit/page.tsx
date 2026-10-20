import { ScrollText, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { FilterChips } from "@/components/feedback/filter-chips";
import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { audit } from "@/lib/api/endpoints";
import type { AuditEvent, Page } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ outcome?: string }>;
}

export default async function AuditPage({ searchParams }: PageProps) {
  const { outcome } = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const ctx = { cookie: session.cookie, csrf: session.csrf };
  let page: Page<AuditEvent>;
  try {
    page = await audit.list(ctx, { limit: 200 });
  } catch (err) {
    return (
      <EmptyState
        title="Unable to load audit log"
        description={err instanceof Error ? err.message : "Unknown error"}
      />
    );
  }

  const items = outcome
    ? page.items.filter((e) => e.outcome === outcome)
    : page.items;

  const successCount = items.filter((e) => e.outcome === "success").length;
  const failureCount = items.filter((e) => e.outcome === "failure").length;
  const deniedCount = items.filter((e) => e.outcome === "denied").length;

  const isAdmin = session.user.role === "admin";
  const isNurse = session.user.role === "nurse";
  const isViewer = session.user.role === "viewer";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description={
          isAdmin
            ? "You see every audit event in the system."
            : isNurse
            ? "You see your own audit events."
            : "You do not have access to audit events."
        }
        icon={ScrollText}
        tone="info"
      />

      {isAdmin ? (
        <div className="flex items-center gap-2 rounded-lg border border-info/30 bg-info-soft px-4 py-2 text-sm text-info">
          <ShieldCheck className="h-4 w-4" aria-hidden />
          <span className="font-medium">Admin view</span>
          <span className="text-fg-muted">
            — every audit event, from every actor, is visible here.
          </span>
        </div>
      ) : null}

      {isViewer ? (
        <EmptyState
          title="No audit events visible to your account"
          description="Viewers do not have access to the audit log. Contact an administrator if you believe this is a mistake."
          illustration="/images/empty-states/no-observations.svg"
          illustrationAlt="No audit events"
        />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <RevealOnScroll delay={0.00}>
              <KpiCard
                label="Success"
                value={successCount}
                tone="success"
                imageSrc="/images/kpi/audit.svg"
                imageAlt="Success"
              />
            </RevealOnScroll>
            <RevealOnScroll delay={0.05}>
              <KpiCard
                label="Failure"
                value={failureCount}
                tone="warning"
                imageSrc="/images/kpi/system.svg"
                imageAlt="Failure"
              />
            </RevealOnScroll>
            <RevealOnScroll delay={0.10}>
              <KpiCard
                label="Denied"
                value={deniedCount}
                tone="danger"
                imageSrc="/images/kpi/triage.svg"
                imageAlt="Denied"
              />
            </RevealOnScroll>
          </section>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Filter by outcome
            </p>
            <FilterChips
              basePath="/audit"
              param="outcome"
              chips={[
                { label: "All", value: null },
                { label: "Success", value: "success" },
                { label: "Failure", value: "failure" },
                { label: "Denied", value: "denied" }
              ]}
            />
          </div>

          <RevealOnScroll delay={0.15}>
            <Card>
              <CardBody className="p-0">
                {items.length === 0 ? (
                  <EmptyState
                    title="No audit events match this filter"
                    description={
                      isAdmin
                        ? "Try clearing the filter."
                        : "You see only your own events; try clearing the filter."
                    }
                    className="m-5"
                  />
                ) : (
                  <Table>
                    <THead>
                      <TR>
                        <TH>When</TH>
                        <TH>Action</TH>
                        <TH>Outcome</TH>
                        <TH>Target</TH>
                        <TH>Request ID</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {items.map((e) => (
                        <TR key={e.id}>
                          <TD className="whitespace-nowrap">
                            {formatDateTime(e.created_at)}
                          </TD>
                          <TD className="font-mono text-xs">{e.action}</TD>
                          <TD>
                            <Badge
                              tone={
                                e.outcome === "success"
                                  ? "success"
                                  : e.outcome === "denied"
                                  ? "warning"
                                  : "danger"
                              }
                            >
                              {e.outcome}
                            </Badge>
                          </TD>
                          <TD className="text-fg-muted">
                            {e.target_type
                              ? `${e.target_type}:${e.target_id?.slice(0, 8) ?? "—"}`
                              : "—"}
                          </TD>
                          <TD className="font-mono text-xs text-fg-subtle">
                            {e.request_id ?? "—"}
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </RevealOnScroll>
        </>
      )}
    </div>
  );
}