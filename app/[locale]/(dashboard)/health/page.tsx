"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { useAuthStore } from "@/lib/auth-store";
import { localDate } from "@/lib/local-date";
import { wellnessApi, type WellnessDashboardResponse } from "@/lib/api";
import { HealthOnboarding } from "@/components/health/onboarding";
import { HealthHistoryAssistant } from "@/components/health/HealthHistoryAssistant";
import { HealthDashboard } from "@/components/health/HealthDashboard";
import { FloProductTourShowcase } from "@/components/health/FloProductTourShowcase";

type LoadState = "loading" | "no-auth" | "no-profile" | "has-profile" | "error";

interface Props {
  params: Promise<{ locale: string }>;
}

export default function HealthPage({ params }: Props) {
  const t = useTranslations("HealthProfile");
  const token = useAuthStore((s) => s.token);
  const userId = useAuthStore(s => s.user?.id);
  const latestLoad = useRef(0);
  const [dashboardData, setDashboardData] = useState<WellnessDashboardResponse | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    params.then((p) => setLocale(p.locale));
  }, [params]);

  const invalidateDashboard = useCallback(() => { latestLoad.current++; }, []);

  const fetchDashboard = useCallback(async () => {
    const requestId = ++latestLoad.current;
    const { token, user } = useAuthStore.getState();
    if (!token || !user) {
      setDashboardData(null);
      setLoadState("no-auth");
      return;
    }
    const isCurrent = () => latestLoad.current === requestId && useAuthStore.getState().user?.id === user.id;
    setLoadState("loading");
    setDashboardData(null);
    try {
      const data = await wellnessApi.getDashboard(token);
      if (!isCurrent()) return;
      setDashboardData(data);
      const isComplete = Boolean(data.profile.is_complete);
      setLoadState(isComplete ? "has-profile" : "no-profile");
      if (isComplete && !useAuthStore.getState().user?.onboardingComplete) {
        useAuthStore.getState().updateUser({ onboardingComplete: true });
      }
    } catch {
      if (isCurrent()) setLoadState("error");
    }
  }, []);

  useEffect(() => {
    void fetchDashboard();
    return invalidateDashboard;
  }, [userId, fetchDashboard, invalidateDashboard]);

  useEffect(() => {
    if (!dashboardData?.profile.is_complete) return;
    const checkDay = () => {
      if (document.visibilityState === "visible" && dashboardData.date !== localDate()) void fetchDashboard();
    };
    const timer = window.setInterval(checkDay, 60000);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, [dashboardData, fetchDashboard]);

  return (
    <div className="signature-health flex flex-1 flex-col pb-8">
      <div className="w-full flex-1">
        {loadState === "loading" && (
          <div className="flex items-center justify-center py-24">
            <div className="flex flex-col items-center gap-3 text-ink/40">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-berry/30 border-t-berry" />
              <span className="text-sm">{t("loading")}</span>
            </div>
          </div>
        )}

        {loadState === "no-auth" && (
          <FloProductTourShowcase />
        )}

        {loadState === "no-profile" && token && (
          <HealthOnboarding token={token} locale={locale} onComplete={fetchDashboard} />
        )}

        {loadState === "has-profile" && dashboardData && (
          <HealthDashboard key={userId} data={dashboardData}>
            {dashboardData.profile.mode === "adult" && <HealthHistoryAssistant key={userId} initialConsent={dashboardData.profile.ai_health_personalization_enabled === true} />}
          </HealthDashboard>
        )}

        {loadState === "error" && (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <span className="text-4xl" aria-hidden="true">⚠️</span>
            <p className="text-sm text-ink/60">
              {t("errors.loadFailed", { fallback: "Unable to load your wellness data right now." })}
            </p>
            <button
              onClick={() => void fetchDashboard()}
              className="rounded-full bg-berry px-6 py-2 text-sm text-white hover:bg-berry/80 transition-colors"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
