"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { request } from "@/lib/api";
import { localDate } from "@/lib/local-date";
import { WearableReading } from "@/components/health/WearableReading";
import { hubPlan, type HubPreferences } from "@/components/health/PersonalHealthTrack";
import { HealthHeader } from "@/components/health/HealthHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

const categories = {
  sleep: ["Sleep (hours)"],
  discharge: ["Discharge", "Dry", "Sticky", "Creamy", "Watery", "Stretchy", "Other"],
  contraception: ["Contraception", "None", "Pill", "Patch", "Ring", "Injection", "Implant", "Hormonal IUD", "Copper IUD", "Barrier", "Other"],
  intimacy: ["Sexual activity", "Protected sex", "Unprotected sex", "Masturbation", "No sexual activity", "Other"],
  pregnancy: ["Pregnancy", "Symptoms", "Movement", "Appointment", "Medication", "Other"],
  steps: ["Steps"],
  pulse: ["Heart rate (bpm)"],
  weight: ["Weight (kg)"],
  wellbeing: ["How do you feel? (1–5)"],
};

type Kind = keyof typeof categories;
type Entry = { kind: Kind; day: string; value: string; note: string };
type Journal = {
  hub?: HubPreferences;
  entries: Entry[];
  adult: boolean;
  due: string | null;
  timeline: { week: number; days: number; due: string } | null;
  sharedWeek: number | null;
  sharing: boolean;
  setup: {goal: string; answers: Record<string, string>} | null;
  energy: Record<string, string>;
};

function score(data: Journal, day: string) {
  const feeling = data.entries.find(e => e.kind === "wellbeing" && e.day === day);
  const energy = ["VERY_LOW", "LOW", "MEDIUM", "HIGH", "VERY_HIGH"].indexOf(data.energy[day]);
  return feeling && energy >= 0 ? (Number(feeling.value) + energy + 1) * 10 : null;
}

const trackCategories: Record<string, Kind[]> = {
  "Period & cycle": ["wellbeing", "discharge", "sleep", "weight"],
  "Trying to conceive": ["wellbeing", "discharge", "sleep", "weight"],
  "Track pregnancy": ["pregnancy", "wellbeing", "sleep", "weight", "pulse"],
  "Weight & nutrition": ["weight", "steps", "sleep", "wellbeing"],
  "Understand discharge": ["discharge", "wellbeing", "sleep"],
  "Wellbeing & discharge": ["wellbeing", "sleep", "discharge", "steps"],
  "Contraception": ["contraception", "wellbeing", "discharge", "sleep"],
  "Sexual wellbeing": ["wellbeing", "intimacy", "sleep", "discharge"],
};

const trackCopy: Record<string, { title: string; prompt: string }> = {
  "Period & cycle": { title: "Cycle notes", prompt: "Add a dated note about symptoms, sleep, or how you feel. Use Cycle & calendar for period dates and cycle trends." },
  "Trying to conceive": { title: "Conception notes", prompt: "Keep the details you choose to remember here. Cycle dates are estimates and cannot confirm ovulation or pregnancy." },
  "Track pregnancy": { title: "Pregnancy notes", prompt: "Save a dated symptom or appointment note, and keep your timeline in view." },
  "Weight & nutrition": { title: "Nutrition & routine", prompt: "Log the everyday details you want to compare over time. Your entries are personal records, not goals." },
  "Understand discharge": { title: "Discharge notes", prompt: "Record a change by date and add optional context. A log does not determine a cause." },
  "Wellbeing & discharge": { title: "Your daily notes", prompt: "Choose a quick log that matches what you want to understand. Every entry stays attached to its date." },
  "Contraception": { title: "Contraception notes", prompt: "Keep a private record of the method or details you chose to track." },
  "Sexual wellbeing": { title: "Private wellbeing notes", prompt: "Log only what feels useful to you. Intimacy entries appear only for adults." },
};

const trackerDescriptions: Record<Kind, string> = {
  sleep: "Hours or a short note about rest", discharge: "A dated description of changes", contraception: "Method or a detail you want to remember",
  intimacy: "Private activity notes", pregnancy: "Symptoms, movement or appointments", steps: "Daily movement count",
  pulse: "A heart-rate reading", weight: "A measurement you choose to record", wellbeing: "A personal 1–5 reflection",
};

