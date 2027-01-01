"use client";

import { useEffect, useState } from "react";
import { localDate } from "@/lib/local-date";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { DailyCheckIn, type InitialCheckInData } from "@/components/health/check-in/DailyCheckIn";
import { wellnessApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export default function CheckInPage() {
  const router = useRouter();
  const locale = useLocale();
  const healthHubHref = locale === "en" ? "/health" : `/${locale}/health`;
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

  if (error) return (
    <div className="flex flex-1 flex-col gap-3 rounded-2xl border border-[#E8DED3] bg-[#FFFDF9] p-6 shadow-sm">
      <p role="alert" className="text-sm text-[#36212B]">{error}</p>
      {token && (
        <button
          type="button"
          onClick={() => setRetry(value => value + 1)}
          className="w-fit rounded-full bg-[#3F1F36] px-4 py-2 text-sm font-medium text-[#FFFAF3] hover:bg-[#76283E]"
        >
          Retry
        </button>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-berry/30 border-t-berry" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col space-y-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <DailyCheckIn
        initialData={initialData}
        date={day}
        onSuccess={() => router.push(healthHubHref)}
        onCancel={() => router.push(healthHubHref)}
      />
    </div>
  );
}
