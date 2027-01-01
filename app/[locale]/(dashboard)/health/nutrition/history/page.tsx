"use client";
import { localDate } from "@/lib/local-date";

import { useState, useEffect, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useAuthStore } from "@/lib/auth-store";
import { nutritionApi, type NutritionHistoryResponse } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";

export default function NutritionHistoryPage() {
  const t = useTranslations("Nutrition");
  const locale = useLocale();
  const nutritionHref =
    locale === "en" ? "/health/nutrition" : `/${locale}/health/nutrition`;
  const { user } = useAuthStore();
  const token = user ? useAuthStore.getState().token : null;

  const today = localDate();
  const sevenDaysAgo = localDate(new Date(Date.now() - 6 * 86400000));

  const [history, setHistory] = useState<NutritionHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [startDate, setStartDate] = useState(sevenDaysAgo);
  const [endDate, setEndDate] = useState(today);

  const fetchHistory = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await nutritionApi.getHistory(token, startDate, endDate);
      setHistory(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleFilter = () => fetchHistory();

  return (
    <div className="flex flex-1 flex-col gap-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#36212B] md:text-3xl">{t("history.title")}</h1>
          <p className="text-sm text-ink/50 mt-0.5">{t("history.subtitle")}</p>
        </div>
        <Link
          href={nutritionHref}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DED3] bg-[#FFFDF9] px-3.5 py-1.5 text-sm font-medium text-[#76283E] transition-colors hover:border-[#76283E]/40 hover:bg-[#F6E9E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76283E]/50"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t("hub.title")}</span>
        </Link>
      </div>

      {/* Date range filter */}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end bg-paper rounded-2xl border border-peach/20 p-4">
        <div className="flex-1">
          <label className="block text-xs text-ink/50 mb-1">{t("history.from")}</label>
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full text-sm px-3 py-2 rounded-xl border border-peach/20 focus:outline-none focus:ring-2 focus:ring-peach/30"
          />
        </div>
        <div className="flex-1">
          <label className="block text-xs text-ink/50 mb-1">{t("history.to")}</label>
          <input
            type="date"
            value={endDate}
            min={startDate}
            max={today}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full text-sm px-3 py-2 rounded-xl border border-peach/20 focus:outline-none focus:ring-2 focus:ring-peach/30"
          />
        </div>
        <button
          onClick={handleFilter}
          className="px-4 py-2 bg-berry text-white text-sm rounded-xl font-medium hover:bg-ink transition"
        >
          {t("history.apply")}
        </button>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex flex-col gap-3 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-20 bg-peach/10 rounded-2xl" />
          ))}
        </div>
      ) : isHealthProfileRequiredError(error) ? (
        <HealthProfileRequiredCard section="your nutrition history" />
      ) : error ? (
        <Card padding="md" className="flex flex-col items-start gap-4">
          <p role="alert" className="text-sm text-ink">
            {error instanceof Error ? error.message : "Unable to load nutrition history."}
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={fetchHistory}>
            Retry
          </Button>
        </Card>
      ) : !history || history.entries.length === 0 ? (
        <div className="text-center py-12">
          <span className="text-4xl block mb-3">📅</span>
          <p className="text-ink/60 text-sm">{t("history.empty")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {history.entries.map((entry) => {
            const date = new Date(entry.log_date + "T00:00:00");
            return (
              <div
                key={entry.log_date}
                className="bg-white rounded-2xl border border-peach/20 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {date.toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  <p className="text-xs text-ink/50 mt-0.5">
                    {entry.foods_logged_count} {t("summary.foodsLogged")}
                  </p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-sm font-bold text-ink">
                      {Math.round(entry.total.calories)}
                    </p>
                    <p className="text-xs text-ink/40">kcal</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-blue-600">
                      {entry.total.protein_g.toFixed(0)}g
                    </p>
                    <p className="text-xs text-ink/40">{t("nutrients.protein")}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-green-600">
                      {entry.total.fiber_g.toFixed(0)}g
                    </p>
                    <p className="text-xs text-ink/40">{t("nutrients.fiber")}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
