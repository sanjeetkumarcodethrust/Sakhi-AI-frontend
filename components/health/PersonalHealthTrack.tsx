import Link from "next/link";
import { useLocale } from "next-intl";
import { useState } from "react";
import { ArrowUpRight, Activity, CalendarDays, Droplets, Moon, Heart, BookOpen, Utensils, NotebookPen, Baby, Shield, ClipboardCheck } from "lucide-react";
import type { WellnessDashboardResponse } from "@/lib/api";
import { localDate } from "@/lib/local-date";
import styles from "./Today.module.css";

export type SavedTrackSetup = { goal: string; answers: Record<string, string> };
export type HubJournal = {
  setup: SavedTrackSetup | null;
  entries: { day: string; kind: string; value?: string }[];
  hub?: HubPreferences;
  adult: boolean;
  timeline: { week: number; days: number; due: string } | null;
};

export const actions = {
  steps: ["Log steps", "कदम दर्ज करें", "/health/journal#log-steps", Activity],
  pulse: ["Log pulse", "नाड़ी दर्ज करें", "/health/journal#log-pulse", Heart],
  cycle: ["Cycle calendar", "माहवारी कैलेंडर", "/health/cycle", CalendarDays],
  history: ["Cycle history", "पिछले चक्र", "/health/cycle/history", NotebookPen],
  check: ["Daily check-in", "आज का चेक-इन", "/health/check-in", ClipboardCheck],
  symptoms: ["Symptom history", "पिछले लक्षण", "/health/symptoms", Activity],
  meals: ["Food diary", "खाने की डायरी", "/health/nutrition", Utensils],
  movement: ["Activity", "गतिविधि", "/health/activity", Activity],
  fertility: ["Ovulation estimate", "ओव्यूलेशन का अनुमान", "/tools/ovulation-calculator", CalendarDays],
  sleep: ["Log sleep", "नींद दर्ज करें", "/health/journal#log-sleep", Moon],
  weight: ["Log weight", "वज़न दर्ज करें", "/health/journal#log-weight", Activity],
  discharge: ["Log discharge", "स्राव दर्ज करें", "/health/journal#log-discharge", Droplets],
  pregnancy: ["Pregnancy notes", "गर्भावस्था के नोट्स", "/health/journal#log-pregnancy", Baby],
  contraception: ["Log method", "गर्भनिरोध दर्ज करें", "/health/journal#log-contraception", Shield],
  intimacy: ["Private log", "निजी डायरी", "/health/journal#log-intimacy", Heart],
  wellbeing: ["Daily reflection", "आज का अनुभव", "/health/journal#log-wellbeing", Heart],
  learn: ["Learning library", "पढ़ें और जानें", "/learn", BookOpen],
  journal: ["My trackers", "मेरे ट्रैकर", "/health/journal", NotebookPen],
} as const;
export type Action = keyof typeof actions;
export type HubPreferences = { pinned: Action[]; hidden: Action[]; stories: boolean };
export const defaultPreferences: HubPreferences = { pinned: [], hidden: [], stories: true };
export const dailyKinds: Action[] = ["sleep","wellbeing","steps","weight","pulse","discharge","pregnancy","contraception"];
type Theme = [string,string,string,string,Action[]];
const themes: Record<string,Theme> = {
  "Period & cycle": ["Your cycle", "आपका मासिक चक्र", "#54243d", "#f3a88d", ["cycle","check","history","symptoms"]],
  "Trying to conceive": ["Planning a pregnancy", "गर्भधारण की तैयारी", "#304c47", "#c8dfa2", ["cycle","fertility","discharge","learn"]],
  "Track pregnancy": ["Your pregnancy", "आपकी गर्भावस्था", "#503957", "#ffcca7", ["pregnancy","check","sleep","learn"]],
  "Weight & nutrition": ["Food & movement", "खानपान और गतिविधि", "#244c43", "#f4ce77", ["meals","movement","weight","sleep"]],
  "Understand discharge": ["Discharge log", "स्राव में बदलाव", "#264b60", "#a2dfdd", ["discharge","cycle","symptoms","learn"]],
  "Wellbeing & discharge": ["Rest & wellbeing", "आराम और सेहत", "#403d65", "#dcc4f8", ["wellbeing","sleep","discharge","check"]],
  "Contraception": ["Birth control", "गर्भनिरोध", "#533248", "#f9bfbc", ["contraception","cycle","check","learn"]],
  "Sexual wellbeing": ["Private wellbeing", "निजी सेहत", "#623434", "#ffc898", ["intimacy","wellbeing","check","learn"]],
};
const general: Theme = ["Your day", "आपका दिन", "#45283d", "#ffc5a2", ["check","journal","cycle","meals"]];

