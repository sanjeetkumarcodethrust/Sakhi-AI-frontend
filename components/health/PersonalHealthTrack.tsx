import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowUpRight, Baby, CalendarHeart, HeartPulse, MoonStar, Utensils, Droplets } from "lucide-react";

export type SavedTrackSetup = { goal: string; answers: Record<string, string> };

const TRACKS: Record<string, { route: string; label: string; detail: string; action: string; Icon: typeof HeartPulse }> = {
  "Period & cycle": { route: "/health/cycle", label: "Your cycle", detail: "Keep period dates and cycle notes together, then review the month on your calendar.", action: "Open cycle calendar", Icon: CalendarHeart },
  "Trying to conceive": { route: "/health/cycle", label: "Your cycle & conception notes", detail: "Keep cycle dates and the details you choose to record in one private place.", action: "Open cycle calendar", Icon: HeartPulse },
  "Track pregnancy": { route: "/health/journal", label: "Your pregnancy timeline", detail: "Keep your due date, week-by-week notes and pregnancy logs together.", action: "Open pregnancy tracker", Icon: Baby },
  "Weight & nutrition": { route: "/health/nutrition", label: "Your nutrition track", detail: "Use your preferences to make meal logging and nutrition learning easier to reach.", action: "Open nutrition", Icon: Utensils },
  "Understand discharge": { route: "/health/journal", label: "Your discharge track", detail: "Record changes by date and review them alongside your cycle history.", action: "Open symptom tracker", Icon: Droplets },
  "Wellbeing & discharge": { route: "/health/journal", label: "Your wellbeing track", detail: "Keep symptoms, sleep and body changes in dated logs you can review later.", action: "Open my trackers", Icon: MoonStar },
  "Contraception": { route: "/health/journal", label: "Your contraception track", detail: "Keep the details you chose to track in one private place.", action: "Open my trackers", Icon: HeartPulse },
  "Sexual wellbeing": { route: "/health/journal", label: "Your wellbeing track", detail: "Use private logs and learning links at your own pace.", action: "Open my trackers", Icon: HeartPulse },
};

export function PersonalHealthTrack({ setup, logCount }: { setup: SavedTrackSetup; logCount: number }) {
  const locale = useLocale();
  const track = TRACKS[setup.goal] ?? TRACKS["Wellbeing & discharge"];
  const { Icon } = track;
  const focus = (setup.answers.focus ?? "").split(" · ").filter(Boolean);
  const answersSaved = Object.keys(setup.answers).filter(key => key !== "Discovery").length;

  return (
    <section className="signature-personal-track" aria-labelledby="personal-track-title">
      <div className="signature-personal-track-main">
        <div className="signature-personal-track-heading">
          <span className="signature-personal-track-icon"><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <div>
            <p className="signature-personal-track-eyebrow">Your chosen track</p>
            <h2 id="personal-track-title">{track.label}</h2>
          </div>
        </div>
        <p className="signature-personal-track-detail">{track.detail}</p>
        {focus.length > 0 && <div className="signature-personal-track-focus" aria-label="Your selected focus">
          {focus.slice(0, 3).map(item => <span key={item}>{item}</span>)}
        </div>}
        <Link href={locale === "en" ? track.route : `/${locale}${track.route}`} className="signature-personal-track-action">{track.action}<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <aside className="signature-personal-track-side" aria-label="Track progress">
        <span className="signature-personal-track-side-label">Built from your setup</span>
        <strong>{answersSaved}</strong>
        <span>preferences saved</span>
        <div className="signature-personal-track-rule" />
        <strong>{logCount}</strong>
        <span>dated entries</span>
        <p>{logCount === 0 ? "Your personal history starts with the first log." : "Your dated logs are ready to review in your tracker."}</p>
      </aside>
    </section>
  );
}
