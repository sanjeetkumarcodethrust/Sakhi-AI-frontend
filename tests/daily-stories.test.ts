import {expect,test} from "vitest";
import {dailyStories} from "../components/health/storyModel";
import {hubPlan,type HubJournal} from "../components/health/PersonalHealthTrack";
import type {WellnessDashboardResponse} from "../lib/api";

const data: WellnessDashboardResponse = {
  date:"2027-01-03",profile:{mode:"adult",is_complete:true},cycle:{cycle_day:7},
  today:{check_in_completed:false,symptoms_count:0,symptoms:[]},
  trends:{check_ins_last_7:0,check_ins_last_30:0,symptom_days_last_30:0},
  tracking_status:{cycle_status:"Tracked",check_in_status:"",symptoms_status:""}
};
const journal: HubJournal = {adult:true,setup:{goal:"Period & cycle",answers:{sleepGoals:"Stay asleep"}},entries:[],timeline:null};
const sleep = (j:HubJournal) => dailyStories(j,data,null,false).find(s=>s.id==="rest")?.text;
test("sleep summaries update after save, edit and delete and exclude missing nights",()=>{
  const j = {...journal,entries:[{day:"2026-12-27",kind:"sleep",value:"3"},{day:"2027-01-01",kind:"sleep",value:"6"}]};
  expect(sleep(j)).toContain("6.0");
  j.entries.push({day:data.date,kind:"sleep",value:"8"});
  expect(sleep(j)).toContain("7.0");
  j.entries[2].value="9";
  expect(sleep(j)).toContain("7.5");
  j.entries.pop();
  expect(sleep(j)).toContain("6.0");
});
test("unfinished trackers move up, pinning and hiding override suggestions",()=>{
  const j = {...journal,entries:[{day:data.date,kind:"sleep",value:"7"}]};
  expect(hubPlan(j,false,data.date).shortcuts[0]).toBe("check");
  j.hub={pinned:["steps"],hidden:["sleep"],stories:true};
  expect(hubPlan(j,false,data.date).shortcuts[0]).toBe("steps");
  expect(sleep(j)).toBeUndefined();
  j.hub.stories=false;
  expect(dailyStories(j,data,0,true)).toEqual([]);
});
test("private records never become story content",()=>{
  const j = {...journal,entries:[{day:data.date,kind:"intimacy",value:"secret",note:"secret"}]};
  expect(dailyStories(j,data,null,false)).toEqual(dailyStories(journal,data,null,false));
  expect(dailyStories(j,data,null,true)[0].title).toContain("चक्र");
});
test("reflection rotates with the dashboard date",()=>{
  const tomorrow = {...data,date:"2027-01-04"};
  expect(dailyStories(journal,data,null,false)).not.toEqual(dailyStories(journal,tomorrow,null,false));
});
