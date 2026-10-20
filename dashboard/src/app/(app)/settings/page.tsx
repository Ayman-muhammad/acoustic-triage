import { Settings as SettingsIcon } from "lucide-react";

import { KpiCard } from "@/components/feedback/kpi-card";
import { PageHeader } from "@/components/layout/page-header";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) return null;

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "(not configured)";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Account details and safe configuration information."
        icon={SettingsIcon}
        tone="primary"
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RevealOnScroll delay={0.00}>
          <KpiCard
            label="Your role"
            value={session.user.role}
            imageSrc="/images/kpi/audit.svg"
            imageAlt="Your role"
          />
        </RevealOnScroll>
        <RevealOnScroll delay={0.05}>
          <KpiCard
            label="Member since"
            value={formatDateTime(session.user.created_at)}
            imageSrc="/images/kpi/system.svg"
            imageAlt="Member since"
          />
        </RevealOnScroll>
      </section>

      <RevealOnScroll delay={0.10}>
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardBody>
            <dl>
              <div className="grid grid-cols-3 gap-3 border-b border-border py-2">
                <dt className="text-xs uppercase tracking-wide text-fg-muted">Email</dt>
                <dd className="col-span-2 text-sm">{session.user.email}</dd>
              </div>
              <div className="grid grid-cols-3 gap-3 border-b border-border py-2">
                <dt className="text-xs uppercase tracking-wide text-fg-muted">Full name</dt>
                <dd className="col-span-2 text-sm">{session.user.full_name || "—"}</dd>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2">
                <dt className="text-xs uppercase tracking-wide text-fg-muted">Role</dt>
                <dd className="col-span-2 text-sm">{session.user.role}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </RevealOnScroll>

      <RevealOnScroll delay={0.15}>
        <Card>
          <CardHeader>
            <CardTitle>Configuration</CardTitle>
          </CardHeader>
          <CardBody>
            <p className="text-xs text-fg-muted">
              Only non-sensitive values are shown here. Secrets are never
              displayed in the dashboard.
            </p>
            <dl className="mt-3">
              <div className="grid grid-cols-3 gap-3 py-2">
                <dt className="text-xs uppercase tracking-wide text-fg-muted">API base URL</dt>
                <dd className="col-span-2 font-mono text-xs">{apiBase}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </RevealOnScroll>
    </div>
  );
}