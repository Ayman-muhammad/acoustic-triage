/*
 * Typed per-endpoint functions. Every function returns a parsed domain type
 * from ./types. There is no raw fetch() outside this module and client.ts.
 */

import { apiFetch, type RequestOptions } from "./client";
import type {
  AuditEvent,
  CursorPage,
  Device,
  Observation,
  ObservationDetail,
  Page,
  TriageRecord,
  User,
  UserUpdate,
} from "./types";

export interface SessionContext {
  cookie?: string;
  csrf?: string;
}

function opts(
  ctx: SessionContext | undefined,
  extra: RequestOptions = {}
): RequestOptions {
  return {
    ...extra,
    cookie: ctx?.cookie,
    csrf: ctx?.csrf,
  };
}

export const auth = {
  me: (ctx?: SessionContext) =>
    apiFetch<User>("/api/v1/auth/me", opts(ctx)),

  login: (email: string, password: string) =>
    apiFetch<User>("/api/v1/auth/login", {
      method: "POST",
      body: { email, password },
    }),

  logout: (ctx?: SessionContext) =>
    apiFetch<void>("/api/v1/auth/logout", opts(ctx, { method: "POST" })),
};

export const devices = {
  list: (ctx?: SessionContext, params?: { offset?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.offset !== undefined) qs.set("offset", String(params.offset));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    const suffix = qs.size > 0 ? `?${qs.toString()}` : "";
    return apiFetch<Page<Device>>(`/api/v1/devices${suffix}`, opts(ctx));
  },

  get: (id: string, ctx?: SessionContext) =>
    apiFetch<Device>(`/api/v1/devices/${id}`, opts(ctx)),
};

export const observations = {
  list: (
    ctx?: SessionContext,
    params?: { cursor?: string; limit?: number; device_pk?: string; since?: string }
  ) => {
    const qs = new URLSearchParams();
    if (params?.cursor) qs.set("cursor", params.cursor);
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    if (params?.device_pk) qs.set("device_pk", params.device_pk);
    if (params?.since) qs.set("since", params.since);
    const suffix = qs.size > 0 ? `?${qs.toString()}` : "";
    return apiFetch<CursorPage<Observation>>(
      `/api/v1/observations${suffix}`,
      opts(ctx)
    );
  },

  get: (id: string, ctx?: SessionContext) =>
    apiFetch<ObservationDetail>(`/api/v1/observations/${id}`, opts(ctx)),
};

export const triage = {
  list: (
    ctx?: SessionContext,
    params?: { status_filter?: string; offset?: number; limit?: number }
  ) => {
    const qs = new URLSearchParams();
    if (params?.status_filter) qs.set("status_filter", params.status_filter);
    if (params?.offset !== undefined) qs.set("offset", String(params.offset));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    const suffix = qs.size > 0 ? `?${qs.toString()}` : "";
    return apiFetch<Page<TriageRecord>>(`/api/v1/triage${suffix}`, opts(ctx));
  },
};

export const audit = {
  list: (ctx?: SessionContext, params?: { offset?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.offset !== undefined) qs.set("offset", String(params.offset));
    if (params?.limit !== undefined) qs.set("limit", String(params.limit));
    const suffix = qs.size > 0 ? `?${qs.toString()}` : "";
    return apiFetch<Page<AuditEvent>>(`/api/v1/audit${suffix}`, opts(ctx));
  },
};

export const users = {
  list: (ctx?: SessionContext) =>
    apiFetch<Page<User>>("/api/v1/users", opts(ctx)),

  update: (id: string, body: UserUpdate, ctx?: SessionContext) =>
    apiFetch<User>(`/api/v1/users/${id}`, {
      ...opts(ctx, { method: "PATCH" }),
      body,
    }),
};