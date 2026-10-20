import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/overview");

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="hidden w-1/2 flex-col justify-between bg-navy p-10 text-navy-fg lg:flex">
        <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          A-Triage
        </div>
        <div>
          <p className="text-2xl font-semibold leading-tight">
            Acoustic triage,
            <br />
            built for research.
          </p>
          <p className="mt-3 max-w-sm text-sm text-navy-fg/70">
            A decision-support platform for acoustic monitoring. This system is
            for research use and does not diagnose disease.
          </p>
        </div>
        <div className="text-xs text-navy-fg/50">
          &copy; A-Triage · Research prototype
        </div>
      </aside>
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-fg">Sign in</h1>
            <p className="mt-1 text-sm text-fg-muted">
              Enter your credentials to access the dashboard.
            </p>
          </div>
          <LoginForm />
          <p className="mt-6 text-center text-sm text-fg-muted">
            No account?{" "}
            <a
              href="/register"
              className="text-primary hover:underline"
            >
              Create one
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}