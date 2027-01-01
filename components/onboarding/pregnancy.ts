import { localDate } from "@/lib/local-date";
import type { Answers } from "./tracks";

export function shiftDate(day: string, offset: number) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() + offset);
  return localDate(date);
}

export function timelineDate(answers: Answers, today = localDate()) {
  if (answers.due) return answers.due;
  if (answers.start) return shiftDate(answers.start, 280);
  if (answers.pregnancyWeek) {
    return shiftDate(today, 280 - Number(answers.pregnancyWeek) * 7 - Number(answers.pregnancyWeekDay || 0));
  }
  return "";
}
