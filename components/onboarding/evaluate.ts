import type { Answers, Track } from "./tracks";

export interface StartingAssessment {
  heading: string;
  summary: string;
  focus: string[];
  nextStep: string;
  signal: string;
}

/** Explain the user's own answers without turning a questionnaire into a diagnosis. */
export function evaluateAnswers(track: Track, answers: Answers, answered: number): StartingAssessment {
  const focus = (answers.focus ?? "").split(" · ").filter(Boolean);
  const symptoms = (answers.symptoms ?? answers.today ?? "").split(" · ").filter(item => item && item !== "None");
  let signal = "Your first check-ins will help Sakhi learn what is usual for you.";
  let nextStep = "Start with a short check-in and add a log when something changes.";

  if (track === "cycle") {
    signal = answers.regularity === "No"
      ? "You marked your cycles as irregular. A calendar of your own dates can help you see how they vary over time."
      : answers.regularity === "Not sure"
        ? "You are unsure about cycle regularity. Logging start dates will give you a clearer personal history."
        : symptoms.length
          ? `You selected ${symptoms.length} symptom${symptoms.length === 1 ? "" : "s"} to watch. Logging when they happen can show whether they repeat around the same part of your cycle.`
          : "You can build a personal cycle history from period dates, symptoms, mood and energy logs.";
    nextStep = answers.start ? "Your last period date is ready to save. Add future period starts and use the calendar to review them." : "Add your last period start when you know it; you can skip it and enter it later.";
  } else if (track === "pregnancy") {
    signal = answers.due ? `Estimated due date: ${answers.due}. You can edit this in your timeline.` : "Your pregnancy timeline is not set yet, so Sakhi will keep the starting view general.";
    nextStep = answers.due ? "Open your timeline and record questions or symptoms by date." : "Add an estimated due date in your tracker whenever you are ready.";
  } else if (track === "conception") {
    signal = answers.timing === "Already trying" ? "You said you are already trying. Cycle dates can provide context, but calendar estimates cannot confirm ovulation." : "You are exploring conception information. You can choose what cycle details to track.";
    nextStep = "Track period dates and add any test or clinician information you want to remember.";
  } else if (track === "nutrition") {
    signal = answers.dietType ? `Your ${answers.dietType.toLowerCase()} preference can shape the food log and learning suggestions.` : "Your food and activity preferences can guide which parts of the nutrition tracker you use.";
    nextStep = "Log a meal or browse the nutrition tracker; entries are personal records, not targets.";
  } else if (track === "contraception") {
    signal = answers.method && answers.method !== "None" ? "You chose to record contraception. Sakhi can keep a private record of the method you log." : "You can use the tracker for cycle and symptom notes without recording a contraception method.";
    nextStep = "Choose which details you want in your daily log. You can change your choices later.";
  } else if (track === "discharge") {
    signal = "You chose to learn about discharge. Recording changes alongside cycle dates can help you review your own history.";
    nextStep = "Open the tracker when you want to record a change; notes are optional.";
  } else {
    signal = symptoms.length
      ? `You selected ${symptoms.length} experience${symptoms.length === 1 ? "" : "s"} to keep an eye on. A dated log can help you compare days without assuming a cause.`
      : "Your selected focus helps Sakhi bring the relevant logs and learning links forward.";
    nextStep = "Start with the focus you selected, then add mood, energy, sleep or symptoms only when useful.";
  }

  return {
    heading: "Your starting read",
    summary: answered > 0
      ? `Based on ${answered} answer${answered === 1 ? "" : "s"} in your ${track.replace("cycle", "cycle tracking")} setup. This is a snapshot of what you shared, not a medical evaluation.`
      : "This is a starting snapshot, not a medical evaluation.",
    focus,
    nextStep,
    signal,
  };
}
