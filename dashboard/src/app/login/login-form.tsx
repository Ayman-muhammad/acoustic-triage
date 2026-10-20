"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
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
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);
    try {
      await auth.login(values.email, values.password);
      toast.show({
        tone: "success",
        title: "Signed in",
        description: "Welcome back."
      });
      router.replace("/overview");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setSubmitError(err.message);
        toast.show({
          tone: "error",
          title: "Sign in failed",
          description: err.message
        });
      } else {
        setSubmitError("Unable to sign in. Please try again.");
        toast.show({
          tone: "error",
          title: "Sign in failed",
          description: "An unexpected error occurred."
        });
      }
    }
  }

  return (
    <>
      <FlowRibbon active={isSubmitting} tone="primary" label="Signing in" />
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
            <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? (
            <p className="mt-1 text-xs text-danger">{errors.password.message}</p>
          ) : null}
        </div>

        {submitError ? (
          <p
            role="alert"
            className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {submitError}
          </p>
        ) : null}

        <Button type="submit" loading={isSubmitting} size="lg" className="w-full">
          {isSubmitting ? "Signing in" : "Sign in"}
        </Button>
      </form>
    </>
  );
}