export function hubPlan(journal: HubJournal | null, teen: boolean, today = localDate(), checked = false) {
  const setup = journal?.setup;
  const goal = setup?.goal ?? "";
  const adult = journal?.adult === true && !teen;
  const theme = (goal === "Sexual wellbeing" && !adult) || !Object.hasOwn(themes, goal) ? general : themes[goal];
  const answers = setup?.answers ?? {};
  const focus = (answers.focus ?? "").split(" · ");
  const priority: Action[] = [];
  if (focus.includes("Track movement")) priority.push("movement");
  if (focus.includes("Track changes in weight")) priority.push("weight");
  if (focus.includes("Understand discharge") || answers.bodySigns === "Yes") priority.push("discharge");
  if (focus.some(x => /symptom|energy/i.test(x))) priority.push("check");
  if (answers.regularity === "No" && theme[4].includes("cycle")) priority.push("history");
  if (focus.includes("Support sleep and wellbeing") || answers["impact sleep"] === "Yes" ||
      (answers.sleepGoals && answers.sleepGoals !== "Nothing") || answers.pregnancyTopics?.includes("Sleep")) priority.push("sleep");
  if (answers.wearable === "Yes") priority.push("movement");
  const [primary,...rest] = theme[4];
  const prefs = journal?.hub ?? defaultPreferences;
  const start = new Date(today + "T12:00:00");
  start.setDate(start.getDate() - 6);
  const since = localDate(start);
  const recent = (journal?.entries ?? []).filter(e => e.day >= since && e.day <= today);
  const done = new Set(recent.filter(e => e.day === today).map(e => e.kind));
  if (checked) done.add("check");
  // Only resurface sensitive trackers when the user chose them.
  const habits = dailyKinds.filter(a => ["sleep","steps","wellbeing","pulse","weight"].includes(a))
    .map(a => ({a, days: recent.filter(e => e.kind === a).length}))
    .filter(item => item.days >= 2).sort((a,b) => b.days - a.days).map(item => item.a);
  const eligible = (a: Action) => a !== primary && a !== "intimacy" && !prefs.hidden.includes(a) && Object.hasOwn(actions,a);
  const automatic = [...new Set([...priority, ...habits, ...rest])].filter(eligible);
  const shortcuts = [...new Set([...prefs.pinned.filter(a => a !== "intimacy" && Object.hasOwn(actions,a)), ...automatic.filter(a => !done.has(a)),
    ...automatic, ...(["check","journal","learn","movement","meals","symptoms"] as Action[]).filter(eligible)])].slice(0,3);
  return { theme, primary, shortcuts, done };
}

