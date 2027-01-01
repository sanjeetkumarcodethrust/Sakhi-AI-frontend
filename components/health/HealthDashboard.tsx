"use client";
import { localDate } from "@/lib/local-date";

import { useLocale } from "next-intl";
import { ArrowUpRight, CalendarDays, ClipboardCheck, Settings2, Utensils } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { type WellnessDashboardResponse, nutritionApi, type NutritionFacts, request } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import styles from "./Today.module.css";
import { TodayCheckInCard } from "./dashboard/TodayCheckInCard";
import { CycleSnapshotCard } from "./dashboard/CycleSnapshotCard";
import { WellnessTrendsCard } from "./longitudinal/WellnessTrendsCard";
import { SymptomPatternsCard } from "./longitudinal/SymptomPatternsCard";
import { MyWellnessPlanCard } from "./wellness_plans/MyWellnessPlanCard";
import { SymptomsSnapshotCard } from "./dashboard/SymptomsSnapshotCard";

import { TrackingStatus } from "./dashboard/TrackingStatus";
import { NutritionSnapshotCard } from "./dashboard/NutritionSnapshotCard";
import { ActivityTodayCard } from "./activity/ActivityTodayCard";
import { EnergyOverviewCard } from "./energy/EnergyOverviewCard";
import Link from "next/link";
import { energyApi, type EnergySummaryResponse } from "@/lib/api";
import { AnonymousBanner } from "@/components/privacy/AnonymousBanner";
import { PersonalHealthTrack, type HubJournal } from "./PersonalHealthTrack";
import { DailyStories } from "./DailyStories";
import { HealthLearningSpotlight } from "./HealthLearningSpotlight";

const healthLinks = [
  { href: "/health/check-in", label: "Check-in", hindi: "चेक-इन", Icon: ClipboardCheck },
  { href: "/health/cycle", label: "Cycle", hindi: "मासिक चक्र", Icon: CalendarDays },
  { href: "/health/nutrition", label: "Nutrition", hindi: "पोषण", Icon: Utensils },
  { href: "/profile", label: "Profile", hindi: "प्रोफ़ाइल", Icon: Settings2 },
];

interface Props {
  data: WellnessDashboardResponse;
  children?: React.ReactNode;
}

export function HealthDashboard({ data, children }: Props) {
  const locale = useLocale();
  const isHindi = locale === "hi";
  const { token } = useAuthStore();

  // Nutrition snapshot state
  const [nutritionTotal, setNutritionTotal] = useState<NutritionFacts | null>(null);
  const [nutritionCount, setNutritionCount] = useState(0);
  const [nutritionLoading, setNutritionLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    const today = localDate();
    nutritionApi
      .getTodaySummary(token, today)
      .then((s) => {
        setNutritionTotal(s.total);
        setNutritionCount(s.foods_logged_count);
      })
      .catch(() => {})
      .finally(() => setNutritionLoading(false));
  }, [token]);

  const [energySummary, setEnergySummary] = useState<EnergySummaryResponse | null>(null);
  const [journal, setJournal] = useState<HubJournal | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setJournal(null);
    setFailed(false);
    if (!token) return;
    request<HubJournal>("/journal", { token })
      .then(result => {
        if (active && useAuthStore.getState().token === token) setJournal(result);
      })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [token, retry]);

  const fetchEnergy = useCallback(() => {
    if (!token) return;
    const today = localDate();
    energyApi.getTodaySummary(token, today)
      .then(setEnergySummary)
      .catch(console.error);
  }, [token]);

  useEffect(() => {
    fetchEnergy();
  }, [fetchEnergy]);

  const goal = journal?.setup?.goal;
  const showCycle = data.tracking_status.cycle_status !== "Not Tracked" && goal !== "Track pregnancy";
  const nutritionFirst = goal === "Weight & nutrition";
  const nutrition = <NutritionSnapshotCard total={nutritionTotal} foodsCount={nutritionCount} loading={nutritionLoading} />;
  const cycleFirst = goal === "Period & cycle" || goal === "Trying to conceive";
  const today = <TodayCheckInCard today={data.today} />;
  const cycle = showCycle && <CycleSnapshotCard cycle={data.cycle} isCycleTrackingEnabled />;
  return (
    <div className="signature-health-dashboard flex flex-col gap-5 pb-6">
      <AnonymousBanner />
      {journal || failed ? <PersonalHealthTrack journal={journal} data={data}
        foodCount={nutritionTotal ? nutritionCount : null} failed={failed} retry={() => setRetry(n => n+1)} />
        : <div className="animate-pulse rounded-3xl bg-peach/40 h-64" role="status" aria-label="Loading your day" />}
      {journal && <DailyStories journal={journal} data={data} foods={nutritionTotal ? nutritionCount : null}
        onSave={hub => setJournal(current => current ? { ...current, hub } : null)} />}
      {nutritionFirst && nutrition}
      {cycleFirst && cycle}
      {today}
      <HealthLearningSpotlight goal={goal} cycleDay={data.cycle.cycle_day} pregnancyWeek={journal?.timeline?.week}
        recentLogKinds={journal?.entries.filter(e => e.day === data.date).map(e => e.kind).sort().join(",")} />
      {children}
      <details className={styles.section} open={nutritionFirst}>
        <summary>{isHindi ? "खानपान और गतिविधि" : "Food & movement"}</summary>
        {!nutritionFirst && nutrition}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ActivityTodayCard token={token || ""} summary={energySummary?.activity_summary || null} onActivityLogged={fetchEnergy} />
          <EnergyOverviewCard summary={energySummary} />
        </div>
      </details>
      <details className={styles.section} open={cycleFirst || goal === "Understand discharge"}>
        <summary>{isHindi ? "लक्षण और रुझान" : "Symptoms & patterns"}</summary>
        {!cycleFirst && cycle}
        <SymptomsSnapshotCard today={data.today} />
        <WellnessTrendsCard />
        <SymptomPatternsCard />
      </details>
      <details className={styles.section}>
        <summary>{isHindi ? "मेरी योजना और ट्रैकिंग" : "My plan & tracking"}</summary>
        <MyWellnessPlanCard />
        <TrackingStatus status={data.tracking_status} />
      </details>
      <nav aria-label={isHindi ? "स्वास्थ्य टूल" : "Health tools"} className="signature-health-links">
        {healthLinks.map(({ href, label, hindi, Icon }) => (
          <Link key={href} href={locale === "en" ? href : `/${locale}${href}`}>
            <Icon aria-hidden="true" size={21} />
            <span>{isHindi ? hindi : label}</span>
            <ArrowUpRight className="ml-auto" aria-hidden="true" size={15} />
          </Link>
        ))}
      </nav>

    </div>
  );
}
