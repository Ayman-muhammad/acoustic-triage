import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody } from "@/components/ui/card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { audit } from "@/lib/api/endpoints";
import type { AuditEvent, Page } from "@/lib/api/types";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-lg font-semibold text-fg">Audit log</h1>
        <p className="text-sm text-fg-muted">
          Immutable record of consequential actions. Admins see all events;
          nurses see their own; viewers see nothing.
        </p>
      </header>

      <Card>
        <CardBody className="p-0">
          {page.items.length === 0 ? (
            <EmptyState
              title="No audit events visible to your account"
              description="If you are a viewer, this is expected. Admins see all events and nurses see their own."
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
                {page.items.map((e) => (
                  <TR key={e.id}>
                    <TD className="whitespace-nowrap">{formatDateTime(e.created_at)}</TD>
                    <TD className="font-mono text-xs">{e.action}</TD>
                    <TD>
                      <Badge tone={e.outcome === "success" ? "success" : e.outcome === "denied" ? "warning" : "danger"}>
                        {e.outcome}
                      </Badge>
                    </TD>
                    <TD className="text-fg-muted">
                      {e.target_type ? `${e.target_type}:${e.target_id?.slice(0, 8) ?? "—"}` : "—"}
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
    </div>
  );
}