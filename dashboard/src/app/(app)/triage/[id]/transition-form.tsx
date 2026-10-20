"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiRequestError, apiFetch } from "@/lib/api/client";
import type { TriageStatus } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";

const schema = z.object({
  status: z.enum(["in_review", "reviewed", "escalated", "dismissed"]),
  notes: z.string().max(4000).optional().or(z.literal(""))
});

type FormValues = z.infer<typeof schema>;

interface Props {
  observationId: string;
  currentStatus: TriageStatus;
}

export function TransitionForm({ observationId, currentStatus }: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { status: "in_review", notes: "" }
  });

  const isTerminal =
    currentStatus === "reviewed" ||
    currentStatus === "escalated" ||
    currentStatus === "dismissed";

  async function onSubmit(values: FormValues) {
    setSubmitError(null);
    setSuccess(false);
    try {
      await apiFetch(`/api/v1/triage/observation/${observationId}/transition`, {
        method: "POST",
        body: { status: values.status, notes: values.notes ?? "" },
        csrf: readCsrfToken()
      });
      setSuccess(true);
      reset({ status: "in_review", notes: "" });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setSubmitError(`${err.code}: ${err.message}`);
      } else {
        setSubmitError("Transition failed.");
      }
    }
  }

  if (isTerminal) {
    return (
      <p className="text-sm text-fg-muted">
        This triage record is in a terminal state ({currentStatus}) and cannot
        be transitioned further.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="status">New status</Label>
        <Select id="status" {...register("status")}>
          <option value="in_review">in_review</option>
          <option value="reviewed">reviewed</option>
          <option value="escalated">escalated</option>
          <option value="dismissed">dismissed</option>
        </Select>
        {errors.status ? (
          <p className="mt-1 text-xs text-danger">{errors.status.message}</p>
        ) : null}
      </div>

      <div>
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" {...register("notes")} />
      </div>

      {submitError ? (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          {submitError}
        </p>
      ) : null}

      {success ? (
        <p role="status" className="rounded-md border border-success/30 bg-success/5 px-3 py-2 text-xs text-success">
          Transition recorded.
        </p>
      ) : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Recording..." : "Record transition"}
      </Button>
    </form>
  );
}