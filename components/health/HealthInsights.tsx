"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { useState } from "react";
import { Sparkles, ArrowUpRight } from "lucide-react";
import { request } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { localDate } from "@/lib/local-date";

const topics = {
  sleep: ["Sleep", "नींद", "journal#log-sleep", "Record hours slept when you wake up.", "सुबह उठकर लिखें कि कितने घंटे सोईं।"],
  energy: ["Energy", "ऊर्जा", "check-in", "Check in at the same time each day to compare energy levels.", "ऊर्जा की तुलना के लिए रोज़ एक ही समय पर चेक-इन करें।"],
  mood: ["Mood", "मन की स्थिति", "check-in", "Record your mood alongside today's energy.", "आज अपनी ऊर्जा के साथ मन की स्थिति भी दर्ज करें।"],
  cycle: ["Period starts", "पीरियड की शुरुआत", "cycle", "Check the start dates on your calendar before adding a new period.", "नया पीरियड दर्ज करने से पहले कैलेंडर में पिछली तारीखें जाँचें।"],
  symptoms: ["Symptoms", "लक्षण", "check-in", "Note which symptoms you notice at your next check-in.", "अगले चेक-इन में जो लक्षण महसूस हों उन्हें दर्ज करें।"],
  activity: ["Movement", "गतिविधि", "activity", "Log the duration of your next activity.", "अगली गतिविधि में कितना समय लगा, यह दर्ज करें।"],
  nutrition: ["Meals", "भोजन", "nutrition", "Add your next meal while you remember the portions.", "अगली बार खाने के बाद भोजन और उसकी मात्रा दर्ज करें।"],
  pregnancy: ["Pregnancy", "गर्भावस्था", "journal#log-pregnancy", "Write down one change to discuss at your next appointment.", "अगली मुलाकात में डॉक्टर से पूछने के लिए एक बदलाव लिखें।"],
} as const;

type Topic = keyof typeof topics;
type Fact = {
  logged: number; previous: number; focus: boolean;
  average_hours: number | null; previous_hours: number | null; low_energy_days: number | null;
};
type Result = {
  mode: "ai" | "setup" | "summary";
  items: { topic: Topic; action: "track" | "compare" | "reflect" }[];
};
const endpoint = "/health-history/insights";

