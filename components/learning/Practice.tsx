"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { ArrowUpRight, Bookmark, Check, X, CalendarDays, Droplet, Flower2, HeartPulse, Waves, NotebookPen, Backpack, CalendarHeart } from "lucide-react";
import { request } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { lessons } from "./lessons";
import css from "./Practice.module.css";

const icons = [CalendarDays,Droplet,Flower2,HeartPulse,Waves,NotebookPen,Backpack,CalendarHeart];
type Flags = { saved:boolean; completed:boolean };
type State = Record<string,Flags>;
const path = "/learning/practice/state";
type Props = { language?:string; search?:string; savedFirst?:boolean };

export function Practice(props:Props) {
  const locale = useLocale();
  const user = useAuthStore(s=>s.user?.id);
  return <Series key={JSON.stringify([user,props.language,locale])} {...props} language={props.language || locale}/>;
}

function Series({language,search,savedFirst}:Props) {
  const token = useAuthStore(s=>s.token);
  const [hi,setHi] = useState(language==="hi");
  const [state,setState] = useState<State>({});
  const [savedOnly,filter] = useState(!!savedFirst);
  const [index,choose] = useState(0);
  const [answer,pick] = useState<number>();
  const [busy,setBusy] = useState(false);
  const [failed,fail] = useState(false);
  const [loading,load] = useState(!!token);
  const [retry,reload] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(!token){load(false);return;}
    let live=true;
    load(true);
    request<State>(path,{token}).then(value=>{if(live){setState(value);fail(false);}})
      .catch(()=>{if(live)fail(true);}).finally(()=>{if(live)load(false);});
    return ()=>{live=false;};
  },[token,retry]);
  const lang=hi?"hi":"en";
  const t=(a:string,b:string)=>hi?b:a;
  const lesson=lessons[index];
  const [title,scenario,a,b,why,tip]=lesson[lang];
  const saved=!!state[lesson.id]?.saved;
  const count=lessons.filter(l=>state[l.id]?.completed).length;
  const matches=lessons.filter(l=>!search || [...l.en,...l.hi,l.source].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const visible=matches.filter(l=>!savedOnly||state[l.id]?.saved);
  if(!matches.length)return null;
  function open(i:number){
    choose(i); pick(undefined);
    if(!dialog.current?.open)dialog.current?.showModal();
    requestAnimationFrame(()=>{dialog.current?.scrollTo(0,0);heading.current?.focus();});
  }
  async function change(action:"complete"|"save"|"unsave"){
    if(busy||loading)return;
    const id=lesson.id;
    setBusy(true);
    try{
      const flags=token ? await request<Flags>(path,{token,method:"PUT",body:{lesson:id,action}}) :
        {completed:action==="complete" || !!state[id]?.completed,saved:action==="complete"?saved:action==="save"};
      setState(old=>({...old,[id]:flags}));
      if(action==="complete" && dialog.current?.open){
        const next=lessons.map((_,i)=>(i+index+1)%lessons.length).find(i=>i!==index&&!state[lessons[i].id]?.completed&&visible.includes(lessons[i]));
        const following = lessons.findIndex((item,i)=>i>index && visible.includes(item));
        if(next!==undefined)open(next);
        else if(state[id]?.completed && following!==-1)open(following);
        else dialog.current.close();
      }
    }catch{fail(true);}
    finally{setBusy(false);}
  }
  const toggle=<button className={css.toggle} onClick={()=>setHi(!hi)} lang={hi?"en":"hi"}>{hi?"English":"हिन्दी"}</button>;
  const status=failed?<p role="alert">{t("Progress could not sync. Reload and retry the change.","प्रगति सहेजी नहीं जा सकी। दोबारा लोड करके फिर कोशिश करें।")} <button disabled={loading} onClick={()=>reload(n=>n+1)}>{t("Reload","फिर लोड करें")}</button></p>:!token?<p>{t("Guest progress lasts until you leave this page.","बिना लॉगिन के प्रगति सिर्फ़ इस पेज पर रहेगी।")}</p>:null;
  return <section className={css.series} lang={lang} aria-labelledby="practice-title">
    <header><div><small>{t("SAKHI  /  01   •   PRACTICE","सखी  /  ०१   •   अभ्यास")}</small>
      <h2 id="practice-title">{t("Everyday health decisions","सेहत से जुड़े रोज़मर्रा के फैसले")}</h2></div>{toggle}</header>
    <div className={css.meter}><progress max={lessons.length} value={count} aria-label={t("Lessons completed","पूरे हुए पाठ")}/><span>{count}/{lessons.length} {t("complete","पूरे हुए")}</span>
      <button aria-pressed={savedOnly} onClick={()=>filter(!savedOnly)}><Bookmark size={16}/>{savedOnly?t("Show all","सभी देखें"):t("Saved","सहेजे गए")}</button></div>
    {status}
    <div className={css.grid}>
      {visible.map(l=>{
        const i=lessons.indexOf(l),Icon=icons[i];
        return <button key={l.id} data-lesson={l.id} onClick={()=>open(i)}>
          <span><Icon size={24}/>{state[l.id]?.saved && <Bookmark size={15} fill="currentColor"/>}{state[l.id]?.completed?<Check aria-label={t("Complete","पूरा हुआ")} size={18}/>:<ArrowUpRight size={17}/>}</span>
          <strong>{l[lang][0]}</strong><small>{l.source}</small>
        </button>;
      })}
    </div>
    {!visible.length&&!loading&&<p>{t("No saved lessons here yet. Open a lesson and tap Save.","अभी कोई पाठ सहेजा नहीं है। पाठ खोलकर सहेजें दबाएँ।")}</p>}
    <dialog ref={dialog} aria-labelledby="practice-heading" onCancel={e=>{if(busy)e.preventDefault()}}>
      <header><small>{index+1} / {lessons.length}</small>{toggle}
        <button disabled={loading||busy||failed} aria-pressed={saved} onClick={()=>change(saved?"unsave":"save")}><Bookmark size={17} fill={saved?"currentColor":"none"}/>{saved?t("Saved","सहेजा"):t("Save","सहेजें")}</button>
        <button aria-label={t("Close","बंद करें")} disabled={busy} onClick={()=>dialog.current?.close()}><X size={22}/></button></header>
      <h2 id="practice-heading" ref={heading} tabIndex={-1}>{title}</h2>
      <fieldset disabled={busy}><legend>{scenario}</legend>
        {[a,b].map((text,i)=><button key={i} aria-pressed={answer===i} onClick={()=>pick(i)}><b>{i?"B":"A"}</b>{text}</button>)}
      </fieldset>
      <div aria-live="polite">{answer!==undefined&&<article data-correct={answer===lesson.correct}>
        <strong>{answer===lesson.correct?t("That’s right","सही जवाब"):t("Take another look","फिर से सोचें")}</strong>
        <p>{why}</p><p>{tip}</p>
      </article>}</div>
      <a href={lesson.url} target="_blank" rel="noopener noreferrer">{t("Source","स्रोत")} · {lesson.source} {hi&&lesson.id!=="visit"?"(अंग्रेज़ी)":""} ↗</a>
      <p>{t("For learning only. Your choices stay on this page.","यह अभ्यास सीखने के लिए है। आपके जवाब इसी पेज तक सीमित हैं।")}</p>
      {status}
      {answer===lesson.correct&&<button className={css.finish} disabled={loading||busy||failed} onClick={()=>change("complete")}>{t("Complete lesson","पाठ पूरा करें")} <Check size={18}/></button>}
    </dialog>
  </section>;
}
