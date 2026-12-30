import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight
} from "lucide-react";
import { redirect } from "next/navigation";

import { getSessionForPublicPage } from "@/lib/auth/session";

const features = [
  {
    number: "01",
    title: "Acoustic monitoring",
    description:
      "A structured workspace for reviewing acoustic observations and their associated signal information."
  },
  {
    number: "02",
    title: "Organised triage workflows",
    description:
      "Bring observations, review status, and triage records together in one consistent interface."
  },
  {
    number: "03",
    title: "Accountability by design",
    description:
      "Role-aware access and auditable activity support transparent and accountable research workflows."
  }
];

const workflow = [
  {
    number: "01",
    title: "Review incoming observations",
    description:
      "Access and organise available research records."
  },
  {
    number: "02",
    title: "Inspect acoustic information",
    description:
      "Review the available signal information within the research workflow."
  },
  {
    number: "03",
    title: "Record review activity",
    description:
      "Maintain structured records of review and triage activity."
  }
];

const previewMetrics = [
  { label: "Observations", value: "Records" },
  { label: "Review status", value: "Workflow" },
  { label: "Activity", value: "Audit" }
];

const previewStages = [
  "Observation review",
  "Signal inspection",
  "Research record"
];

export default async function HomePage() {
  const session = await getSessionForPublicPage();

  if (session) {
    redirect("/overview");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-canvas text-fg">
      {/* Navigation */}
      <header className="relative z-20 border-b border-border bg-surface">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="A-Triage home"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-navy text-white">
              <Activity size={20} strokeWidth={2} />
            </span>

            <span>
              <span className="block text-base font-bold tracking-tight text-fg">
                A-Triage
              </span>
              <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-fg-muted">
                Acoustic research
              </span>
            </span>
          </Link>

          <nav
            className="flex items-center gap-2 sm:gap-3"
            aria-label="Main navigation"
          >
            <Link
              href="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-sm font-semibold text-fg-muted transition-colors hover:bg-surface-alt hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg shadow-elevation-1 transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Get started
              <ArrowUpRight size={15} />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -right-40 -top-48 size-[560px] rounded-full bg-primary-soft/50 blur-3xl" />
          <div className="absolute -left-48 top-64 size-[420px] rounded-full bg-info-soft/30 blur-3xl" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:px-10 lg:pb-28 lg:pt-24">
          <div className="max-w-2xl">
            <p className="mb-6 inline-flex items-center rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
              Acoustic research workspace
            </p>

            <h1 className="max-w-2xl text-4xl font-bold leading-[1.08] tracking-[-0.045em] text-fg sm:text-5xl lg:text-[3.8rem]">
              Bring clarity to
              <span className="block text-primary">
                acoustic research.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-fg-muted sm:text-lg">
              A-Triage brings acoustic observations, review workflows,
              and research records together in one organised workspace.
              Designed to support consistent review and transparent
              oversight.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-fg shadow-elevation-2 transition-all hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-elevation-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Create an account
                <ArrowRight size={17} />
              </Link>

              <Link
                href="/login"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border-strong bg-surface px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-primary/40 hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Sign in to your workspace
              </Link>
            </div>

            <div className="mt-10 grid max-w-xl grid-cols-1 gap-4 border-t border-border pt-6 sm:grid-cols-3">
              <div>
                <p className="text-sm font-semibold text-fg">
                  Controlled access
                </p>
                <p className="mt-1 text-sm leading-5 text-fg-muted">
                  Role-aware permissions
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-fg">
                  Auditable workflows
                </p>
                <p className="mt-1 text-sm leading-5 text-fg-muted">
                  Structured activity records
                </p>
              </div>

              <div>
                <p className="text-sm font-semibold text-fg">
                  Research-focused
                </p>
                <p className="mt-1 text-sm leading-5 text-fg-muted">
                  Organised acoustic review
                </p>
              </div>
            </div>
          </div>

          {/* Interface preview */}
          <div className="relative mx-auto w-full max-w-[620px] lg:ml-auto">
            <div
              aria-hidden="true"
              className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-primary/15 via-info-soft/30 to-transparent blur-2xl"
            />

            <div className="relative overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111d35] p-3 shadow-[0_28px_90px_-28px_rgba(15,30,60,0.48)] sm:rounded-3xl sm:p-4">
              {/* Preview header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-2 pb-4 pt-1">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                    <Activity size={17} />
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      A-Triage workspace
                    </p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Research interface preview
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                  Preview
                </span>
              </div>

              <div className="grid grid-cols-[48px_1fr] gap-3 pt-4 sm:grid-cols-[60px_1fr] sm:gap-4">
                {/* Illustrative sidebar */}
                <aside
                  aria-label="Illustrative dashboard navigation"
                  className="flex flex-col items-center gap-4 rounded-xl bg-white/[0.045] py-4"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/30 text-blue-200">
                    <Activity size={17} />
                  </span>

                  <span className="flex size-8 items-center justify-center rounded-lg text-slate-400">
                    <span className="h-4 w-4 rounded border-2 border-current" />
                  </span>

                  <span className="flex size-8 items-center justify-center rounded-lg text-slate-400">
                    <span className="h-4 w-4 rounded-full border-2 border-current" />
                  </span>

                  <span className="flex size-8 items-center justify-center rounded-lg text-slate-400">
                    <span className="h-4 w-4 rounded-sm border-2 border-current" />
                  </span>
                </aside>

                <div className="min-w-0 space-y-3 pb-1">
                  {/* Overview heading */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">
                        Workspace
                      </p>
                      <h2 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
                        Research overview
                      </h2>
                    </div>

                    <span className="rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs font-medium text-slate-200">
                      Overview
                    </span>
                  </div>

                  {/* Preview metrics */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {previewMetrics.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-white/10 bg-white/[0.055] p-3"
                      >
                        <p className="text-xs font-medium text-slate-300">
                          {item.label}
                        </p>
                        <p className="mt-2 text-sm font-semibold text-white">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Acoustic signal panel */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.055] p-3 sm:p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Signal review workspace
                        </p>
                        <p className="mt-1 text-xs text-slate-300">
                          Illustrative acoustic signal display
                        </p>
                      </div>

                      <span className="rounded-md border border-blue-300/20 bg-blue-300/10 px-2 py-1 text-xs font-medium text-blue-200">
                        Signal
                      </span>
                    </div>

                    <div className="mt-4 flex h-24 items-center justify-center overflow-hidden rounded-lg bg-[#0b1529] px-2 sm:h-28 sm:px-4">
                      <svg
                        viewBox="0 0 520 100"
                        role="img"
                        aria-label="Illustrative acoustic waveform"
                        className="h-full w-full"
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <linearGradient
                            id="wave-gradient"
                            x1="0"
                            x2="1"
                          >
                            <stop offset="0%" stopColor="#60a5fa" />
                            <stop offset="100%" stopColor="#5eead4" />
                          </linearGradient>
                        </defs>

                        {Array.from({ length: 65 }, (_, index) => {
                          const height =
                            9 +
                            Math.abs(
                              Math.sin(index * 0.57) *
                                Math.cos(index * 0.19)
                            ) *
                              68;

                          return (
                            <rect
                              key={index}
                              x={index * 8 + 1}
                              y={(100 - height) / 2}
                              width="3.5"
                              height={height}
                              rx="1.75"
                              fill="url(#wave-gradient)"
                              opacity={0.45 + (index % 4) * 0.12}
                            />
                          );
                        })}
                      </svg>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 text-xs font-medium text-slate-300">
                      <span>Illustrative signal</span>
                      <span>Research interface</span>
                    </div>
                  </div>

                  {/* Workflow panel */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.055] p-3 sm:p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm font-semibold text-white">
                        Review workflow
                      </p>
                      <span className="text-xs font-medium text-slate-300">
                        Example
                      </span>
                    </div>

                    <div className="space-y-3">
                      {previewStages.map((label, index) => (
                        <div
                          key={label}
                          className="flex items-center gap-3"
                        >
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-blue-200">
                            {index + 1}
                          </span>

                          <span className="text-xs font-medium text-slate-200">
                            {label}
                          </span>

                          <span className="ml-auto h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
                            <span
                              className="block h-full rounded-full bg-blue-400"
                              style={{
                                width: `${88 - index * 18}%`
                              }}
                            />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <p className="px-1 pb-1 pt-4 text-center text-xs text-slate-300">
                Illustrative interface only. Not a live clinical dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Platform capabilities */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              Platform capabilities
            </p>

            <h2 className="mt-4 text-3xl font-bold tracking-tight text-fg sm:text-4xl">
              Designed around the research process.
            </h2>

            <p className="mt-4 text-base leading-7 text-fg-muted">
              Keep the important parts of acoustic research connected,
              organised, and easier to review.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="rounded-2xl border border-border bg-canvas p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-elevation-3 sm:p-7"
              >
                <p className="text-xs font-bold tracking-widest text-primary">
                  {feature.number}
                </p>

                <h3 className="mt-7 text-lg font-semibold tracking-tight text-fg">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-fg-muted">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-10 lg:py-24">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
            How it works
          </p>

          <h2 className="mt-4 max-w-lg text-3xl font-bold tracking-tight text-fg sm:text-4xl">
            From observation to organised review.
          </h2>

          <p className="mt-4 max-w-xl text-base leading-7 text-fg-muted">
            A-Triage provides a shared workspace for managing research
            observations and the activity around them.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-elevation-2 sm:p-8">
          <div className="space-y-6">
            {workflow.map((item) => (
              <div key={item.number} className="flex gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-sm font-bold text-primary">
                  {item.number}
                </div>

                <div className="flex-1 border-b border-border pb-6 last:border-0 last:pb-0">
                  <p className="font-semibold text-fg">
                    {item.title}
                  </p>

                  <p className="mt-2 text-sm leading-7 text-fg-muted">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="px-5 pb-16 sm:px-8 lg:px-10 lg:pb-24">
        <div className="mx-auto max-w-7xl rounded-3xl bg-navy px-6 py-12 text-center shadow-elevation-3 sm:px-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
            Get started
          </p>

          <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Bring your research workflow into focus.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-slate-200">
            Create an account to access the A-Triage research workspace.
            New accounts begin with read-only access.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-navy transition-colors hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
            >
              Create an account
              <ArrowRight size={17} />
            </Link>

            <Link
              href="/login"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-sm text-fg-muted sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-fg">A-Triage</span>
            <span>· Acoustic research workspace</span>
          </div>

          <p>
            Research use only. Not intended for diagnosis or clinical
            decision-making.
          </p>
        </div>
      </footer>
    </main>
  );
}
