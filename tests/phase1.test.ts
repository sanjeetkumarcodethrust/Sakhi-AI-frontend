import { expect, test } from "vitest";
import { timelineDate } from "../components/onboarding/pregnancy";
import { questionsFor } from "../components/onboarding/tracks";

test("pregnancy methods agree and deferral has no date", () => {
  const today = "2026-01-15";
  expect(timelineDate({start:"2026-01-01"}, today)).toBe("2026-10-08");
  expect(timelineDate({pregnancyWeek:"2"}, today)).toBe("2026-10-08");
  expect(timelineDate({pregnancyWeek:"2", pregnancyWeekDay:"3"}, today)).toBe("2026-10-05");
  expect(timelineDate({due:"2026-10-08"}, today)).toBe("2026-10-08");
  expect(timelineDate({}, today)).toBe("");
  expect(questionsFor("pregnancy", {}, true).some(q => q.id === "careSource")).toBe(false);
});

test("teen setup excludes private options", () => {
  const questions = questionsFor("intimacy", {includeIntimacy:"Yes"}, false);
  expect(questions.some(q => q.adult)).toBe(false);
  expect(questions.flatMap(q => q.choices ?? []).join(" ")).not.toMatch(/orgasm|desire|masturbation/i);
});
