import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FoodSearch } from "@/components/health/nutrition/FoodSearch";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

it("shows request errors and lets the user retry", async () => {
  const search = vi.fn().mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce([]);
  render(<FoodSearch onSearch={search} onSelect={vi.fn()} />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "rice" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(await screen.findByRole("alert")).toHaveTextContent("Food search failed");
  fireEvent.keyDown(input, { key: "Enter" });
  await vi.waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(search).toHaveBeenCalledTimes(2);
});
