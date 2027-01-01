import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { HealthHubNav } from "@/components/health/HealthHubNav";

let mockPathname = "/health";
let mockLocale = "en";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("next-intl", () => ({
  useLocale: () => mockLocale,
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      title: "Health Hub",
      backToHub: "Back to Health Hub",
      sectionsLabel: "Health Hub sections",
      checkIn: "Check-in",
      cycle: "Cycle & Periods",
      nutrition: "Nutrition & Diet",
      activity: "Activity",
      symptoms: "Symptoms & Mood",
    };
    return translations[key] || key;
  },
}));

describe("HealthHubNav", () => {
  beforeEach(() => {
    mockPathname = "/health";
    mockLocale = "en";
  });

  it("renders all five Health Hub navigation sections on the landing page", () => {
    render(<HealthHubNav />);

    expect(screen.getByRole("navigation", { name: /health hub sections/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Check-in" })).toHaveAttribute("href", "/health/check-in");
    expect(screen.getByRole("link", { name: "Cycle & Periods" })).toHaveAttribute("href", "/health/cycle");
    expect(screen.getByRole("link", { name: "Nutrition & Diet" })).toHaveAttribute("href", "/health/nutrition");
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute("href", "/health/activity");
    expect(screen.getByRole("link", { name: "Symptoms & Mood" })).toHaveAttribute("href", "/health/symptoms");
  });

  it("does not show Back to Health Hub link on the main Health Hub page", () => {
    mockPathname = "/health";
    render(<HealthHubNav />);

    expect(screen.queryByRole("link", { name: /back to health hub/i })).not.toBeInTheDocument();
  });

  it("shows Back to Health Hub link and highlights active section on subpages", () => {
    mockPathname = "/health/cycle";
    render(<HealthHubNav />);

    const backLink = screen.getByRole("link", { name: /back to health hub/i });
    expect(backLink).toHaveAttribute("href", "/health");

    const activeLink = screen.getByRole("link", { name: "Cycle & Periods" });
    expect(activeLink).toHaveAttribute("aria-current", "page");

    expect(screen.getByRole("link", { name: "Nutrition & Diet" })).not.toHaveAttribute("aria-current");
  });

  it("preserves locale prefix on back and section links for nested history routes", () => {
    mockPathname = "/hi/health/nutrition/history";
    mockLocale = "hi";
    render(<HealthHubNav />);

    expect(screen.getByRole("link", { name: /back to health hub/i })).toHaveAttribute("href", "/hi/health");
    expect(screen.getByRole("link", { name: "Check-in" })).toHaveAttribute("href", "/hi/health/check-in");
    expect(screen.getByRole("link", { name: "Nutrition & Diet" })).toHaveAttribute("href", "/hi/health/nutrition");
    expect(screen.getByRole("link", { name: "Nutrition & Diet" })).toHaveAttribute("aria-current", "page");
  });

  it("highlights Cycle when viewing the cycle tracker route", () => {
    mockPathname = "/health/tracker";
    render(<HealthHubNav />);

    expect(screen.getByRole("link", { name: /back to health hub/i })).toHaveAttribute("href", "/health");
    expect(screen.getByRole("link", { name: "Cycle & Periods" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps all five links visible on every subpage", () => {
    const subpages = [
      { path: "/health/check-in", active: "Check-in" },
      { path: "/health/cycle", active: "Cycle & Periods" },
      { path: "/health/cycle/history", active: "Cycle & Periods" },
      { path: "/health/nutrition", active: "Nutrition & Diet" },
      { path: "/health/nutrition/history", active: "Nutrition & Diet" },
      { path: "/health/activity", active: "Activity" },
      { path: "/health/symptoms", active: "Symptoms & Mood" },
    ];

    for (const { path, active } of subpages) {
      mockPathname = path;
      const { unmount } = render(<HealthHubNav />);

      expect(screen.getByRole("link", { name: /back to health hub/i })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: active })).toHaveAttribute("aria-current", "page");
      expect(screen.getAllByRole("link")).toHaveLength(6); // 1 back link + 5 section links

      unmount();
    }
  });
});
