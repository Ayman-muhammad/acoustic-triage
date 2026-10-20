"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiRequestError, apiFetch } from "@/lib/api/client";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  full_name: z.string().max(255).optional().or(z.literal("")),
  password: z
    .string()
    .min(12, "Password must be at least 12 characters")
    .max(256)
});

type FormValues = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(schema)
  });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);

    try {
      await apiFetch<unknown>("/api/v1/auth/register", {
        method: "POST",
        body: {
          email: values.email,
          password: values.password,
          full_name: values.full_name ?? ""
        }
      });

      router.replace("/login?registered=1");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          setSubmitError("An account with that email already exists.");
        } else if (err.status === 401) {
          setSubmitError(
            "Too many registration attempts. Try again later."
          );
        } else if (err.status === 422) {
          setSubmitError("Check the form fields and try again.");
        } else {
          setSubmitError(err.message);
        }
      } else {
        setSubmitError("Unable to register. Please try again.");
      }
    }
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          invalid={!!errors.email}
          {...register("email")}
        />
        {errors.email ? (
          <p className="mt-1 text-xs text-danger">
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="full_name">Full name (optional)</Label>
        <Input
          id="full_name"
          autoComplete="name"
          invalid={!!errors.full_name}
          {...register("full_name")}
        />
        {errors.full_name ? (
          <p className="mt-1 text-xs text-danger">
            {errors.full_name.message}
          </p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          invalid={!!errors.password}
          {...register("password")}
        />
        {errors.password ? (
          <p className="mt-1 text-xs text-danger">
            {errors.password.message}
          </p>
        ) : (
          <p className="mt-1 text-xs text-fg-muted">
            Use a passphrase of at least 12 characters.
          </p>
        )}
      </div>

      {submitError ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
        >
          {submitError}
        </p>
      ) : null}

      <Button
        type="submit"
        loading={isSubmitting}
        size="lg"
        className="w-full"
      >
        {isSubmitting ? "Creating account" : "Create account"}
      </Button>
    </form>
  );
}