import { expect, test } from "vitest";
import { hubPlan, type HubJournal } from "../components/health/PersonalHealthTrack";
import { tracks } from "../components/onboarding/tracks";

function journal(goal: string, answers = {}): HubJournal {
  return { setup: { goal, answers }, entries: [], timeline: null, adult: true };
}

test("every onboarding goal leads to its tracker and three distinct alternatives", () => {
  const primary = ["wellbeing", "contraception", "intimacy", "cycle", "cycle", "pregnancy", "meals", "discharge"];
  Object.values(tracks).forEach(({ title }, index) => {
    const plan = hubPlan(journal(title), false);
    expect(plan.primary).toBe(primary[index]);
    expect(new Set([plan.primary, ...plan.shortcuts]).size).toBe(4);
  });
});

test("goal answers reorder shortcuts without revealing private actions to teens", () => {
  expect(hubPlan(journal("Period & cycle", {sleepGoals:"Stay asleep"}), false).shortcuts[0]).toBe("sleep");
  expect(hubPlan(journal("Sexual wellbeing"), true).primary).toBe("check");
  expect(hubPlan({...journal("Sexual wellbeing"), adult:false}, false).primary).toBe("check");
  expect(hubPlan(null, false).primary).toBe("check");
});
