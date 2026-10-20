/*
 * Single fetch wrapper for the backend.
 *
 * Contract:
 *  * Unwraps the error envelope: any non-2xx response is turned into a
 *    thrown ApiError with the request_id preserved.
 *  * Forwards cookies automatically in the browser (credentials: "include").
 *  * On the server, the caller must pass the incoming Cookie header; this
 *    module does not read it automatically.
 *  * All URLs are relative to NEXT_PUBLIC_API_BASE_URL.
 */

import type { ApiError } from "./types";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly details: unknown;

  constructor(status: number, payload: ApiError) {
    super(payload.message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = payload.code;
    this.requestId = payload.request_id;
    this.details = payload.details ?? null;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  cookie?: string;
  csrf?: string;
  cache?: RequestCache;
  signal?: AbortSignal;
}

function baseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not set. Copy .env.example to .env.local."
    );
  }
  return url.replace(/\/+$/, "");
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const url = `${baseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.cookie) {
    headers["Cookie"] = options.cookie;
  }
  if (options.csrf) {
    headers["X-CSRF-Token"] = options.csrf;
  }

  const response = await fetch(url, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    // In the browser this sends cookies; on the server it is a no-op and
    // the explicit Cookie header above carries the session.
    credentials: "include",
    cache: options.cache ?? "no-store",
    signal: options.signal,
  });

  if (response.status === 204) {
    // No body expected.
    return undefined as T;
  }

  const text = await response.text();
  const parsed: unknown = text.length > 0 ? JSON.parse(text) : null;

  if (!response.ok) {
    const envelope = parsed as { error?: ApiError } | null;
    if (envelope?.error) {
      throw new ApiRequestError(response.status, envelope.error);
    }
    // Fallback: synthesize a generic error so callers always get one shape.
    throw new ApiRequestError(response.status, {
      code: "http_error",
      message: response.statusText || "Request failed",
      request_id: "-",
    });
  }

  return parsed as T;
}
