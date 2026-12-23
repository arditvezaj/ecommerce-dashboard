import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestJson } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const unauthorized = () => json(401, { code: "UNAUTHORIZED", message: "Token expired" });

function signIn() {
  useAuthStore.setState({
    user: { id: "u1", name: "Admin", email: "admin@example.com" } as never,
    accessToken: "old-access",
    refreshToken: "old-refresh",
    accessTokenExpiresAt: new Date().toISOString(),
  });
}

/** First call: the expired request. Second: the refresh. Third (if any): the retry. */
function mockFetch(...responses: Array<Response | Error>) {
  const fetchMock = vi.fn();
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
    else fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("token refresh", () => {
  beforeEach(signIn);
  afterEach(() => vi.unstubAllGlobals());

  it("retries with the new token after a successful refresh", async () => {
    const fetchMock = mockFetch(
      unauthorized(),
      json(200, {
        user: { id: "u1", email: "admin@example.com" },
        tokens: { accessToken: "new-access", refreshToken: "new-refresh", accessTokenExpiresAt: "2030-01-01T00:00:00Z" },
      }),
      json(200, { ok: true }),
    );

    await expect(requestJson({ path: "/orders" })).resolves.toEqual({ ok: true });
    expect(useAuthStore.getState().refreshToken).toBe("new-refresh");
    expect(new Headers(fetchMock.mock.calls[2][1].headers).get("Authorization")).toBe("Bearer new-access");
  });

  it("signs out when the server refuses the refresh token", async () => {
    mockFetch(unauthorized(), json(401, { code: "UNAUTHORIZED" }));

    await expect(requestJson({ path: "/orders" })).rejects.toThrow();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it.each([
    ["the server is down", json(503, {})],
    ["the server is busy", json(429, {})],
    ["the network is offline", new TypeError("Failed to fetch")],
  ])("keeps the session when %s", async (_case, refreshResponse) => {
    mockFetch(unauthorized(), refreshResponse);

    await expect(requestJson({ path: "/orders" })).rejects.toThrow();
    expect(useAuthStore.getState().refreshToken).toBe("old-refresh");
    expect(useAuthStore.getState().accessToken).toBe("old-access");
  });
});
