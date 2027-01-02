"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CircleHelp } from "lucide-react";
import { useFormatter, useLocale } from "next-intl";
import { Card } from "@/components/ui/Card";
import { useAuthStore } from "@/lib/auth-store";
import { cycleApi, type CycleCalendarDay, type CycleCalendarResponse } from "@/lib/api";
import { localDate } from "@/lib/local-date";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

interface Props {
  onSaved: () => Promise<void>;
  onLogPeriod: (date: string) => void;
}

export function CycleCalendar({ onLogPeriod, onSaved }: Props) {
  const token = useAuthStore(s => s.token);
  const locale = useLocale();
  const hi = locale === "hi";
  const format = useFormatter();
  const [monthDate, setMonthDate] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [calendar, setCalendar] = useState<CycleCalendarResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState(localDate());
  const [revision, refresh] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!token) return;
    let current = true;
    setCalendar(null);
    setLoading(true);
    setError(false);
    cycleApi.getCalendar(token, monthDate.getFullYear(), monthDate.getMonth() + 1)
      .then(data => { if (current) setCalendar(data); })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, monthDate, revision]);

  const dayMap = useMemo(() => new Map((calendar?.days ?? []).map(day => [day.date, day])), [calendar]);
  const selected = dayMap.get(selectedDate);
  const firstOffset = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1).getDay();
  const daysInMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const monthLabel = format.dateTime(monthDate, { month: "long", year: "numeric" });

  function shiftMonth(delta: number) {
    const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + delta, 1);
    setSaveError(false);
    setMonthDate(next);
    setSelectedDate(dateKey(next.getFullYear(), next.getMonth(), 1));
  }

  function dayClass(day?: CycleCalendarDay) {
    const state = day?.is_period_day
      ? "bg-[#a9435b] text-white shadow-sm"
      : day?.is_estimated_period
        ? "border-2 border-dashed border-[#b95368] bg-[#fff5f4] text-[#7b3044]"
        : day?.is_estimated_ovulation
          ? "bg-[#467f74] text-white shadow-sm"
          : day?.is_estimated_fertile
            ? "bg-[#e5f1ed] text-[#315d55]"
            : "bg-white text-[#34272b] hover:bg-[#f4ece8]";
    return `${state} ${day?.is_today ? "ring-2 ring-[#dca85f] ring-offset-2" : ""} ${selectedDate === day?.date ? "outline outline-2 outline-[#3c2432] outline-offset-2" : ""}`;
  }

  return (
    <Card padding="lg" className="overflow-hidden border-[#e9ddd7] bg-[#fffefa]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[#806c6d]">
            <CalendarDays size={15} aria-hidden="true" /> Cycle calendar
          </div>
          <h3 className="mt-2 font-display text-2xl font-medium text-[#34272b]">Your month, at a glance</h3>
          <p className="mt-1 text-sm text-[#796c6c]">Tap a day to see what you logged or what is estimated.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#e9ddd7] bg-white p-1">
          <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month" className="grid h-9 w-9 place-items-center rounded-full text-[#4b343e] hover:bg-[#f5ece8]"><ChevronLeft size={18} /></button>
          <span className="min-w-28 text-center text-sm font-semibold text-[#3d2d33]">{monthLabel}</span>
          <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" className="grid h-9 w-9 place-items-center rounded-full text-[#4b343e] hover:bg-[#f5ece8]"><ChevronRight size={18} /></button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 gap-y-2 text-center" aria-label={`${monthLabel} cycle calendar`}>
        {WEEKDAYS.map((weekday, index) => <div key={weekday} className="pb-2 text-[10px] font-bold uppercase tracking-wider text-[#938486]">{locale === "hi" ? ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"][index] : weekday}</div>)}
        {Array.from({ length: firstOffset }, (_, index) => <div aria-hidden="true" key={`blank-${index}`} />)}
        {Array.from({ length: daysInMonth }, (_, index) => {
          const dayNumber = index + 1;
          const key = dateKey(monthDate.getFullYear(), monthDate.getMonth(), dayNumber);
          const day = dayMap.get(key);
          return <button key={key} type="button" aria-label={day?.aria_label ?? format.dateTime(new Date(monthDate.getFullYear(), monthDate.getMonth(), dayNumber), { dateStyle: "full" })}
            aria-pressed={selectedDate === key} onClick={() => setSelectedDate(key)}
            className={`mx-auto grid aspect-square w-full max-w-9 place-items-center rounded-full text-xs font-semibold transition ${dayClass(day)}`}>
            {dayNumber}
          </button>;
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#eee4de] pt-4 text-[11px] text-[#685a5c]" aria-label="Calendar legend">
        <Legend color="bg-[#a9435b]" label="Logged period" />
        <Legend color="border-2 border-dashed border-[#b95368] bg-[#fff5f4]" label="Estimated period" />
        <Legend color="bg-[#e5f1ed]" label="Fertile window" />
        <Legend color="bg-[#467f74]" label="Estimated ovulation" />
        <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded-full ring-2 ring-[#dca85f] ring-offset-1" />Today</span>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-[#f7f1ec] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#816c6e]">Selected day</p>
          <p className="mt-1 font-display text-lg text-[#392b31]">{format.dateTime(new Date(`${selectedDate}T12:00:00`), { dateStyle: "full" })}</p>
          {selected?.is_period_day ? <p className="mt-1 text-sm text-[#6f3445]">Period logged{selected.flow && selected.flow !== "UNKNOWN" ? ` · ${selected.flow.toLowerCase()} flow` : ""}.</p>
            : selected?.is_estimated_period ? <p className="mt-1 text-sm text-[#7b3044]">Estimated period day. This is a forecast, not a confirmed log.</p>
              : selected?.is_estimated_ovulation ? <p className="mt-1 text-sm text-[#315d55]">Estimated ovulation day. This is not a measurement.</p>
                : selected?.is_estimated_fertile ? <p className="mt-1 text-sm text-[#315d55]">Estimated fertile-window day.</p>
                  : <p className="mt-1 text-sm text-[#786b6b]">No cycle event recorded for this date.</p>}
          {selected?.symptom_codes?.length ? <p className="mt-2 text-sm">
            {hi ? "इस दिन शुरू हुए लक्षण" : "Symptoms starting this day"} · {selected.symptom_codes.join(", ").replaceAll("_", " ")}
          </p> : null}
          {error && <p role="status" className="mt-1 text-xs text-[#8b3c4c]">Calendar data could not load. Try again in a moment.</p>}
          {loading && <p role="status" className="mt-1 text-xs text-[#786b6b]">Refreshing this month…</p>}
        </div>
        {!loading && !error && selected && !selected.is_period_day && selectedDate <= localDate() && <button type="button" onClick={() => onLogPeriod(selectedDate)}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-[#4c2b3c] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#63394e]">
          Log period on this date
        </button>}
        <div className="flex items-center gap-1 text-[11px] text-[#786b6b] sm:max-w-48"><CircleHelp size={14} className="shrink-0" aria-hidden="true" />Estimates become more useful as you add cycle history.</div>
      </div>
      {selected?.period_id && selected.period_start && token && <details key={selectedDate} className="mt-3 rounded-2xl bg-white p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-berry">{hi ? "पीरियड में बदलाव करें" : "Edit period"} · {selected.period_start}</summary>
        <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={async event => {
          event.preventDefault();
          if (saving || !selected.period_id) return;
          const fields = new FormData(event.currentTarget);
          setSaving(true);
          setSaveError(false);
          try {
            await cycleApi.updatePeriod(token, selected.period_id, {
              end_date: String(fields.get("end") || "") || null,
              flow: String(fields.get("flow")),
            });
            refresh(v => v + 1);
            await onSaved();
          } catch { setSaveError(true); }
          finally { setSaving(false); }
        }}>
          <label>{hi ? "आखिरी दिन" : "End date"}
            <input className="block rounded-xl border p-2" type="date" name="end" min={selected.period_start}
              max={localDate()} defaultValue={selected.period_end ?? ""} disabled={saving} />
          </label>
          <label>{hi ? "प्रवाह" : "Flow"}
            <select name="flow" className="block rounded-xl border p-2" defaultValue={selected.flow || "UNKNOWN"} disabled={saving}>
              {["UNKNOWN", "SPOTTING", "LIGHT", "MEDIUM", "HEAVY"].map((flow,i) =>
                <option key={flow} value={flow}>{hi ? ["पता नहीं", "धब्बे", "हल्का", "मध्यम", "भारी"][i] : flow.toLowerCase()}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded-xl bg-berry px-4 py-3 text-white" disabled={saving}>{hi ? "सहेजें" : "Save changes"}</button>
          {saveError && <p role="alert">{hi ? "बदलाव सहेजे नहीं गए।" : "Could not save changes."}</p>}
        </form>
      </details>}
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5"><span className={`h-3 w-3 rounded-full ${color}`} />{label}</span>;
}
