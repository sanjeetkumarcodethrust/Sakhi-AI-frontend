import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HealthHistoryAssistant } from "@/components/health/HealthHistoryAssistant";

const { request, updatePermissions } = vi.hoisted(() => ({
  request: vi.fn(),
  updatePermissions: vi.fn(),
}));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("@/lib/api", () => ({ request, healthApi: { updatePermissions } }));
vi.mock("@/lib/auth-store", () => ({
  useAuthStore: { getState: () => ({ token: "token", user: { id: "person" } }) },
}));

afterEach(() => vi.clearAllMocks());

it("requires opt-in and asks the history endpoint using the selected range and category", async () => {
  updatePermissions.mockResolvedValue({});
  request.mockResolvedValue({ answer: "No entries.", start: "2026-01-01", end: "2026-01-07", records_used: 0 });
  render(<HealthHistoryAssistant initialConsent={false} />);
  expect(screen.queryByRole("button", { name: "Ask Sakhi" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Enable AI personalization" }));
  const ask = await screen.findByRole("button", { name: "Ask Sakhi" });
  expect(updatePermissions).toHaveBeenCalledWith({ ai_health_personalization_enabled: true }, "token");
  fireEvent.change(screen.getByLabelText("Category"), { target: { value: "mood" } });
  fireEvent.change(screen.getByLabelText("Time range"), { target: { value: "7" } });
  fireEvent.change(screen.getByLabelText("Your question"), { target: { value: "How was my mood?" } });
  fireEvent.click(ask);
  expect(await screen.findByText("No entries.")).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith("/health-history/question", {
    method: "POST", token: "token", body: { topic: "mood", days: 7, message: "How was my mood?" },
  });
});


it("sends only confirmed topics and clears the report on range changes", async () => {
  const sleep = { logged: 3, previous: 2, focus: true, average_hours: 6, previous_hours: 7, low_energy_days: null };
  request.mockResolvedValueOnce({ sleep, mood: { ...sleep, average_hours: null, previous_hours: null } })
    .mockResolvedValueOnce({ mode: "ai", items: [{ topic: "sleep", action: "compare" }] });
  render(<HealthHistoryAssistant initialConsent />);
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Preview my data"));
  fireEvent.click(await screen.findByRole("checkbox", { name: /Mood/ }));
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("Share selection for AI insights"));
  expect(await screen.findByText("AI picks for you")).toBeInTheDocument();
  expect(request).toHaveBeenLastCalledWith("/health-history/insights", {
    method: "POST", token: "token", body: { days: 30, end: expect.any(String), consent: true, evidence: { sleep } },
  });
  fireEvent.click(screen.getByText("90 days"));
  expect(screen.queryByText("AI picks for you")).not.toBeInTheDocument();
});
