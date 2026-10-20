import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";

import { RegisterForm } from "./register-form";

export default async function RegisterPage() {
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
            Create an account.
            <br />
            Start reviewing observations.
          </p>
          <p className="mt-3 max-w-sm text-sm text-navy-fg/70">
            New accounts are created with read-only access. A supervisor can
            promote your account if you need write access.
          </p>
        </div>
        <div className="text-xs text-navy-fg/50">
          &copy; A-Triage · Research prototype
        </div>
      </aside>
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-fg">Create an account</h1>
            <p className="mt-1 text-sm text-fg-muted">
              Fill in the form below. Password must be at least 12 characters.
            </p>
          </div>
          <RegisterForm />
          <p className="mt-6 text-center text-sm text-fg-muted">
            Already have an account?{" "}
            <a href="/login" className="text-primary hover:underline">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}