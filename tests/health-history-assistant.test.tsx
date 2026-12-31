import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HealthHistoryAssistant } from "@/components/health/HealthHistoryAssistant";

const { request, updatePermissions } = vi.hoisted(() => ({
  request: vi.fn(),
  updatePermissions: vi.fn(),
}));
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
