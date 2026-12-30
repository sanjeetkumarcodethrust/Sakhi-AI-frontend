import { afterEach, expect, it, vi } from "vitest";
import { authApi, chatApi, cycleApi, request } from "@/lib/api";
import { normalizeUser, safeRedirect } from "@/lib/api-config";
import { useAuthStore } from "@/lib/auth-store";
import { useChatStore } from "@/lib/chat-store";
import { useAnonymousTimerStore } from "@/lib/anonymous-timer-store";
import { localDate, ageOn } from "@/lib/local-date";
import { resolveLogin } from "@/lib/resolve-login";

const user = normalizeUser({ id: "one", preferred_language: "hindi" });
afterEach(() => {
  useAuthStore.setState({ user: null, token: null, refreshToken: null, isAuthenticated: false });
  vi.unstubAllGlobals();
});

it("uses a multipart upload and accepts empty delete responses", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ text: "voice" }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  await chatApi.transcribeVoice(new Blob(["data"]), "token", "hi");
  const body = fetch.mock.calls[0][1].body;
  expect(body.get("file").size).toBe(4);
  expect(body.get("language")).toBe("hi");
  expect(fetch.mock.calls[0][1].headers["Content-Type"]).toBeUndefined();
  await expect(cycleApi.deletePeriod("token", "one")).resolves.toBeUndefined();
});

it("refreshes once for parallel expired requests and rotates both tokens", async () => {
  useAuthStore.getState().login(user, "old", "refresh");
  const fetch = vi.fn(async (url: string, options: RequestInit) => {
    if (url.endsWith("/auth/refresh")) return Response.json({ access_token: "new", refresh_token: "rotated" });
    return (options.headers as Record<string, string>).Authorization === "Bearer old"
      ? new Response(null, { status: 401 }) : Response.json({ ok: true });
  });
  vi.stubGlobal("fetch", fetch);
  const calls = await Promise.all([1, 2].map(() => request("/example", { token: "old" })));
  expect(calls).toEqual([{ ok: true }, { ok: true }]);
  expect(fetch.mock.calls.filter(([url]) => url.endsWith("/auth/refresh"))).toHaveLength(1);
  expect(useAuthStore.getState().refreshToken).toBe("rotated");
});

it("clears account state and sends both tokens on sign out", () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  useAuthStore.getState().login(user, "old", "refresh");
  useChatStore.getState().setSessionId("private");
  useChatStore.getState().addMessage({ role: "user", content: "private" });
  useAnonymousTimerStore.getState().sync({ paid: true, remaining: 0 });
  useAuthStore.getState().logout();
  expect(useChatStore.getState()).toMatchObject({ sessionId: null, messages: [] });
  expect(useAnonymousTimerStore.getState().isPaid).toBe(false);
  expect(fetch.mock.calls[0][0]).toMatch(/auth\/logout$/);
  expect(JSON.parse(fetch.mock.calls[0][1].body).refresh_token).toBe("refresh");
});

it("uses the local calendar and requires the fourteenth birthday", () => {
  expect(localDate(new Date(2026, 11, 31, 0, 10))).toBe("2026-12-31");
  expect(ageOn("2012-12-31", "2026-12-30")).toBe(13);
  expect(ageOn("2012-12-31", "2026-12-31")).toBe(14);
  expect(ageOn("2012-02-30")).toBeNull();
});

it("uses the real profile route and restores language and age band", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ preferred_language: "hindi" }))
    .mockResolvedValueOnce(Response.json({ age_band: "teen" }));
  vi.stubGlobal("fetch", fetch);
  await authApi.updateProfile("token", { preferred_language: "hi" });
  expect(fetch.mock.calls[0][0]).toMatch(/auth\/me$/);
  const result = await resolveLogin({ user, access_token: "token" });
  expect(result).toMatchObject({ ageGroup: "14-18", language: "hi", onboardingComplete: true });
});

it("propagates unavailable registration and profile services", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
  await expect(authApi.register("Test", "user@example.com", "password")).rejects.toMatchObject({ status: 503 });
  await expect(resolveLogin({ user, access_token: "token" })).rejects.toMatchObject({ status: 503 });
  expect(useAuthStore.getState().isAuthenticated).toBe(false);
});

it("accepts only internal redirect paths", () => {
  expect(safeRedirect("//example.com")).toBeNull();
  expect(safeRedirect("/health")).toBe("/health");
});
