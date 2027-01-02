import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { DailyCheckIn } from "@/components/health/check-in/DailyCheckIn";

const submit = vi.hoisted(() => vi.fn().mockResolvedValue({}));
vi.mock("@/lib/api", () => ({ wellnessApi: { submitCheckIn: submit } }));
vi.mock("@/lib/auth-store", () => ({ useAuthStore: () => "local" }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const first = { id: "first", updated_at: "2026-01-02T12:00:00Z", symptom_code: "headache", category: "PAIN", severity: "MILD" };

it("only sends a changed mood even when multiple logs share a code", async () => {
  const onSuccess = vi.fn();
  render(<DailyCheckIn onSuccess={onSuccess} date="2026-01-02" initialData={{
    symptoms: [first, { ...first, id: "second", severity: "SEVERE" }],
    energy: { energy_level: "HIGH" },
  }} />);
  fireEvent.click(screen.getByText("😊"));
  fireEvent.click(screen.getByText("save"));
  await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  expect(submit).toHaveBeenLastCalledWith("local", {
    log_date: "2026-01-02", mood: { mood_code: "HAPPY", log_date: "2026-01-02" },
    symptoms: [], symptom_changes: [],
  });
});

it("can explicitly remove the last symptom with its version", async () => {
  const onSuccess = vi.fn();
  render(<DailyCheckIn onSuccess={onSuccess} initialData={{ symptoms: [first] }} />);
  fireEvent.click(screen.getByText("options.headache"));
  fireEvent.click(screen.getByText("save"));
  await waitFor(() => expect(onSuccess).toHaveBeenCalled());
  expect(submit).toHaveBeenLastCalledWith("local", expect.objectContaining({
    symptoms: [], symptom_changes: [{ id: first.id, updated_at: first.updated_at, remove: true }],
  }));
});
