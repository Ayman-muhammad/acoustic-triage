"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FlowRibbon } from "@/components/feedback/flow-ribbon";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiRequestError } from "@/lib/api/client";
import { auth } from "@/lib/api/endpoints";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required")
    .email("Enter a valid email address"),
  password: z
    .string()
    .min(1, "Password is required")
});

type FormValues = z.infer<typeof schema>;

interface LoginFormProps {
  onAuthenticated: () => void;
}

export function LoginForm({ onAuthenticated }: LoginFormProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onBlur"
  });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);

    try {
      await auth.login(values.email, values.password);

      toast.show({
        tone: "success",
        title: "Signed in",
        description: "Welcome back."
      });

      onAuthenticated();
    } catch (error) {
      const message =
        error instanceof ApiRequestError
          ? error.message
          : "Unable to sign in. Please check your connection and try again.";

      setSubmitError(message);

      toast.show({
        tone: "error",
        title: "Sign in failed",
        description: message
      });
    }
  }

  const emailField = register("email");
  const passwordField = register("password");

  return (
    <>
      <FlowRibbon
        active={isSubmitting}
        tone="primary"
        label="Signing in"
      />

      <form
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
        aria-label="Sign in form"
      >
        <div className="space-y-2">
          <Label
            htmlFor="email"
            className="text-sm font-semibold text-slate-800"
          >
            Email address
          </Label>

          <div className="relative">
            <Mail
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <Input
              id="email"
              type="email"
              autoComplete="username"
              autoFocus
              placeholder="you@example.com"
              className="h-12 rounded-xl border-slate-300 bg-white pl-11 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:ring-blue-600/20"
              invalid={Boolean(errors.email)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? "email-error" : undefined
              }
              {...emailField}
            />
          </div>

          {errors.email && (
            <p
              id="email-error"
              className="text-xs font-medium text-red-700"
              role="alert"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label
            htmlFor="password"
            className="text-sm font-semibold text-slate-800"
          >
            Password
          </Label>

          <div className="relative">
            <LockKeyhole
              size={18}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-12 rounded-xl border-slate-300 bg-white pl-11 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-blue-600 focus-visible:ring-blue-600/20"
              invalid={Boolean(errors.password)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "password-error" : undefined
              }
              {...passwordField}
            />

            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
              aria-pressed={showPassword}
              className="absolute right-2.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {showPassword ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>

          {errors.password && (
            <p
              id="password-error"
              className="text-xs font-medium text-red-700"
              role="alert"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        {submitError && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
          >
            <LockKeyhole
              size={17}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-red-700"
            />

            <p className="text-sm font-medium leading-5 text-red-800">
              {submitError}
            </p>
          </div>
        )}

        <Button
          type="submit"
          loading={isSubmitting}
          disabled={isSubmitting}
          size="lg"
          className="h-12 w-full rounded-xl bg-blue-700 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
        >
          {isSubmitting ? "Signing in..." : "Sign in to workspace"}
        </Button>

        <p className="text-center text-xs leading-5 text-slate-600">
          Your account access is managed securely through A-Triage.
        </p>
      </form>
    </>
  );
}
