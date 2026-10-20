import { beforeEach, describe, expect, it } from "vitest";

import { readCsrfToken } from "@/lib/utils/csrf";

describe("readCsrfToken", () => {
  beforeEach(() => {
    // Reset cookies between tests
    document.cookie = "csrf_token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  it("returns undefined when the cookie is absent", () => {
    expect(readCsrfToken()).toBeUndefined();
  });

  it("returns the cookie value when present", () => {
    document.cookie = "csrf_token=abc123";
    expect(readCsrfToken()).toBe("abc123");
  });
});