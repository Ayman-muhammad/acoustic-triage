"use client";

import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowLeft } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";

import { LoginForm } from "./login-form";

export function LoginExperience() {
  const reducedMotion = useReducedMotion();
  const router = useRouter();

  function handleAuthenticated() {
    router.replace("/overview");
    router.refresh();
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-24 text-white sm:px-6 lg:py-28">
      {/* Background photograph */}
      <div className="absolute inset-0 -z-30">
        <Image
          src="/images/nurse-login.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Photograph overlays */}
      <div className="absolute inset-0 -z-20 bg-black/20" />

      <div className="absolute inset-0 -z-20 bg-gradient-to-r from-slate-950/65 via-slate-950/15 to-slate-950/35" />

      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/50" />

      {/* Navigation */}
      <header className="absolute left-0 right-0 top-0 z-20">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            aria-label="A-Triage home"
            className="group inline-flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-slate-900"
          >
            <span className="flex size-10 items-center justify-center rounded-xl border border-white/25 bg-slate-950/35 text-white shadow-sm backdrop-blur-md">
              <Activity size={20} aria-hidden="true" />
            </span>

            <span>
              <span className="block text-base font-bold tracking-tight text-white">
                A-Triage
              </span>

              <span className="block text-[10px] font-semibold uppercase tracking-[0.17em] text-white/80">
                Acoustic research
              </span>
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-slate-950/30 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-white/50 hover:bg-slate-950/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      {/* Login layout */}
      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 pt-4 lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-20">
        {/* Introduction */}
        <motion.section
          initial={{
            opacity: 0,
            y: 14
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.5,
            delay: 0,
            ease: "easeOut"
          }}
          className="hidden max-w-xl lg:block"
        >
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/90">
            A-Triage research workspace
          </p>

          <h1 className="mt-6 text-5xl font-semibold leading-[1.12] tracking-tight text-white xl:text-6xl">
            Welcome back.
            <span className="mt-3 block text-white/90">
              Your workspace awaits.
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-8 text-white/90">
            Sign in to access your acoustic research observations,
            review workflows, and workspace records.
          </p>

          <div className="mt-9 h-px w-20 bg-white/70" />

          <p className="mt-5 max-w-md text-sm leading-7 text-white/85">
            A structured environment for acoustic research,
            observation management, and accountable review.
          </p>
        </motion.section>

        {/* Login card */}
        <motion.section
          initial={{
            opacity: 0,
            y: 18
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.55,
            delay: reducedMotion ? 0 : 0.05,
            ease: [0.22, 1, 0.36, 1]
          }}
          aria-labelledby="login-heading"
          className="mx-auto w-full max-w-[460px]"
        >
          <div className="overflow-hidden rounded-2xl border border-white/70 bg-white text-slate-900 shadow-[0_28px_90px_rgba(0,0,0,0.32)]">
            {/* Card heading */}
            <div className="border-b border-slate-200 px-6 pb-6 pt-7 sm:px-8 sm:pt-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-800">
                Account access
              </p>

              <h2
                id="login-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-[1.8rem]"
              >
                Sign in to A-Triage
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Enter your account details to continue to your workspace.
              </p>
            </div>

            {/* Login form */}
            <div className="px-6 py-7 sm:px-8 sm:py-8">
              <LoginForm onAuthenticated={handleAuthenticated} />

              <div className="mt-6 border-t border-slate-200 pt-5">
                <p className="text-center text-sm leading-6 text-slate-600">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/register"
                    className="font-semibold text-blue-800 underline-offset-4 transition-colors hover:text-blue-950 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                  >
                    Create an account
                  </Link>
                </p>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 sm:px-8">
              <p className="text-center text-[11px] leading-5 text-slate-600">
                Research use only. Not intended to replace professional
                clinical judgement.
              </p>
            </div>
          </div>
        </motion.section>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 right-0 z-10 px-5 py-4 text-center text-[10px] font-medium text-white/80">
        © {new Date().getFullYear()} A-Triage · Acoustic research workspace
      </footer>
    </main>
  );
}
