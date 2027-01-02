import { expect, test } from "vitest";
import { lessons } from "../components/learning/lessons";

test("all bilingual lessons have distinct choices and official sources",()=>{
  expect(new Set(lessons.map(l=>l.id)).size).toBe(8);
  for(const lesson of lessons){
    expect(["www.nhs.uk","www.who.int","nhm.gov.in","www.unicef.org"]).toContain(new URL(lesson.url).hostname);
    expect([0,1]).toContain(lesson.correct);
    expect(lesson.hi.every(text=>/[\u0900-\u097f]/.test(text))).toBe(true);
    for(const copy of [lesson.en,lesson.hi]){
      expect(copy[2]).not.toBe(copy[3]);
      expect(copy.every(text=>text.trim().length>0)).toBe(true);
    }
  }
});
