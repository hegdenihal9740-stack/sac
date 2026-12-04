import { beforeEach, describe, expect, it, vi } from "vitest";

const expiredMessage = "Your session token expired. Refresh and try again.";

describe("API CSRF recovery", () => {
  beforeEach(() => {
    document.cookie = "SACCSRF=; Max-Age=0; path=/";
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it("refreshes a stale token and retries the rejected request once", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "/api/v1/auth/csrf") {
        document.cookie = "SACCSRF=fresh-token; path=/";
        return new Response(JSON.stringify({ csrfToken: "fresh-token" }), { status: 200 });
      }

      const token = new Headers(init?.headers).get("X-CSRF-Token");
      if (token !== "fresh-token") {
        return new Response(JSON.stringify({ error: expiredMessage }), { status: 403 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);
    document.cookie = "SACCSRF=stale-token; path=/";

    const { apiRequest } = await import("@/lib/api");
    const result = await apiRequest<{ ok: boolean }>("/auth/login", {
      method: "POST",
      body: { email: "person@example.test", password: "example" },
    });

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("/api/v1/auth/login");
    expect(String(fetchMock.mock.calls[1]?.[0])).toBe("/api/v1/auth/csrf");
    expect(new Headers(fetchMock.mock.calls[2]?.[1]?.headers).get("X-CSRF-Token")).toBe("fresh-token");
  });
});
