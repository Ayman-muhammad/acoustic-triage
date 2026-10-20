"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { FlowRibbon } from "@/components/feedback/flow-ribbon";
import { useToast } from "@/components/feedback/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiRequestError, apiFetch } from "@/lib/api/client";
import type { Device } from "@/lib/api/types";
import { readCsrfToken } from "@/lib/utils/csrf";

const schema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  firmware_version: z.string().max(64).optional().or(z.literal(""))
});

type FormValues = z.infer<typeof schema>;
type Created = Device & { api_key: string };

export function RegisterDeviceForm() {
  const [created, setCreated] = useState<Created | null>(null);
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
      const body = {
        name: values.name,
        firmware_version: values.firmware_version || null
      };
      const result = await apiFetch<Created>("/api/v1/devices", {
        method: "POST",
        body,
        csrf: readCsrfToken()
      });
      setCreated(result);
      toast.show({
        tone: "success",
        title: "Device registered",
        description: `Copy the API key now. It will not be shown again.`
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setSubmitError(`${err.code}: ${err.message}`);
        toast.show({
          tone: "error",
          title: "Registration failed",
          description: err.message
        });
      } else {
        setSubmitError("Unable to register device.");
        toast.show({
          tone: "error",
          title: "Registration failed",
          description: "An unexpected error occurred."
        });
      }
    }
  }

  if (created) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Device registered</CardTitle>
        </CardHeader>
        <CardBody className="space-y-4">
          <p className="text-sm text-fg-muted">
            Copy the API key below into the device now. It will not be
            displayed again.
          </p>
          <div>
            <Label htmlFor="api-key">API key</Label>
            <div className="flex items-center gap-2">
              <Input id="api-key" readOnly value={created.api_key} />
              <CopyKeyButton value={created.api_key} />
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-sm">
            <dt className="text-fg-muted">Device ID</dt>
            <dd className="col-span-2 font-mono text-xs">
              {created.device_id}
            </dd>
            <dt className="text-fg-muted">Name</dt>
            <dd className="col-span-2">{created.name || "—"}</dd>
          </dl>
          <div className="flex gap-2 pt-2">
            <Link
              href="/devices"
              className="rounded-md border border-border bg-surface px-4 py-2 text-sm hover:bg-surface-alt"
            >
              Back to devices
            </Link>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <>
      <FlowRibbon active={isSubmitting} tone="primary" label="Registering" />
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-lg space-y-4 rounded-lg border border-border bg-surface p-6 shadow-sm"
        noValidate
      >
        <div>
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            aria-invalid={errors.name ? "true" : "false"}
            invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name ? (
            <p className="mt-1 text-xs text-danger">{errors.name.message}</p>
          ) : null}
        </div>

        <div>
          <Label htmlFor="firmware_version">Firmware version (optional)</Label>
          <Input id="firmware_version" {...register("firmware_version")} />
        </div>

        {submitError ? (
          <p
            role="alert"
            className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger"
          >
            {submitError}
          </p>
        ) : null}

        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? "Registering" : "Register device"}
        </Button>
      </form>
    </>
  );
}

function CopyKeyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access may be denied; the user can still select manually.
    }
  }
  return (
    <Button type="button" variant="secondary" size="sm" onClick={copy}>
      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}