"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Mail, LockKeyhole, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiRequestError, apiFetch } from "@/lib/api/client";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  full_name: z
    .string()
    .max(255, "Name must be 255 characters or fewer")
    .optional(),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(256, "Password must be 256 characters or fewer")
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: {
      email: "",
      full_name: "",
      password: ""
    }
  });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);

    try {
      await apiFetch<unknown>("/api/v1/auth/register", {
        method: "POST",
        body: {
          email: values.email,
          password: values.password,
          full_name: values.full_name?.trim() || undefined
        }
      });

      router.replace("/login?registered=1");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.status === 409) {
          setSubmitError(
            "An account with this email address already exists."
          );
        } else if (error.status === 401) {
          setSubmitError(
            "Registration is temporarily unavailable. Please try again later."
          );
        } else if (error.status === 422) {
          setSubmitError(
            "Some of the submitted information is invalid. Please review your details."
          );
        } else {
          setSubmitError(
            error.message || "Unable to create your account."
          );
        }
      } else {
        setSubmitError(
          "An unexpected error occurred. Please try again."
        );
      }
    }
  }

  const fullNameField = register("full_name");
  const emailField = register("email");
  const passwordField = register("password");

  return (
    <form
      method="post"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-5"
      noValidate
    >
      {/* Full name */}
      <div className="space-y-2">
        <Label htmlFor="full_name" className="text-sm font-semibold text-slate-800">
          Full name
        </Label>

        <div className="relative">
          <UserRound
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <Input
            id="full_name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className="h-12 border-slate-200 bg-slate-50 pl-10 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-blue-500/20"
            invalid={!!errors.full_name}
            aria-invalid={!!errors.full_name}
            aria-describedby={
              errors.full_name ? "full-name-error" : undefined
            }
            {...fullNameField}
          />
        </div>

        {errors.full_name ? (
          <p
            id="full-name-error"
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {errors.full_name.message}
          </p>
        ) : null}
      </div>

      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-semibold text-slate-800">
          Email address
        </Label>

        <div className="relative">
          <Mail
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="h-12 border-slate-200 bg-slate-50 pl-10 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-blue-500/20"
            invalid={!!errors.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            {...emailField}
          />
        </div>

        {errors.email ? (
          <p
            id="email-error"
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      {/* Password */}
      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-semibold text-slate-800">
          Password
        </Label>

        <div className="relative">
          <LockKeyhole
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Create a strong password"
            className="h-12 border-slate-200 bg-slate-50 pl-10 pr-12 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-blue-500/20"
            invalid={!!errors.password}
            aria-invalid={!!errors.password}
            aria-describedby={
              errors.password ? "password-error" : "password-hint"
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
            className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            {showPassword ? (
              <EyeOff size={17} aria-hidden="true" />
            ) : (
              <Eye size={17} aria-hidden="true" />
            )}
          </button>
        </div>

        {errors.password ? (
          <p
            id="password-error"
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {errors.password.message}
          </p>
        ) : (
          <p
            id="password-hint"
            className="text-xs leading-5 text-slate-500"
          >
            At least 12 characters. Use a passphrase.
          </p>
        )}
      </div>

      {/* API submission error */}
      {submitError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
        >
          {submitError}
        </div>
      ) : null}

      {/* Submit */}
      <Button
        type="submit"
        loading={isSubmitting}
        size="lg"
        className="h-12 w-full rounded-xl border border-blue-700 bg-blue-700 text-sm font-semibold text-white shadow-sm transition-colors hover:border-blue-800 hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Creating account..." : "Create account"}
      </Button>

      <p className="text-center text-xs leading-5 text-slate-500">
        By creating an account, you acknowledge that access is
        subject to workspace permissions.
      </p>
    </form>
  );
}
