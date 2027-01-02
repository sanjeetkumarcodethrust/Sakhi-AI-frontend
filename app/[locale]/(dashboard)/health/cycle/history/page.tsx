"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { localDate } from "@/lib/local-date";
import { cycleApi, wellnessApi, type MenstrualCycleResponse, type PeriodLogResponse } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";

export default function CycleHistoryPage() {
  const t = useTranslations("CycleTracker.history");
  const tHealth = useTranslations("Health");
  const locale = useLocale();
  const cycleHref = locale === "en" ? "/health/cycle" : `/${locale}/health/cycle`;
  const format = useFormatter();
  const token = useAuthStore((s) => s.token);
  
  const [periods, setPeriods] = useState<PeriodLogResponse[]>([]);
  const [editing, setEditing] = useState<PeriodLogResponse | null>(null);
  const [mutationError, setMutationError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportStatus, setReportStatus] = useState("");
  const [cycles, setCycles] = useState<MenstrualCycleResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<unknown>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setCycles([]);
    setPeriods([]);
    setEditing(null);
    setMutationError("");
    setError(null);
    setIsLoading(!!token);
    if (!token) return;
    void Promise.all([cycleApi.listCycles(token, 50), cycleApi.listPeriods(token)])
      .then(([cycles, logs]) => { if (active) { setCycles(cycles); setPeriods(logs); } })
      .catch(err => { if (active) setError(err); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [token, retry]);

  async function changePeriod(action: () => Promise<unknown>) {
    if (saving) return;
    setSaving(true);
    setMutationError("");
    try {
      await action();
      setRetry(value => value + 1);
    } catch (err) {
      setMutationError(err instanceof Error ? err.message : "Could not update period.");
    } finally {
      setSaving(false);
    }
  }

  async function downloadSummary() {
    if (!token || reporting) return;
    setReporting(true);
    setReportStatus("");
    try {
      const recentCycles = cycles.filter(cycle => cycle.is_complete).slice(0, 6);
      const fallbackStart = new Date();
      fallbackStart.setDate(fallbackStart.getDate() - 90);
      const symptomStart = recentCycles.at(-1)?.cycle_start_date ?? localDate(fallbackStart);
      const symptomLogs = [] as Awaited<ReturnType<typeof wellnessApi.listSymptoms>>;
      let offset = 0;
      let symptomHistoryAvailable = true;
      let reachedSymptomStart = false;
      try {
        while (offset < 5000) {
          const batch = await wellnessApi.listSymptoms(token, 100, offset);
          symptomLogs.push(...batch.filter(item => item.start_date >= symptomStart));
          const reachedOlderHistory = batch.length > 0 && batch[batch.length - 1].start_date < symptomStart;
          if (batch.length < 100 || reachedOlderHistory) { reachedSymptomStart = true; break; }
          offset += batch.length;
        }
      } catch {
        symptomHistoryAvailable = false;
      }
      const symptomHistoryTruncated = symptomHistoryAvailable && !reachedSymptomStart && offset >= 5000;
      const groupedSymptoms = new Map<string, { count: number; severities: Map<string, number> }>();
      for (const item of symptomLogs) {
        const group = groupedSymptoms.get(item.symptom_code) ?? { count: 0, severities: new Map<string, number>() };
        group.count += 1;
        group.severities.set(item.severity, (group.severities.get(item.severity) ?? 0) + 1);
        groupedSymptoms.set(item.symptom_code, group);
      }
      const topSymptoms = [...groupedSymptoms.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5);
      const lines = [
        "Sakhi cycle history summary",
        `Created: ${localDate()}`,
        "Personal tracking data for discussion with a healthcare professional. This summary is not a diagnosis or clinical advice.",
        "",
        "Recent complete cycles",
        "Cycle start | Cycle end | Length (days) | Period duration (days)",
        ...recentCycles.map(cycle => [cycle.cycle_start_date, cycle.cycle_end_date ?? "Not logged", cycle.cycle_length_days ?? "Not available", cycle.period_duration_days ?? "Not available"].join(" | ")),
        "",
        "Recent period logs",
        "Start date | End date | Flow",
        ...periods.slice(0, 6).map(period => [period.start_date, period.end_date ?? "Not logged", period.flow.toLowerCase()].join(" | ")),
        "",
        `Symptoms logged since ${symptomStart}`,
        ...(symptomHistoryAvailable
          ? topSymptoms.length
            ? [`${symptomHistoryTruncated ? "Top five in the retrieved portion" : "Top five by log count"} | Count | Severity counts`, ...topSymptoms.map(([code, group]) => `${code} | ${group.count} | ${[...group.severities.entries()].map(([severity, count]) => `${severity.toLowerCase()}: ${count}`).join(", ")}`), "Free-text symptom notes are not included."]
            : ["No symptom logs found in this period."]
          : ["Symptom history could not be loaded; this file contains cycle and period history only."]),
      ];
      if (useAuthStore.getState().token !== token) return;
      const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `sakhi-cycle-summary-${localDate()}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setReportStatus(!symptomHistoryAvailable ? "Summary downloaded, but symptom history could not be loaded." : symptomHistoryTruncated ? "Summary downloaded; symptom counts are based on the latest retrieved logs." : "Summary downloaded with cycle, period, and symptom counts.");
    } catch {
      setReportStatus("Could not prepare the summary. Please try again.");
    } finally {
      setReporting(false);
    }
  }

  if (!token) return (
    <div className="flex flex-1 flex-col justify-center rounded-2xl border border-[#E8DED3] bg-[#FFFDF9] p-6 shadow-sm">
      <p className="text-sm text-[#36212B]/80">Sign in to view cycle history.</p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16 text-ink/50">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col pb-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#36212B] md:text-3xl">{t("title")}</h1>
        <Link
          href={cycleHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DED3] bg-[#FFFDF9] px-3.5 py-1.5 text-sm font-medium text-[#76283E] transition-colors hover:border-[#76283E]/40 hover:bg-[#F6E9E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76283E]/50"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tHealth("cycle")}</span>
        </Link>
      </div>

      {isHealthProfileRequiredError(error) ? (
        <HealthProfileRequiredCard section="your cycle history" />
      ) : error ? (
        <Card padding="md" className="flex flex-col items-start gap-4">
          <p role="alert" className="text-sm text-ink">
            {error instanceof Error ? error.message : "Unable to load cycle history."}
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={() => setRetry(value => value + 1)}>
            Retry
          </Button>
        </Card>
      ) : null}
      <Button onClick={() => void downloadSummary()} variant="secondary" size="sm" disabled={reporting || !!error}>{reporting ? "Preparing…" : "Download summary"}</Button>
      {reportStatus && <p role="status">{reportStatus}</p>}
      {!error && <section className="mb-8 space-y-3" aria-label="Period logs">
        <h2 className="font-semibold">Period logs</h2>
        {mutationError && <p role="alert">{mutationError}</p>}
        {periods.length === 0 && <p>No period entries yet.</p>}
        {periods.map(period => (
          <Card key={period.id} padding="md">
            <p>{period.start_date}{period.end_date ? ` to ${period.end_date}` : ""} · {period.flow.toLowerCase()}</p>
            {editing?.id === period.id ? (
              <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={event => {
                event.preventDefault();
                void changePeriod(() => cycleApi.updatePeriod(token, period.id, {
                  flow: editing.flow, end_date: editing.end_date || null,
                }));
              }}>
                <label>End date <input type="date" min={period.start_date} max={localDate()}
                  value={editing.end_date ?? ""} onChange={event => setEditing({ ...editing, end_date: event.target.value })} /></label>
                <label>Flow <select value={editing.flow} onChange={event => setEditing({ ...editing, flow: event.target.value })}>
                  {["LIGHT", "MEDIUM", "HEAVY", "SPOTTING", "UNKNOWN"].map(flow => <option key={flow} value={flow}>{flow.toLowerCase()}</option>)}
                </select></label>
                <Button size="sm" type="submit" disabled={saving}>Save</Button>
                <Button size="sm" type="button" variant="ghost" disabled={saving} onClick={() => setEditing(null)}>Cancel</Button>
              </form>
            ) : (
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="ghost" disabled={saving} onClick={() => setEditing(period)}>Edit</Button>
                <Button size="sm" variant="ghost" disabled={saving} onClick={() => {
                  if (window.confirm("Delete this period entry?")) {
                    void changePeriod(() => cycleApi.deletePeriod(token, period.id));
                  }
                }}>Delete</Button>
              </div>
            )}
          </Card>
        ))}
      </section>}
      {!error && cycles.length === 0 && <p>No cycles recorded yet.</p>}
      <div className="space-y-3">
        {cycles.map((cycle) => (
          <Card key={cycle.id} padding="md" className="flex items-center justify-between">
            <div>
              <div className="font-medium text-ink text-lg">
                {format.dateTime(new Date(cycle.cycle_start_date + "T00:00:00"), { month: 'long', year: 'numeric' })}
              </div>
              <div className="text-sm text-ink/60 mt-1">
                {format.dateTime(new Date(cycle.cycle_start_date + "T00:00:00"), { dateStyle: 'medium' })}
                {cycle.cycle_end_date && ` – ${format.dateTime(new Date(cycle.cycle_end_date + "T00:00:00"), { dateStyle: 'medium' })}`}
              </div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-ink text-xl">
                {cycle.cycle_length_days ? `${cycle.cycle_length_days} ${t("days")}` : t("current")}
              </div>
              {cycle.period_duration_days && (
                <div className="text-xs text-ink/50 mt-1">
                  Period: {cycle.period_duration_days} days
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