export function HealthInsights() {
  const hi = useLocale() === "hi";
  const t = (en: string, hindi: string) => hi ? hindi : en;
  const [days, setDays] = useState(30);
  const [preview, setPreview] = useState<{ end: string; facts: Partial<Record<Topic, Fact>> }>();
  const [selected, setSelected] = useState<Topic[]>([]);
  const [result, setResult] = useState<Result>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const keys = Object.keys(preview?.facts ?? {}) as Topic[];
  const hasLogs = selected.some(k => preview?.facts[k]?.logged);
  const dateLabel = (offset: number) => {
    const d = new Date(preview!.end + "T12:00:00");
    d.setDate(d.getDate() - offset);
    return d.toLocaleDateString(hi ? "hi-IN" : "en-GB", { day: "numeric", month: "short" });
  };

  async function load(generate: boolean) {
    const { token, user } = useAuthStore.getState();
    if (!token || !user || busy) return;
    setBusy(true);
    setError("");
    setResult(undefined);
    try {
      if (generate && preview) {
        const evidence = Object.fromEntries(selected.map(k => [k, preview.facts[k]]));
        const data = await request<Result>(endpoint, { method: "POST", token,
          body: { days, end: preview.end, evidence, consent: true } });
        if (useAuthStore.getState().user?.id === user.id) setResult(data);
      } else {
        const end = localDate();
        const facts = await request<Partial<Record<Topic, Fact>>>(endpoint + "/preview", {
          method: "POST", token, body: { days, end },
        });
        if (useAuthStore.getState().user?.id !== user.id) return;
        setPreview({ facts, end });
        setSelected(Object.keys(facts) as Topic[]);
      }
    } catch {
      setPreview(undefined);
      setError(t("Check your permission and refresh the preview before trying again.", "अनुमति जाँचें और दोबारा प्रीव्यू देखें।"));
    } finally {
      setBusy(false);
    }
  }

  function details(f: Fact) {
    return <>
      {f.focus && <span className="block text-xs font-bold text-berry">{t("From your setup", "आपकी प्राथमिकता")}</span>}
      <span className="block">{t("Days logged", "दर्ज दिन")} · {f.logged} / {f.previous}</span>
      {f.average_hours != null || f.previous_hours != null ? <span className="block">{t("Mean hours", "औसत घंटे")} · {f.average_hours ?? "—"} / {f.previous_hours ?? "—"}</span> : null}
      {f.low_energy_days != null && <span className="block">{t("Low energy days now", "इस बार कम ऊर्जा के दिन")} · {f.low_energy_days}</span>}
    </>;
  }

  return <section aria-label={t("Personal insights", "आपकी रिपोर्ट")} className="space-y-4 rounded-3xl bg-[#fffaf3] p-4 text-sm text-[#392441] sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 font-display text-xl font-bold"><Sparkles size={20} />{t("Your patterns", "आपके रिकॉर्ड का सार")}</h3>
      <div className="flex flex-wrap gap-1">
        {[7, 30, 90].map(n => <button type="button" key={n} aria-pressed={days === n} disabled={busy}
          className={"rounded-full px-3 py-3 font-semibold " + (days === n ? "bg-[#422852] text-white" : "bg-[#eee6f4]")}
          onClick={() => { setDays(n); setPreview(undefined); setResult(undefined); setError(""); }}>
          {n} {t("days", "दिन")}
        </button>)}
      </div>
    </div>
    <p>{t("Compare your logs with the preceding period. Preview stays in Sakhi. Only the selected totals, averages, setup flags and window length go to the AI provider when you request insights.",
      "पिछली अवधि से तुलना करें। प्रीव्यू सखी में रहता है। रिपोर्ट माँगने पर केवल चुने हुए आँकड़े, औसत, प्राथमिकता के संकेत और अवधि AI सेवा को भेजे जाते हैं।")}</p>
    <button type="button" className="font-bold text-berry underline underline-offset-4" disabled={busy} onClick={() => load(false)}>
      {preview ? t("Refresh preview", "प्रीव्यू अपडेट करें") : t("Preview my data", "मेरे आँकड़े देखें")}
    </button>
    {preview && (keys.length ? <>
      <p className="font-bold">{t("Current / Previous", "इस बार / पिछली बार")} · {dateLabel(days-1)} – {dateLabel(0)} / {dateLabel(days*2-1)} – {dateLabel(days)}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {keys.map(k => <label key={k} className={"flex cursor-pointer items-start gap-3 rounded-2xl border p-3 " + (selected.includes(k) ? "border-[#aa94b6] bg-white" : "border-transparent bg-[#efece8]")}>
          <input type="checkbox" checked={selected.includes(k)} disabled={busy} className="mt-1 h-4 w-4 shrink-0 accent-[#522b69]"
            onChange={e => { setResult(undefined); setSelected(e.target.checked ? [...selected,k] : selected.filter(i => i !== k)); }} />
          <span><strong>{topics[k][hi ? 1 : 0]}</strong>{details(preview.facts[k]!)}</span>
        </label>)}
      </div>
      <p>{t("Missing entries tell us nothing about how you felt. This is a tracking guide, not a diagnosis.", "खाली दिनों से आपकी सेहत का अनुमान नहीं लगाया जा सकता। यह रिकॉर्ड रखने में मदद है, निदान नहीं।")}</p>
      <button type="button" disabled={busy || !selected.length} onClick={() => load(true)} className="rounded-2xl bg-[#422852] px-5 py-3 font-bold text-white disabled:opacity-50">
        {hasLogs ? t("Share selection for AI insights", "चुने आँकड़े भेजकर AI रिपोर्ट पाएँ") : t("See starting steps without AI", "बिना AI के शुरुआत के सुझाव देखें")}
      </button>
    </> : <p>{t("Add a check-in to start, then refresh.", "पहले चेक-इन करें, फिर प्रीव्यू अपडेट करें।")} <Link className="underline" href={(hi ? "/hi" : "") + "/health/check-in"}>{t("Check in", "चेक-इन")}</Link></p>)}
    {busy && <p role="status">{t("Preparing…", "तैयार हो रहा है…")}</p>}
    {error && <p role="alert">{error}</p>}
    {result && preview && <div role="status" className="space-y-3">
      <strong>{result.mode === "ai" ? t("AI picks for you", "AI के चुने सुझाव") : result.mode === "setup" ? t("Based on your setup · No AI", "आपकी प्राथमिकताओं से · बिना AI") : t("AI unavailable · Log summary", "AI उपलब्ध नहीं है · रिकॉर्ड का सार")}</strong>
      <div className="grid gap-3 md:grid-cols-2">
        {result.items.map(({topic, action}, i) => {
          const f = preview.facts[topic]!;
          const [en, hindi, path, step, stepHi] = topics[topic];
          const diff = topic === "sleep" ? Number(((f.average_hours ?? 0) - (f.previous_hours ?? 0)).toFixed(1)) : f.logged - f.previous;
          return <article key={topic} className={"space-y-2 rounded-2xl p-4 " + (i ? "bg-[#f1e6fa]" : "bg-[#dcefe8]")}>
            <h4 className="font-display text-lg font-bold">{t(en, hindi)}</h4>
            {details(f)}
            {action === "compare" && <p>{topic === "sleep" ? t("Change in average hours on logged nights", "दर्ज रातों की औसत नींद में बदलाव (घंटे)") : t("Change in days logged", "दर्ज दिनों में बदलाव")} · {diff > 0 ? "+" : ""}{diff}</p>}
            {action === "reflect" && <p>{t("Think back to one logged day. What felt different about your routine?", "किसी एक दर्ज दिन को याद करें। उस दिन आपकी दिनचर्या में क्या अलग था?")}</p>}
            <Link className="inline-block font-bold underline underline-offset-4" href={(hi ? "/hi" : "") + "/health/" + path}>{t(step, stepHi)} <ArrowUpRight className="inline" size={16}/></Link>
          </article>;
        })}
      </div>
    </div>}
  </section>;
}
