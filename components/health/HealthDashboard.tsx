"use client";
import { localDate } from "@/lib/local-date";

import { useLocale } from "next-intl";
import { ArrowUpRight, CalendarDays, ClipboardCheck, Settings2, Utensils } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { type WellnessDashboardResponse, nutritionApi, type NutritionFacts, request } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { WellnessDashboardHeader } from "./dashboard/WellnessDashboardHeader";
import { TodayCheckInCard } from "./dashboard/TodayCheckInCard";
import { CycleSnapshotCard } from "./dashboard/CycleSnapshotCard";
import { WellnessTrendsCard } from "./longitudinal/WellnessTrendsCard";
import { SymptomPatternsCard } from "./longitudinal/SymptomPatternsCard";
import { MyWellnessPlanCard } from "./wellness_plans/MyWellnessPlanCard";
import { SymptomsSnapshotCard } from "./dashboard/SymptomsSnapshotCard";
import { MoodEnergyCard } from "./dashboard/MoodEnergyCard";
import { TrackingStatus } from "./dashboard/TrackingStatus";
import { NutritionSnapshotCard } from "./dashboard/NutritionSnapshotCard";
import { ActivityTodayCard } from "./activity/ActivityTodayCard";
import { EnergyOverviewCard } from "./energy/EnergyOverviewCard";
import Link from "next/link";
import { energyApi, type EnergySummaryResponse } from "@/lib/api";
import { AnonymousBanner } from "@/components/privacy/AnonymousBanner";
import { PersonalHealthTrack, type SavedTrackSetup } from "./PersonalHealthTrack";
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
  const [personalSetup, setPersonalSetup] = useState<SavedTrackSetup | null>(null);
  const [personalLogCount, setPersonalLogCount] = useState(0);
  const [recentLogKinds, setRecentLogKinds] = useState<string>();
  const [pregnancyWeek, setPregnancyWeek] = useState<number>();

  useEffect(() => {
    if (!token) return;
    setPersonalSetup(null);
    setRecentLogKinds(undefined);
    setPregnancyWeek(undefined);
    setPersonalLogCount(0);
    let current = true;
    request<{ setup: SavedTrackSetup | null; entries: { day: string; kind: string }[]; timeline: { week: number } | null }>("/journal", { token })
      .then(result => {
        if (!current || useAuthStore.getState().token !== token) return;
        setPersonalSetup(result.setup);
        setPersonalLogCount(result.entries.length);
        setRecentLogKinds(result.entries.filter(e => e.day === localDate()).map(e => e.kind).sort().join(","));
        setPregnancyWeek(result.timeline?.week);
      })
      .catch(() => { if (current) setPersonalSetup(null); });
    return () => { current = false; };
  }, [token]);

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

  const isCycleTrackingEnabled = data.tracking_status.cycle_status !== "Not Tracked";

  return (
    <div className="signature-health-dashboard flex flex-col gap-6 py-6">
      <AnonymousBanner />
      <WellnessDashboardHeader profile={data.profile} />
      {personalSetup && <PersonalHealthTrack setup={personalSetup} logCount={personalLogCount} />}
      <HealthLearningSpotlight goal={personalSetup?.goal} cycleDay={data.cycle.cycle_day} pregnancyWeek={pregnancyWeek} recentLogKinds={recentLogKinds} />

      <div className={`signature-health-today ${isCycleTrackingEnabled ? "grid gap-5 lg:grid-cols-2" : ""}`}>
        {isCycleTrackingEnabled && (
          <CycleSnapshotCard cycle={data.cycle} isCycleTrackingEnabled={isCycleTrackingEnabled} />
        )}
        <div className="flex flex-col gap-5">
          <TodayCheckInCard today={data.today} />
          <MoodEnergyCard today={data.today} />
        </div>
      </div>
      {children}
      <MyWellnessPlanCard />
      <SymptomsSnapshotCard today={data.today} />
      
      <WellnessTrendsCard />
      <SymptomPatternsCard />
      <TrackingStatus status={data.tracking_status} />

      <nav aria-label={isHindi ? "स्वास्थ्य टूल" : "Health tools"} className="signature-health-links">
        {healthLinks.map(({ href, label, hindi, Icon }) => (
          <Link key={href} href={locale === "en" ? href : `/${locale}${href}`}>
            <Icon aria-hidden="true" size={21} />
            <span>{isHindi ? hindi : label}</span>
            <ArrowUpRight className="ml-auto" aria-hidden="true" size={15} />
          </Link>
        ))}
      </nav>

      {/* Nutrition Snapshot */}
      <NutritionSnapshotCard
        total={nutritionTotal}
        foodsCount={nutritionCount}
        loading={nutritionLoading}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ActivityTodayCard
          token={token || ""}
          summary={energySummary?.activity_summary || null}
          onActivityLogged={() => {
            fetchEnergy();
          }}
        />
        <EnergyOverviewCard summary={energySummary} />
      </div>

    </div>
  );
}
