"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocale, useTranslations, useFormatter } from "next-intl";
import { localDate } from "@/lib/local-date";
import { cycleApi, type MenstrualCycleResponse, type PeriodLogResponse } from "@/lib/api";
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
