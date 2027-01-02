import type { WellnessDashboardResponse } from "@/lib/api";
import { actions, dailyKinds, hubPlan, type Action, type HubJournal } from "./PersonalHealthTrack";
import { localDate } from "@/lib/local-date";

export type Story = {
  id: string; title: string; reason: string; text: string; action: Action;
};

export function dailyStories(journal: HubJournal, data: WellnessDashboardResponse, foods: number | null, hi: boolean) {
  if (journal.hub?.stories === false) return [];
  const t = (en: string, hindi: string) => hi ? hindi : en;
  const {primary, shortcuts, done} = hubPlan(journal, data.profile.mode === "teen", data.date, data.today.check_in_completed);
  const stories: Story[] = [];
  const hidden = new Set(journal.hub?.hidden);
  const day = Math.floor(Date.parse(data.date) / 86400000);
  const first = new Date(data.date + "T12:00:00");
  first.setDate(first.getDate()-6);
  const start = localDate(first);
  const entries = journal.entries.filter(e => dailyKinds.includes(e.kind as Action) && !hidden.has(e.kind as Action)
    && e.day >= start && e.day <= data.date);
  const add = (id:string,title:string,reason:string,text:string,action:Action) => {
    if (!hidden.has(action) && action !== "intimacy") stories.push({id,title,reason,text,action});
  };
  const fromGoal = t("From your starting goal","आपके चुने हुए लक्ष्य से");
  const fromDay = t("From today’s log","आज की डायरी से");
  const fromWeek = t("Last seven days","पिछले सात दिन");
  if (primary === "cycle") {
    const planning = journal.setup?.goal === "Trying to conceive";
    const cycle = data.cycle.cycle_day;
    add("cycle", planning ? t("Planning ahead","गर्भधारण की तैयारी") : t("Cycle notes","चक्र की डायरी"), fromGoal,
      (cycle ? t(`Your calendar shows cycle day ${cycle}. `,`कैलेंडर के अनुसार आज चक्र का दिन ${cycle} है। `) : "") +
      (planning ? t("Use your recorded dates for context. A calendar alone cannot confirm ovulation.","दर्ज तारीखें देखें। केवल कैलेंडर से ओव्यूलेशन की पुष्टि नहीं होती।") :
      cycle ? t("Compare your recent start dates in your calendar.","कैलेंडर में पिछली माहवारियों की तारीखें देखें।") :
      t("Add a period start date when you know it.","याद हो तो माहवारी शुरू होने की तारीख दर्ज करें।")), "cycle");
  } else if (primary === "pregnancy") {
    const time = journal.timeline;
    add("timeline", t("Your timeline","आपकी समयरेखा"),fromGoal,time ?
      t(`Your estimate is ${time.week} weeks and ${time.days} days. Write down a question for your next visit.`,`अनुमानित समय ${time.week} सप्ताह और ${time.days} दिन है। अगली मुलाकात के लिए एक सवाल लिखें।`) :
      t("You can start with a note or add an estimated due date later.","एक नोट से शुरुआत करें या प्रसव की अनुमानित तारीख बाद में जोड़ें।"),primary);
  } else if (primary === "meals") {
    add("food", t("Food diary","खाने की डायरी"),fromGoal,
      foods == null ? t("Open your diary to review meals.","भोजन देखने के लिए डायरी खोलें।") :
      t(`Food items recorded today: ${foods}. What meal would you like to remember?`,`आज दर्ज खाद्य पदार्थ: ${foods}। आप कौन सा खाना याद रखना चाहेंगी?`),primary);
  } else if (primary !== "intimacy" && primary !== "check") {
    const count = entries.filter(e=>e.kind === primary).length;
    add("focus",t("Your focus","आपकी प्राथमिकता"),fromGoal,
      t(`${actions[primary][0]} · ${count} entries in seven days. `,`${actions[primary][1]} · सात दिन में ${count} प्रविष्टियाँ। `) +
      (done.has(primary) ? t("Today’s entry is ready to review.","आज की प्रविष्टि देखें।") : t("Add a note if useful today.","चाहें तो आज एक नोट जोड़ें।")),primary);
  }
  const sleep = entries.filter(e=>e.kind==="sleep" && e.value && Number.isFinite(Number(e.value)));
  const night = sleep.find(e=>e.day === data.date);
  const sleepGoal = journal.setup?.answers.sleepGoals;
  if (sleep.length || shortcuts.includes("sleep") || (sleepGoal && sleepGoal !== "Nothing")) {
    const average = sleep.reduce((sum,e)=>sum+Number(e.value),0)/Math.max(1,sleep.length);
    add("rest",t("Sleep diary","नींद की डायरी"),night ? fromDay : sleep.length ? fromWeek : t("Your sleep preferences","आपकी नींद की पसंद"),
      (night ? t(`Today you logged ${night.value} hours. `,`आज आपने ${night.value} घंटे की नींद लिखी। `) : "") +
      (sleep.length ? t(`Average over ${sleep.length} logged ${sleep.length === 1 ? "night" : "nights"} in seven days: ${average.toFixed(1)} hours. Unlogged nights are left out.`,`पिछले सात दिन में दर्ज ${sleep.length} ${sleep.length === 1 ? "रात" : "रातों"} का औसत ${average.toFixed(1)} घंटे है। खाली दिन शामिल नहीं हैं।`) :
      t("Record last night’s sleep and how rested you felt when you woke up.","कल रात की नींद और सुबह की ताज़गी का अनुभव लिखें।")), "sleep");
  }
  const {today} = data;
  const reflection = [
    t("What gave you energy today?","आज आपको किस चीज़ से ऊर्जा मिली?"),
    t("How did you feel when you woke up?","जागने पर आपको कैसा लगा?"),
    t("What changed in your mood today?","आज आपके मन में क्या बदलाव आया?"),
    t("What would you like to remember about today?","आज की कौन सी बात आप याद रखना चाहेंगी?"),
  ][day % 4];
  const prompt = today.symptoms_count > 0
    ? t("What were you doing when you noticed the symptoms?", "लक्षण महसूस होने पर आप क्या कर रही थीं?")
    : ["LOW", "VERY_LOW"].includes(today.energy ?? "")
      ? t("Which part of your day took the most energy?", "दिन के किस हिस्से में सबसे ज़्यादा ऊर्जा लगी?")
      : reflection;
  add("check",t("A moment for you","अपने लिए एक पल"),today.check_in_completed ? fromDay : t("Daily reflection","आज का सवाल"),
    (today.check_in_completed ? t(`Check-in saved. Symptoms logged: ${today.symptoms_count}. `,`चेक-इन सहेजा गया। दर्ज लक्षण: ${today.symptoms_count}। `) : "")+prompt,"check");
  const routine = entries.filter(e=>e.day===data.date && ["steps","weight","pulse","wellbeing"].includes(e.kind));
  for (const kind of ["steps","weight","pulse","wellbeing"] as const) {
    const item = routine.find(e=>e.kind===kind);
    if (!item?.value || !Number.isFinite(Number(item.value))) continue;
    const [title,unit] = {
      steps:[t("Movement","गतिविधि"),t("steps","कदम")], weight:[t("Weight","वज़न"),t("kg","किलो")],
      pulse:[t("Heart rate","हृदय गति"),"bpm"], wellbeing:[t("Your rating","आपकी रेटिंग"),"/ 5"],
    }[kind];
    add(kind,title,fromDay,t(`Today you recorded ${item.value} ${unit}. You can revisit the entry and add context.`,`आज आपने ${item.value} ${unit} दर्ज किया। चाहें तो एक नोट जोड़ें।`),kind);
  }
  const days = new Set(entries.map(e=>e.day)).size;
  add("week",t("Your week","आपका सप्ताह"),fromWeek,t(`You have visible journal entries on ${days} of the last 7 days. A blank day simply means no entry is shown.`,`पिछले ७ दिनों में ${days} दिन की प्रविष्टियाँ दिख रही हैं। खाली दिन का मतलब है कि कोई प्रविष्टि नहीं दिख रही है।`),"journal");
  return stories;
}
