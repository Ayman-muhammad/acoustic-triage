import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthHeroPanel } from "@/components/motion/auth-hero-panel";
import { HeroImage } from "@/components/motion/hero-image";
import { getSession } from "@/lib/auth/session";

import { RegisterForm } from "./register-form";

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/overview");

  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="flex w-full flex-col items-center justify-center px-6 py-10 lg:w-[55%]">
        <div className="w-full max-w-md">
          <div className="mb-6 h-48 sm:h-56">
            <HeroImage
              src="/images/nurse-login.jpg"
              alt="Illustration of a nurse in a clinical setting"
              caption="Illustrative image — not a real clinician or patient"
            />
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-fg">
              Create an account
            </h1>
            <p className="mt-1 text-sm text-fg-muted">
              New accounts are created with read-only access. A supervisor
              can promote your account if you need write access.
            </p>
          </div>

          <RegisterForm />

          <p className="mt-6 text-center text-sm text-fg-muted">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <aside className="relative hidden w-[45%] overflow-hidden lg:block">
        <AuthHeroPanel
          imageSrc="/images/auth-hero.jpg"
          imageAlt="Abstract illustration of a clinical setting"
          title={
            <>
              Start reviewing
              <br />
              observations.
            </>
          }
          description={
            <>
              Every action is audited. Every score is labeled for what it is.
              For Research 
            </>
          }
        />
      </aside>
    </div>
  );
}