import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthHeroPanel } from "@/components/motion/auth-hero-panel";
import { HeroImage } from "@/components/motion/hero-image";
import { getSession } from "@/lib/auth/session";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/overview");

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="relative hidden w-[45%] overflow-hidden lg:block">
        <AuthHeroPanel
          imageSrc="/images/auth-hero.jpg"
          imageAlt="Abstract illustration of a clinical setting"
          title={
            <>
              Acoustic triage,
              <br />
              built for research.
            </>
          }
          description={
            <>
              A decision-support platform for acoustic monitoring. Research
              use only — this system does not diagnose disease.
            </>
          }
        />
      </aside>

      <div className="flex w-full flex-col items-center justify-center px-6 py-10 lg:w-[55%]">
        <div className="w-full max-w-md">
          <div className="mb-6 h-48 sm:h-56">
            <HeroImage
              src="/images/nurse-login.jpg"
              alt="Illustration of a nurse in a clinical setting"
              caption="explore"
            />
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-fg">
              Sign in
            </h1>
            <p className="mt-1 text-sm text-fg-muted">
              Enter your credentials to access the dashboard.
            </p>
          </div>

          <LoginForm />

          <p className="mt-6 text-center text-sm text-fg-muted">
            No account?{" "}
            <Link href="/register" className="text-primary hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}