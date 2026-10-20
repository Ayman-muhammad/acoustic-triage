/*
 * Server-side helpers to read the current session.
 *
 * These run in Server Components. They forward the incoming Cookie header to
 * the backend so the FastAPI session cookie is honoured. They never store
 * tokens in the browser, and never read JWTs directly; the backend is the
 * only authority on session validity.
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

async function readSessionContext(): Promise<{
  cookie: string;
  csrf: string | undefined;
}> {
  const store = await cookies();
  const all = store.getAll();
  const cookie = all.map((c) => `${c.name}=${c.value}`).join("; ");
  const csrf = store.get("csrf_token")?.value;
  return { cookie, csrf };
}

/**
 * Return the current session, or null if the user is not authenticated.
 * Server-only. Do not call from Client Components.
 */
export async function getSession(): Promise<Session | null> {
  const { cookie, csrf } = await readSessionContext();
  if (!cookie) return null;
  try {
    const user = await auth.me({ cookie, csrf });
    return { user, cookie, csrf };
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 401) {
      return null;
    }
    throw err;
  }
}