"use client";

import { HealthInsights } from "./HealthInsights";
import { useLocale } from "next-intl";
import { useRef, useState, type FormEvent } from "react";
import { request, healthApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

const topics = {
  cycle: "Periods",
  symptoms: "Symptoms",
  mood: "Mood",
  energy: "Energy",
  nutrition: "Nutrition",
  activity: "Activity",
};
type Topic = keyof typeof topics;
type Answer = { answer: string; start: string; end: string; records_used: number; truncated: boolean };

export function HealthHistoryAssistant({ initialConsent }: { initialConsent: boolean }) {
  const hi = useLocale() === "hi";
  const [consent, setConsent] = useState(initialConsent);
  const [topic, setTopic] = useState<Topic>("cycle");
  const [days, setDays] = useState(30);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  async function run(action: (token: string) => Promise<void>) {
    const { token, user } = useAuthStore.getState();
    if (pending.current || !token || !user) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await action(token);
    } catch (err) {
      if (useAuthStore.getState().user?.id === user.id) {
        setError(err instanceof Error ? err.message : "Please try again.");
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function ask(event: FormEvent) {
    event.preventDefault();
    const message = question.trim();
    if (!message) return;
    void run(async (token) => {
      setAnswer(null);
      const result = await request<Answer>("/health-history/question", {
        method: "POST", token, body: { message, days, topic },
      });
      setAnswer(result);
    });
  }

  return (
    <section aria-label="Ask about your health history" className="signature-history my-6 space-y-4 rounded-3xl border border-peach bg-white p-5">
      <h2 className="font-display text-xl font-bold text-ink">{hi ? "आपकी रिपोर्ट और स्वास्थ्य के सवाल" : "Personal insights & health history"}</h2>
      <p className="text-sm text-ink/70">{hi ? "अपनी प्राथमिकताओं और रिकॉर्ड से सुझाव पाएँ या सवाल पूछें। यह सामान्य चैट से अलग है।" : "Get suggestions based on your setup and logs, or ask a question. This stays separate from General Chat."}</p>
      {!consent ? (
        <>
          <p className="text-sm text-ink/70">{hi ? "रिपोर्ट माँगने पर चुने आँकड़े और सवाल पूछने पर संबंधित रिकॉर्ड सखी की AI सेवा से साझा होते हैं।" : "Sakhi shares selected statistics with its AI provider for insights, or relevant health records when you ask a question."}</p>
          <button type="button" disabled={busy} className="font-semibold text-berry underline" onClick={() => void run(async (token) => {
            await healthApi.updatePermissions({ ai_health_personalization_enabled: true }, token);
            setConsent(true);
          })}>{hi ? "AI सुझाव चालू करें" : "Enable AI personalization"}</button>
        </>
      ) : (
        <>
          <HealthInsights />
          <form className="space-y-3" onSubmit={ask}>
            <div className="flex flex-wrap gap-4">
              <label className="text-sm">Category
                <select className="ml-2 rounded-lg border border-peach p-2" disabled={busy} value={topic} onChange={(event) => { setTopic(event.target.value as Topic); setAnswer(null); }}>
                  {Object.entries(topics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="text-sm">Time range
                <select className="ml-2 rounded-lg border border-peach p-2" disabled={busy} value={days} onChange={(event) => { setDays(Number(event.target.value)); setAnswer(null); }}>
                  {[7, 30, 90].map((value) => <option key={value} value={value}>Last {value} days</option>)}
                </select>
              </label>
            </div>
            <label className="block text-sm">Your question
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)} required maxLength={2000} rows={2}
                placeholder="What patterns show up in these entries?" className="mt-1 block w-full rounded-xl border border-peach p-3" />
            </label>
            <button disabled={busy || !question.trim()} className="rounded-xl bg-berry px-4 py-2 font-semibold text-white disabled:opacity-50">
              {busy ? "Checking your logs…" : "Ask Sakhi"}
            </button>
          </form>
          {answer && <div role="status" className="rounded-xl bg-blush/50 p-4">
            <p className="text-xs font-semibold">{answer.records_used} entries · {answer.start} to {answer.end}{answer.truncated && " · Most recent 200 only"}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{answer.answer}</p>
          </div>}
          <button type="button" disabled={busy} className="text-xs text-berry underline" onClick={() => void run(async (token) => {
            await healthApi.updatePermissions({ ai_health_personalization_enabled: false }, token);
            setAnswer(null);
            setQuestion("");
            setConsent(false);
          })}>{hi ? "AI सुझाव बंद करें" : "Disable AI personalization"}</button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-berry">{error}</p>}
    </section>
  );
}
