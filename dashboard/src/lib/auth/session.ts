/*
 * Server-side helpers to read the current session.
 *
 * These run in Server Components. They forward the incoming Cookie header to
 * the backend so the FastAPI session cookie is honoured. They never store
 * tokens in the browser, and never read JWTs directly; the backend is the
 * only authority on session validity.
 *
 * getSession():
 *   Strict session lookup. Authentication and unexpected API failures are
 *   allowed to propagate. Keep using this for protected server-side flows.
 *
 * getSessionForPublicPage():
 *   Best-effort session lookup for public pages. A temporary backend
 *   connection failure or server-side API failure must not prevent a public
 *   landing, login, or registration page from rendering.
 */

import { cookies } from "next/headers";

import { ApiRequestError } from "../api/client";
import { auth } from "../api/endpoints";
import type { User } from "../api/types";

export interface Session {
  user: User;
  cookie: string;
  csrf: string | undefined;
}

interface SessionContext {
  cookie: string;
  csrf: string | undefined;
}

async function readSessionContext(): Promise<SessionContext> {
  const store = await cookies();
  const all = store.getAll();

  const cookie = all
    .map((item) => `${item.name}=${item.value}`)
    .join("; ");

  const csrf = store.get("csrf_token")?.value;

  return { cookie, csrf };
}

/**
 * Return the current session, or null if the user is not authenticated.
 *
 * This is a strict lookup. Network failures and unexpected API errors
 * propagate to the caller.
 *
 * Server-only. Do not call from Client Components.
 */
export async function getSession(): Promise<Session | null> {
  const { cookie, csrf } = await readSessionContext();

  if (!cookie) {
    return null;
  }

  try {
    const user = await auth.me({ cookie, csrf });

    return {
      user,
      cookie,
      csrf,
    };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

/**
 * Best-effort session lookup for public pages.
 *
 * A valid session is returned normally, allowing the page to redirect
 * authenticated users to the dashboard.
 *
 * An unauthenticated response returns null. A temporary network failure or
 * backend 5xx response also returns null so public pages remain accessible
 * while the backend is unavailable.
 *
 * This helper must not be used to protect private data or authorize actions.
 * Protected routes must continue using getSession() and backend
 * authorization.
 */
export async function getSessionForPublicPage(): Promise<Session | null> {
  try {
    return await getSession();
  } catch (error) {
    if (error instanceof TypeError) {
      // Node's fetch() commonly reports connection failures as TypeError,
      // including ECONNRESET and connection-refused failures.
      return null;
    }

    if (error instanceof ApiRequestError && error.status >= 500) {
      return null;
    }

    throw error;
  }
}
