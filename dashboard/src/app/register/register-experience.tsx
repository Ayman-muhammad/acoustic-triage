"use client";

import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowLeft } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { RegisterForm } from "./register-form";

export function RegisterExperience() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-slate-950 text-white">
      {/* Background photograph */}
      <div className="absolute inset-0 -z-30">
        <Image
          src="/images/auth-hero.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Restrained overlays preserve the background photograph */}
      <div className="absolute inset-0 -z-20 bg-black/20" />

      <div className="absolute inset-0 -z-20 bg-gradient-to-r from-slate-950/65 via-slate-950/20 to-slate-950/45" />

      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/55" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-5 py-6 sm:px-8 lg:px-12">
        {/* Header */}
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="A-Triage home"
            className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900"
          >
            <span className="flex size-10 items-center justify-center rounded-xl border border-white/25 bg-slate-950/35 text-white shadow-sm backdrop-blur-md transition-colors group-hover:bg-slate-950/55">
              <Activity size={20} aria-hidden="true" />
            </span>

            <span className="flex flex-col">
              <span className="text-base font-bold tracking-[0.08em] text-white">
                A-TRIAGE
              </span>

              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/80">
                Acoustic research
              </span>
            </span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-slate-950/30 px-4 py-2.5 text-sm font-semibold text-white shadow-sm backdrop-blur-md transition-colors hover:border-white/50 hover:bg-slate-950/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
        </header>

        {/* Main registration layout */}
        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(390px,480px)] lg:gap-20 lg:py-14">
          {/* Introduction */}
          <motion.section
            initial={
              shouldReduceMotion
                ? false
                : {
                    opacity: 0,
                    y: 18
                  }
            }
            animate={{
              opacity: 1,
              y: 0
            }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.55,
              ease: "easeOut"
            }}
            className="mx-auto w-full max-w-2xl lg:mx-0"
          >
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/90">
              A-Triage research workspace
            </p>

            <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Better signals.
              <span className="mt-2 block text-white/90">
                Clearer decisions.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-white/90 sm:text-lg">
              Create your A-Triage account and access a workspace
              designed to support acoustic analysis, structured
              triage workflows, and informed clinical review.
            </p>

            <div className="mt-9 h-px w-20 bg-white/70" />

            <div className="mt-7 grid max-w-xl gap-5 sm:grid-cols-2">
              <div className="border-l-2 border-white/70 pl-4">
                <h2 className="text-sm font-semibold text-white">
                  Acoustic analysis
                </h2>

                <p className="mt-2 text-sm leading-6 text-white/85">
                  Organize and review incoming acoustic assessments.
                </p>
              </div>

              <div className="border-l-2 border-white/70 pl-4">
                <h2 className="text-sm font-semibold text-white">
                  Controlled access
                </h2>

                <p className="mt-2 text-sm leading-6 text-white/85">
                  Workspace permissions help protect operational access.
                </p>
              </div>
            </div>

            <p className="mt-9 max-w-xl text-xs font-medium leading-6 text-white/80">
              Structured workflow · Role-based permissions ·
              Secure authentication
            </p>
          </motion.section>

          {/* White registration card */}
          <motion.section
            initial={
              shouldReduceMotion
                ? false
                : {
                    opacity: 0,
                    y: 22,
                    scale: 0.98
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1
            }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.6,
              delay: shouldReduceMotion ? 0 : 0.08,
              ease: [0.22, 1, 0.36, 1]
            }}
            className="relative mx-auto w-full max-w-[480px]"
            aria-labelledby="register-heading"
          >
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_28px_90px_rgba(0,0,0,0.28)]">
              {/* Card heading */}
              <div className="border-b border-slate-200 px-6 pb-6 pt-7 sm:px-8 sm:pt-8">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                  Account registration
                </p>

                <h2
                  id="register-heading"
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-[1.8rem]"
                >
                  Create your account
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Set up your account to get started with A-Triage.
                </p>
              </div>

              {/* Registration form */}
              <div className="px-6 py-7 sm:px-8 sm:py-8">
                <RegisterForm />

                <div className="mt-6 border-t border-slate-200 pt-5">
                  <p className="text-center text-sm leading-6 text-slate-600">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-semibold text-blue-700 underline-offset-4 transition-colors hover:text-blue-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </div>
            </div>

            <p className="mt-5 px-3 text-center text-xs font-medium leading-6 text-white/90">
              New accounts begin with read-only viewer access.
              A supervisor can promote account permissions.
            </p>
          </motion.section>
        </div>

        {/* Footer */}
        <footer className="flex flex-col items-center justify-between gap-2 border-t border-white/25 pt-5 text-[11px] font-medium text-white/80 sm:flex-row">
          <span>© {new Date().getFullYear()} A-Triage</span>

          <span>Acoustic research workspace</span>
        </footer>
      </div>
    </main>
  );
}
