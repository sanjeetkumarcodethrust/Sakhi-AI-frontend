"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { request } from "@/lib/api";
import { localDate } from "@/lib/local-date";
import { WearableReading } from "@/components/health/WearableReading";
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

  const refresh = useCallback(async () => {
    if (!token) return;
    const result = await request<Journal>("/journal", { token });
    if (useAuthStore.getState().token !== token) return;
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
    refresh().catch(error => setMessage(error.message));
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
  const [label, ...options] = categories[kind];
  const current = data.entries.find(e => e.kind === kind && e.day === day);
  return (
    <div className="signature-journal">
      <HealthHeader />
      <div className="signature-intro-panel mb-5">
        <h2 className="text-3xl">My health journal</h2>
        <p className="mt-2">Wellbeing · {day} · {rating === null ? "Add a rating and check in with your energy" : rating + " / 100"}</p>
        <p className="text-sm mt-2">Your rating and daily energy each count for half. This is a personal reflection.</p>
      </div>
      <p role="status" className="text-berry mb-3">{message}</p>
      <fieldset disabled={busy} className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2>Daily log</h2>
          <label>Category<select value={kind} onChange={e => choose(e.target.value as Kind, day)}>
            {(Object.keys(categories) as Kind[]).filter(k => k !== "intimacy" || data.adult).map(k =>
              <option key={k} value={k}>{categories[k][0]}</option>)}
          </select></label>
          <label>Date<input type="date" value={day} max={localDate()} onChange={e => choose(kind, e.target.value)} /></label>
          <label>{label}
            {options.length ? <select value={entry.value} onChange={e => setEntry({...entry, value: e.target.value})}>
              <option value="">Choose</option>
              {entry.value && !options.includes(entry.value) && <option>{entry.value}</option>}
              {options.map(o => <option key={o}>{o}</option>)}
            </select> : <input type="number" step="any" value={entry.value} onChange={e => setEntry({...entry, value: e.target.value})} />}
          </label>
          <label>Notes (optional)<textarea maxLength={500} value={entry.note} onChange={e => setEntry({...entry, note: e.target.value})} /></label>
          <Button disabled={!day || !entry.value} onClick={() => save("entries", "PUT", {entries: [{kind, day, ...entry}]})}>
            {current ? "Update entry" : "Save entry"}
          </Button>
        </Card>
        <Card>
          <h2>Pregnancy timeline</h2>
          <label>Estimated due date<input type="date" value={due} onChange={e => setDue(e.target.value)} /></label>
          <Button disabled={!due} onClick={() => save("due?due=" + due, "PUT")}>Save due date</Button>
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
          <h2>History</h2>
          {!data.entries.length && <p>Entries will appear here as you save them.</p>}
          {data.entries.map(item => <div key={item.kind + item.day} className="border-t py-3 break-words">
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
