"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { cycleApi, type CurrentCycleResponse, type CycleStatisticsResponse, type MenstrualCycleResponse } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

import { CurrentCycleCard } from "./CurrentCycleCard";
import { PredictionCard } from "./PredictionCard";
import { FertileWindowCard } from "./FertileWindowCard";
import { CycleStatistics } from "./CycleStatistics";
import { CycleHistory } from "./CycleHistory";
import { EmptyState } from "./EmptyState";
import { PeriodLogForm } from "./PeriodLogForm";
import { CycleCalendar } from "./CycleCalendar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";
import { CycleTrendChart } from "./CycleTrendChart";

export function CycleDashboard() {
  const t = useTranslations("CycleTracker");
  const router = useRouter();
  const locale = useLocale();
  const token = useAuthStore((s) => s.token);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  
  const [current, setCurrent] = useState<CurrentCycleResponse | null>(null);
  const [stats, setStats] = useState<CycleStatisticsResponse | null>(null);
  const [cycles, setCycles] = useState<MenstrualCycleResponse[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isLogging, setIsLogging] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [periodStartDate, setPeriodStartDate] = useState<string | undefined>();

  const fetchData = useCallback(async () => {
    if (!token) return;
    setError(null);
    try {
      const [currData, statsData, cyclesData] = await Promise.all([
        cycleApi.getCurrentCycle(token),
        cycleApi.getStatistics(token),
        cycleApi.listCycles(token, 7),
      ]);
      setCurrent(currData);
      setStats(statsData);
      setCycles(cyclesData);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || !isAuthenticated) {
      if (useAuthStore.getState().token) return;
      router.push("/onboarding?redirect=/health/cycle");
      return;
    }
    fetchData();
  }, [token, isAuthenticated, fetchData, router]);

  const handleLogPeriod = async (date: string) => {
    if (!token) return;
    await cycleApi.logPeriod(token, { start_date: date });
    setIsLogging(false);
    setIsLoading(true);
    await fetchData();
  };

  if (isLoading) {
    return <div className="py-12 text-center text-ink/50">{t("loading")}</div>;
  }

  if (isHealthProfileRequiredError(error)) {
    return <HealthProfileRequiredCard section="your cycle and periods" />;
  }

  if (error) {
    return (
      <Card padding="md" className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-ink">
          {error instanceof Error ? error.message : "Unable to load cycle data."}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void fetchData()}>
          Retry
        </Button>
      </Card>
    );
  }

  if (isLogging) {
    return (
      <div className="max-w-md mx-auto py-6">
        <h2 className="text-xl font-semibold mb-6">{t("logForm.title")}</h2>
        <PeriodLogForm 
          onSubmit={handleLogPeriod}
          onCancel={() => setIsLogging(false)}
          initialDate={periodStartDate}
        />
      </div>
    );
  }

  if (!current || current.data_quality === "NO_DATA") {
    return <EmptyState variant="NO_DATA" onLogPeriod={() => setIsLogging(true)} />;
  }

  return (
    <div className="flex flex-col gap-8 py-6">
      {/* 1. Primary Focus: Current Cycle */}
      {current.needs_period_review ? (
        <Link className="rounded-2xl bg-blush p-4 text-berry underline" href={(locale === "en" ? "" : "/" + locale) + "/health/cycle/history"}>
          {locale === "hi" ? "पीरियड की तारीखें एक-दूसरे से मिल रही हैं। अनुमान के लिए रिकॉर्ड जाँचें।" : "Period dates overlap. Review your history to restore estimates."}
        </Link>
      ) : <CurrentCycleCard
        cycleDay={current.current_cycle_day}
        latestStart={current.latest_period_start}
        onLogPeriod={() => { setPeriodStartDate(undefined); setIsLogging(true); }}
      />}

      {/* 2. Estimates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {current.estimated_next_period && (
          <PredictionCard 
            title={t("estimates.nextPeriod")}
            icon="💧"
            date={current.estimated_next_period.date}
            confidence={current.estimated_next_period.confidence}
          />
        )}
        {current.estimated_ovulation && (
          <PredictionCard 
            title={t("estimates.ovulation")}
            icon="🥚"
            date={current.estimated_ovulation.date}
            confidence={current.estimated_ovulation.confidence}
          />
        )}
      </div>
      
      {current.estimated_fertile_window && (
        <FertileWindowCard 
          start={current.estimated_fertile_window.start}
          end={current.estimated_fertile_window.end}
          confidence={current.estimated_fertile_window.confidence}
        />
      )}

      {/* 3. Insufficient Data Notice */}
      {(current.data_quality === "INSUFFICIENT" || current.data_quality === "LIMITED") && (
        <EmptyState variant={current.data_quality as "INSUFFICIENT" | "LIMITED"} onLogPeriod={() => { setPeriodStartDate(undefined); setIsLogging(true); }} />
      )}

      {/* 4. Calendar Placeholder */}
      <CycleCalendar onSaved={fetchData} onLogPeriod={(date) => { setPeriodStartDate(date); setIsLogging(true); }} />

      {/* 5. Statistics */}
      <CycleTrendChart cycles={cycles} />
      {stats && <CycleStatistics stats={stats} />}

      {/* 6. History */}
      <CycleHistory cycles={cycles} />
    </div>
  );
}