export default function JournalPage() {
  const token = useAuthStore(s => s.token);
  const [data, setData] = useState<Journal>();
  const [owner, setOwner] = useState<string>();
  const [day, setDay] = useState(localDate());
  const [kind, setKind] = useState<Kind>("sleep");
  const [entry, setEntry] = useState({ value: "", note: "" });
  const [due, setDue] = useState("");
  const [code, setCode] = useState("");
  const [invite, setInvite] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [canLink, setCanLink] = useState(false);
  const [source, setSource] = useState<{getFile(): Promise<File>}>();
  const [imports, setImports] = useState<Entry[]>([]);
  const [showAllHistory, setShowAllHistory] = useState(false);

  function preferred(result: Journal) {
    const kinds: Kind[] = trackCategories[result.setup?.goal ?? ""] ?? ["wellbeing", "sleep", "discharge"];
    return kinds.filter(k => k !== "intimacy" || result.adult);
  }

  const refresh = useCallback(async (initialize = false) => {
    if (!token) return;
    const result = await request<Journal>("/journal", { token });
    if (useAuthStore.getState().token !== token) return;
    if (initialize) {
      const fragment = window.location.hash;
      const requested = fragment.slice(5) as Kind;
      const allowed = fragment.startsWith("#log-") && Object.hasOwn(categories, requested)
        && (requested !== "intimacy" || result.adult);
      const initial = allowed ? requested : preferred(result)[0];
      const date = fragment.slice(5);
      const today = /^#day-\d{4}-\d{2}-\d{2}$/.test(fragment) && date <= localDate()
        && localDate(new Date(date + "T12:00:00")) === date ? date : localDate();
      const saved = result.entries.find(e => e.kind === initial && e.day === today);
      setDay(today);
      setKind(initial);
      setEntry({ value: saved?.value ?? "", note: saved?.note ?? "" });
      setShowAllHistory(date === today || !preferred(result).includes(initial));
      if (allowed || date === today) {
        requestAnimationFrame(() => document.getElementById("journal-editor")?.focus());
      }
    }
    setOwner(token);
    setData(result);
    setDue(result.due ?? "");
  }, [token]);

  useEffect(() => {
    setData(undefined);
    setEntry({value: "", note: ""});
    setCode("");
    setMessage("");
    setInvite("");
    setImports([]);
    setSource(undefined);
    setCanLink("showOpenFilePicker" in window);
    refresh(true).catch(error => setMessage(error.message));
  }, [refresh]);

  function choose(nextKind: Kind, nextDay: string) {
    setDay(nextDay);
    setKind(nextKind);
    const existing = data?.entries.find(e => e.kind === nextKind && e.day === nextDay);
    setEntry({ value: existing?.value ?? "", note: existing?.note ?? "" });
  }

  async function save(path: string, method: "PUT" | "POST" | "DELETE", body?: object) {
    if (!token || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await request<{code?: string}>("/journal/" + path, { token, method, body });
      if (useAuthStore.getState().token !== token) return;
      if (path === "invite") setInvite(result.code ?? "");
      if (path === "pair") {
        setInvite("");
        setCode("");
      }
      if (path === "due/profile") setInvite("");
      await refresh();
      setMessage("Saved");
      if (path === "entries") setImports([]);
      if (path === kind + "/" + day) setEntry({value: "", note: ""});
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function readExport(file: File) {
    setImports([]);
    setMessage("");
    try {
      if (file.size > 100000) throw new Error();
      const [header, ...rows] = (await file.text()).trim().split(/\r?\n/);
      if (header !== "date,steps,sleep_hours" || !rows.length || rows.length > 183) throw new Error();
      const records: Entry[] = [];
      for (const row of rows) {
        const [date, steps, sleep, extra] = row.split(",");
        if (extra !== undefined || !/^\d{4}-\d\d-\d\d$/.test(date) || date > localDate() || (!steps && !sleep)) throw new Error();
        if (steps) records.push({day: date, kind: "steps", value: steps, note: "Wearable import"});
        if (sleep) records.push({day: date, kind: "sleep", value: sleep, note: "Wearable import"});
      }
      if (useAuthStore.getState().token === token) setImports(records);
    } catch {
      setMessage("Use a CSV with date,steps,sleep_hours and up to 183 daily rows.");
    }
  }

  if (!data || owner !== token) return <p role="status">{message || "Loading journal…"}</p>;
  const rating = score(data, day);
  const preferredKinds = preferred(data);
  const kindOptions = [...preferredKinds, ...(Object.keys(categories) as Kind[]).filter(k => !preferredKinds.includes(k))]
    .filter(k => k !== "intimacy" || data.adult);
  const copy = trackCopy[data.setup?.goal ?? ""] ?? trackCopy["Wellbeing & discharge"];
  const [label, ...options] = categories[kind];
  const current = data.entries.find(e => e.kind === kind && e.day === day);
  const monthStart = day.slice(0, 7);
  const { shortcuts } = hubPlan(data, !data.adult, day || localDate());
  const quickKinds = [...new Set([...(data.hub?.pinned ?? []), preferredKinds[0], ...shortcuts, ...preferredKinds])]
    .filter((key): key is Kind => Object.hasOwn(categories, key) && (key !== "intimacy" || data.adult)
      && (key === "intimacy" || !data.hub?.hidden.includes(key)))
    .slice(0,4);
  const trackerSummary = quickKinds.map(trackerKind => {
    const entries = data.entries.filter(item => item.kind === trackerKind && item.day <= day);
    const recent = entries[0];
    return { kind: trackerKind, count: entries.filter(item => item.day.startsWith(monthStart)).length, recent };
  });
  const visibleHistory = data.entries.filter(item => kindOptions.includes(item.kind) && (showAllHistory || preferredKinds.includes(item.kind) || quickKinds.includes(item.kind) || item.kind === kind));
  return (
    <div className="signature-journal">
      <HealthHeader />
      <div className="signature-intro-panel mb-5">
        <p className="signature-personal-track-eyebrow">{data.setup?.goal ?? "Your health, your pace"}</p>
        <h2 className="text-3xl">{copy.title}</h2>
        <p className="mt-2">{copy.prompt}</p>
        <p className="mt-3">{day} · {rating === null ? "Add a rating and check in with your energy" : rating + " / 100"}</p>
        <p className="text-sm mt-2">Your rating and daily energy each count for half. This is a personal reflection.</p>
      </div>
      {quickKinds.length > 0 && <div className="signature-quick-log" aria-label="Quick log categories">
        <span>Quick log</span>
        {quickKinds.map(option => <button type="button" key={option} aria-pressed={kind === option} onClick={() => choose(option, day)}>{categories[option][0]}</button>)}
      </div>}
      <section className="signature-tracker-shelf" aria-label="Your recurring trackers">
        {trackerSummary.map(item => <button type="button" key={item.kind} className="signature-tracker-tile" onClick={() => choose(item.kind, day)} aria-pressed={kind === item.kind}>
          <span className="signature-tracker-tile-top"><span>{categories[item.kind][0]}</span><span>{item.count} this month</span></span>
          <strong>{item.recent ? item.recent.value : "Start when ready"}</strong>
          <small>{item.recent ? `Last logged ${item.recent.day}` : trackerDescriptions[item.kind]}</small>
        </button>)}
      </section>
      <p role="status" className="text-berry mb-3">{message}</p>
      <fieldset disabled={busy} className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 id="journal-editor" tabIndex={-1} className="scroll-mt-24">Log for this day</h2>
          <label>Category<select value={kind} onChange={e => choose(e.target.value as Kind, day)}>
            {kindOptions.map(k =>
              <option key={k} value={k}>{categories[k][0]}</option>)}
          </select></label>
          <label>Date<input type="date" value={day} max={localDate()} onChange={e => choose(kind, e.target.value)} /></label>
          <label>{label}
            {kind === "intimacy" ? <fieldset className="mt-2 grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Choose any activity to include in this private daily log</legend>
              {options.map(option => {
                const selectedValues = entry.value.split(" · ").filter(Boolean);
                const selected = selectedValues.includes(option);
                return <button type="button" key={option} aria-pressed={selected} className="signature-intimacy-choice" onClick={() => {
                  const next = selected ? selectedValues.filter(value => value !== option) : [...selectedValues.filter(value => value !== "No sexual activity" && option !== "No sexual activity"), option];
                  setEntry({...entry, value: next.join(" · ")});
                }}>{option}</button>;
              })}
            </fieldset> : options.length ? <select value={entry.value} onChange={e => setEntry({...entry, value: e.target.value})}>
              <option value="">Choose</option>
              {entry.value && !options.includes(entry.value) && <option>{entry.value}</option>}
              {options.map(o => <option key={o}>{o}</option>)}
            </select> : <input type="number" step="any" min={kind === "wellbeing" ? 1 : kind === "pulse" ? 1 : kind === "steps" ? 0 : undefined} max={kind === "wellbeing" ? 5 : kind === "pulse" ? 300 : kind === "steps" ? 200000 : undefined} value={entry.value} onChange={e => setEntry({...entry, value: e.target.value})} />}
          </label>
          <label>Notes (optional)<textarea maxLength={500} value={entry.note} onChange={e => setEntry({...entry, note: e.target.value})} /></label>
          <Button disabled={!day || !entry.value} onClick={() => save("entries", "PUT", {entries: [{kind, day, ...entry}]})}>
            {current ? "Update entry" : "Save entry"}
          </Button>
        </Card>
        <Card>
          <h2>Pregnancy timeline</h2>
          <label>Estimated due date<input type="date" value={due} onChange={e => setDue(e.target.value)} /></label>
          <Button disabled={!due} onClick={() => save("timeline", "PUT", { due })}>Save due date</Button>
          {data.timeline && <div className="signature-goal-question mt-4">
            <strong>Week {data.timeline.week} · Day {data.timeline.days}</strong>
            <progress className="w-full accent-berry" max={280} value={data.timeline.week * 7 + data.timeline.days} />
            <span>Estimated from {data.timeline.due}</span>
          </div>}
          {data.due && <button className="mt-3 text-berry underline" onClick={() => save("due/profile", "DELETE")}>End timeline and stop sharing</button>}
          {data.adult && <div className="mt-5 border-t pt-4">
            <h2>Partner access</h2>
            <p className="text-sm">Only the current pregnancy week is shared. Codes expire after 30 minutes and work once.</p>
            {data.sharedWeek !== null && <p>Partner’s timeline · Week {data.sharedWeek}</p>}
            {data.sharing && <p>Sharing your week</p>}
            {data.timeline && !data.sharing && <Button onClick={() => save("invite", "POST")}>Create pairing code</Button>}
            {invite && <p className="break-all select-all">{invite}</p>}
            <label>Partner code<input value={code} onChange={e => setCode(e.target.value.trim())} /></label>
            <Button disabled={!code} onClick={() => save("pair", "POST", {code})}>Pair</Button>
            <Button variant="ghost" onClick={() => save("pair", "DELETE")}>Disconnect</Button>
          </div>}
        </Card>
        <Card>
          <h2>Wearable readings</h2>
          <WearableReading onRead={bpm => {
            setKind("pulse");
            setDay(localDate());
            setEntry({value: String(bpm), note: "Bluetooth reading"});
          }} />
          <p className="text-sm">Upload a daily CSV export. Existing sleep and step entries on matching dates will be replaced.</p>
          <code className="break-all">date,steps,sleep_hours</code>
          {canLink && (
            <div className="my-3">
              <Button variant="secondary" onClick={async () => {
                try {
                  const picker = window as Window & {showOpenFilePicker?(): Promise<{getFile(): Promise<File>}[]>};
                  if (!picker.showOpenFilePicker) return;
                  const handle = source ?? (await picker.showOpenFilePicker())[0];
                  setSource(handle);
                  await readExport(await handle.getFile());
                } catch (error) {
                  if (!(error instanceof DOMException && error.name === "AbortError")) setMessage("Choose the export file again.");
                }
              }}>{source ? "Refresh linked export" : "Link a wearable export"}</Button>
              {source && <Button variant="ghost" onClick={() => {setSource(undefined); setImports([]);}}>Unlink</Button>}
            </div>
          )}
          <input type="file" accept=".csv" aria-label="Wearable CSV" onChange={e => {
            const file = e.target.files?.[0];
            if (file) void readExport(file);
          }} />
          {imports.length > 0 && <Button onClick={() => save("entries", "PUT", {entries: imports})}>Import {imports.length} entries</Button>}
          {data.setup && <details className="mt-5">
            <summary>My setup · {data.setup.goal}</summary>
            {Object.entries(data.setup.answers).map(([key, value]) => <p key={key} className="my-2 text-sm">{key} · {value}</p>)}
            <Button variant="secondary" onClick={() => save("setup/profile", "DELETE")}>Clear setup answers</Button>
          </details>}
        </Card>
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2>History</h2><p className="text-xs text-ink/60">Your dated entries, ready to review or edit.</p></div>
            <Button variant="secondary" onClick={() => setShowAllHistory(value => !value)}>{showAllHistory ? "Show my track" : "Show all logs"}</Button>
          </div>
          {!visibleHistory.length && <p className="py-4 text-sm text-ink/60">Entries for your selected track will appear here as you save them.</p>}
          {visibleHistory.map(item => <div key={item.kind + item.day} className="border-t py-3 break-words">
            <p className="text-sm">{item.day} · {categories[item.kind][0]}</p>
            <strong>{item.value}</strong> <span>{item.note}</span>
            <div className="flex gap-3 text-berry text-sm">
              <button onClick={() => choose(item.kind, item.day)}>Edit</button>
              <button onClick={() => save(item.kind + "/" + item.day, "DELETE")}>Delete</button>
            </div>
          </div>)}
        </Card>
      </fieldset>
    </div>
  );
}
