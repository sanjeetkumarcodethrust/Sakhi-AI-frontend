"use client";

import { useEffect, useState } from "react";
import { localDate } from "@/lib/local-date";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { DailyCheckIn, type InitialCheckInData } from "@/components/health/check-in/DailyCheckIn";
import { wellnessApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export default function CheckInPage() {
  const locale = useLocale();
  const router = useRouter();
  const tCommon = useTranslations("HealthProfile.onboarding");
  const [initialData, setInitialData] = useState<InitialCheckInData | null>(null);
  const [loading, setLoading] = useState(true);

  const token = useAuthStore(s => s.token);
  const day = localDate();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setInitialData(null);
    setError("");
    if (!token) {
      setError("Sign in to load your check-in.");
      setLoading(false);
      return;
    }
    void wellnessApi.getTodayCheckIn(token, day)
      .then(data => { if (active) setInitialData(data); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Unable to load check-in."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, day, retry]);

  if (error) return <div className="p-6">
    <p role="alert">{error}</p>
    {token && <button onClick={() => setRetry(value => value + 1)} className="text-berry underline">Retry</button>}
  </div>;

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-berry"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <header>
        <button
          onClick={() => router.back()}
          className="text-sm font-medium text-ink/60 hover:text-berry mb-4 flex items-center gap-1"
        >
          ← {tCommon("back")}
        </button>
      </header>

      <main>
        <DailyCheckIn 
          initialData={initialData}
          date={day}
          onSuccess={() => router.push(locale === "en" ? "/health" : "/" + locale + "/health")}
          onCancel={() => router.back()}
        />
      </main>
    </div>
  );
}
