"use client";

import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { useLocale } from "next-intl";
import Link from "next/link";
import { request, type WellnessDashboardResponse } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { actions, defaultPreferences, type Action, type HubJournal, type HubPreferences } from "./PersonalHealthTrack";
import { dailyStories } from "./storyModel";
import css from "./Stories.module.css";

export function DailyStories({journal,data,foods,onSave}: {
  journal: HubJournal; data: WellnessDashboardResponse; foods:number|null; onSave:(prefs:HubPreferences)=>void;
}) {
  const locale = useLocale();
  const hi = locale === "hi";
  const t = (en:string,hindi:string)=>hi?hindi:en;
  const token = useAuthStore(s=>s.token);
  const viewer = useRef<HTMLDialogElement>(null);
  const settings = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const [index,setIndex] = useState(0);
  const [draft,setDraft] = useState(journal.hub ?? defaultPreferences);
  const [saving,busy] = useState(false);
  const [error,setError] = useState(false);
  const stories = dailyStories(journal,data,foods,hi);
  const story = stories[index] ?? stories[0];
  const label = (a:Action)=>actions[a][hi?1:0];
  const move = (delta:number)=>setIndex(i=>Math.max(0,Math.min(stories.length-1,i+delta)));
  async function save() {
    if (!token || saving) return;
    busy(true);
    setError(false);
    try {
      const result = await request<HubPreferences>("/journal/hub",{method:"PUT",token,body:draft});
      if (useAuthStore.getState().token !== token) return;
      onSave(result);
      setIndex(0);
      settings.current?.close();
    } catch { setError(true); }
    finally { busy(false); }
  }
  return <section className={css.shelf} aria-labelledby="stories-title">
    <header><h3 id="stories-title">{t("Daily stories","आज की कहानियाँ")}</h3>
      <button onClick={()=>{setDraft(journal.hub ?? defaultPreferences);setError(false);settings.current?.showModal()}}>
        <SlidersHorizontal size={15}/>{t("Customize","पसंद बदलें")}
      </button>
    </header>
    {stories.length ? <div className={css.strip}>
      {stories.map((item,i)=>{
        const Icon = actions[item.action][3];
        return <button key={item.id} data-story={item.id} onClick={()=>{setIndex(i);viewer.current?.showModal()}}>
          <span><Icon size={25} strokeWidth={1.6}/></span>{item.title}
        </button>;
      })}
    </div> : <p>{t("Stories are hidden. Customize your view to bring them back.","कहानियाँ छिपी हैं। इन्हें दिखाने के लिए पसंद बदलें।")}</p>}
    <dialog className={css.reader} ref={viewer} aria-labelledby="story-heading"
      onKeyDown={e=>{if(e.key==="ArrowRight")move(1);if(e.key==="ArrowLeft")move(-1)}}
      onTouchStart={e=>{start.current=e.touches[0].clientX}}
      onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-(start.current ?? 0);if(start.current!==null && Math.abs(dx)>60)move(dx<0?1:-1);start.current=null}}>
      {story && <>
        <div className={css.progress}>{stories.map((item,i)=><i key={item.id} data-read={i<=index}/>)}</div>
        <header><span>{index+1} / {stories.length}</span><button aria-label={t("Close","बंद करें")} onClick={()=>viewer.current?.close()}><X/></button></header>
        <article aria-live="polite">
          <small>{story.reason}</small>
          <h2 id="story-heading">{story.title}</h2><p>{story.text}</p>
          <Link onClick={()=>viewer.current?.close()} href={(locale==="en"?"":"/"+locale)+actions[story.action][2]}>{label(story.action)} <ArrowRight size={17}/></Link>
        </article>
        <footer><button disabled={!index} onClick={()=>move(-1)}><ChevronLeft/>{t("Back","पीछे")}</button>
          <button onClick={()=>index===stories.length-1?viewer.current?.close():move(1)}>{index===stories.length-1?t("Done","पूरा हुआ"):t("Next","आगे")}<ChevronRight/></button></footer>
      </>}
    </dialog>
    <dialog ref={settings} className={css.settings} aria-labelledby="prefs-heading" onCancel={e=>{if(saving)e.preventDefault()}}>
      <header><h3 id="prefs-heading">{t("Your shortcuts","आपके शॉर्टकट")}</h3>
        <button disabled={saving} aria-label={t("Close","बंद करें")} onClick={()=>settings.current?.close()}><X/></button></header>
      <fieldset disabled={saving}>
        <label><input type="checkbox" checked={draft.stories} onChange={e=>setDraft({...draft,stories:e.target.checked})}/>{t("Show personal stories","मेरी कहानियाँ दिखाएँ")}</label>
        <p>{t("Pin up to three shortcuts. Hide removes a suggestion and its stories. Your main goal and saved logs stay available.","तीन शॉर्टकट तक पिन करें। छिपाने से सुझाव और उससे जुड़ी कहानियाँ हटेंगी। मुख्य लक्ष्य और डायरी उपलब्ध रहेंगे।")}</p>
        {(Object.keys(actions) as Action[]).filter(a=>a!=="intimacy").map(a=><label key={a}>{label(a)}
          <select aria-label={label(a)} value={draft.pinned.includes(a)?"pin":draft.hidden.includes(a)?"hide":"auto"}
            onChange={e=>{
              const pinned=draft.pinned.filter(x=>x!==a), hidden=draft.hidden.filter(x=>x!==a);
              if(e.target.value==="pin")pinned.push(a);
              if(e.target.value==="hide")hidden.push(a);
              setDraft({...draft,pinned,hidden});
            }}>
            <option value="auto">{t("Auto","अपने आप")}</option>
            <option value="pin" disabled={draft.pinned.length>=3&&!draft.pinned.includes(a)}>{t("Pin","पिन करें")}</option>
            <option value="hide">{t("Hide","छिपाएँ")}</option>
          </select></label>)}
      </fieldset>
      {error && <p role="alert">{t("Couldn’t save. Please retry.","सहेजा नहीं गया। फिर कोशिश करें।")}</p>}
      <footer><button disabled={saving} onClick={()=>setDraft(defaultPreferences)}>{t("Reset","रीसेट")}</button>
        <button disabled={saving} onClick={save}>{t("Save changes","बदलाव सहेजें")}</button></footer>
    </dialog>
  </section>
}