export function PersonalHealthTrack({journal, data, foodCount, failed, retry}: {
  journal: HubJournal | null; data: WellnessDashboardResponse; foodCount: number | null;
  failed: boolean; retry: () => void;
}) {
  const locale = useLocale();
  const hi = locale === "hi";
  const t = (en:string, hindi:string) => hi ? hindi : en;
  const prefix = locale === "en" ? "" : "/" + locale;
  const {theme, primary, shortcuts, done} = hubPlan(journal, data.profile.mode === "teen", data.date, data.today.check_in_completed);
  const [title,hindi,background,accent] = theme;
  const today = data.date || localDate();
  const [selected,select] = useState(today);
  const days = Array.from({length:7}, (_,i) => {
    const day = new Date(today + "T12:00:00");
    day.setDate(day.getDate() + i - 6);
    const date = localDate(day);
    return {date, day, count: journal?.entries.filter(e => e.day === date && (e.kind !== "intimacy" || (journal.adult && data.profile.mode !== "teen"))).length ?? 0};
  });
  const current = days.find(d => d.date === selected) ?? days[6];
  const timeline = journal?.timeline;
  const cycle = primary === "cycle";
  const logged = journal?.entries.some(e => e.kind === primary && e.day === today);
  let value = String(data.trends.check_ins_last_7);
  let caption = t("Check-in days · 7d","चेक-इन · ७ दिन");
  let message = data.today.check_in_completed ? t("Today’s check-in is saved. You can revisit it anytime.","आज का चेक-इन सहेजा गया है। आप इसे बदल सकती हैं।") : t("Take a moment to record how you feel today.","आज आप कैसा महसूस कर रही हैं? इसे दर्ज करें।");
  if (cycle) {
    value = String(data.cycle.cycle_day ?? "—");
    caption = t("Cycle day","चक्र का दिन");
    message = !data.cycle.cycle_day ? t("Add a period start date to see your cycle here.","चक्र देखने के लिए माहवारी शुरू होने की तारीख दर्ज करें।") :
      theme === themes["Trying to conceive"] ? t("Your calendar estimates can’t confirm ovulation.","कैलेंडर के अनुमान से ओव्यूलेशन की पुष्टि नहीं होती।") :
      data.cycle.next_period ? t("Next period estimated around ","अगली माहवारी का अनुमानित समय ") + new Date(data.cycle.next_period+"T12:00:00").toLocaleDateString(locale,{month:"long",day:"numeric"}) :
      t("Review your period dates and how you felt this cycle.","इस चक्र की तारीखें और अपने अनुभव देखें।");
  } else if (primary === "pregnancy") {
    value = timeline ? String(timeline.week) : "—";
    caption = t("Estimated week","अनुमानित सप्ताह");
    message = timeline ? t("Estimated due date · ","प्रसव की अनुमानित तारीख · ") + new Date(timeline.due+"T12:00:00").toLocaleDateString(locale,{dateStyle:"long"}) : t("Add your estimated due date to start your timeline.","समयरेखा के लिए प्रसव की अनुमानित तारीख जोड़ें।");
  } else if (primary === "meals") {
    value = String(foodCount ?? "—");
    caption = t("Foods today","आज के खाद्य पदार्थ");
    message = t("Review today’s meals or add your next snack.","आज का खाना देखें या अगला नाश्ता दर्ज करें।");
  } else if (primary !== "check") {
    value = String(journal?.entries.filter(e => e.kind === primary && e.day >= days[0].date && e.day <= today).length ?? 0);
    caption = t("Logs · 7 days","७ दिन की प्रविष्टियाँ");
    message = logged ? t("Today’s entry is saved. Open it to review or edit.","आज की प्रविष्टि सहेजी गई है। इसे देखें या बदलें।") : t("No entry today. Record only what you want to remember.","आज की कोई प्रविष्टि नहीं है। जो याद रखना चाहें वही लिखें।");
  }
  const label = (a:Action) => actions[a][hi ? 1 : 0];
  return <section className={styles.wrap} aria-labelledby="your-day">
    <div className={styles.hero} style={{backgroundColor:background}}>
      <div className={styles.copy}>
        <span>{days[6].day.toLocaleDateString(locale,{weekday:"long",day:"numeric",month:"long"})}</span>
        <h2 id="your-day">{hi ? hindi : title}</h2>
        <p>{message}</p>
        <Link style={{backgroundColor:accent}} href={prefix+actions[primary][2]}>{label(primary)} <ArrowUpRight size={18}/></Link>
      </div>
      <div className={styles.flower} style={{color:accent}}>
        <svg viewBox="-150 -150 300 300" aria-hidden="true">
          {Array.from({length:24},(_,i)=><g key={i} transform={`rotate(${i*15})`}>
            <path d="M0 -72 Q-38 -106 0 -140 Q38 -106 0 -72Z" fill="currentColor" fillOpacity={i%2 ? .11 : .23} stroke="currentColor" strokeOpacity=".65" strokeWidth=".8"/>
            <circle cy="-130" r="2" fill="currentColor"/>
          </g>)}
          <circle r="76" fill={background} stroke="currentColor"/>
          <circle r="70" fill="none" stroke="currentColor" strokeDasharray="1 5"/>
        </svg>
        <div><strong>{value}</strong><span>{caption}</span></div>
      </div>
    </div>
    <div className={styles.tools}>
      {shortcuts.map(a=>{const Icon=actions[a][3]; return <Link key={a} href={prefix+actions[a][2]}><Icon size={21}/><span>{label(a)}{done.has(a) && <small className="block mt-1">{t("Saved today","आज सहेजा")}</small>}</span><ArrowUpRight size={16}/></Link>})}
    </div>
    {failed ? <button onClick={retry} className="underline">{t("Retry loading your trackers","ट्रैकर फिर से लोड करें")}</button> : journal && <div className={styles.week}>
      <div><h3>{t("My journal","मेरी डायरी")}</h3><p aria-live="polite">{current.day.toLocaleDateString(locale,{day:"numeric",month:"short"})} · {current.count ? t(current.count+(current.count === 1 ? " entry" : " entries"),current.count+" प्रविष्टियाँ") : t("No entries","कोई प्रविष्टि नहीं")}</p></div>
      <div className={styles.dates}>{days.map(({date,day,count})=><button key={date} type="button" aria-label={day.toLocaleDateString(locale,{dateStyle:"full"})+" · "+count} aria-pressed={current.date===date} onClick={()=>select(date)}>
        <span>{day.toLocaleDateString(locale,{weekday:"short"})}</span>{day.getDate()}<i style={{visibility:count?"visible":"hidden"}}/>
      </button>)}</div>
      <Link href={prefix+"/health/journal#day-"+current.date}>{t("Open day","दिन देखें")} <ArrowUpRight size={15}/></Link>
    </div>}
  </section>
}
