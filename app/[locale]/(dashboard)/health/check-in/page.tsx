"use client";

import { useEffect, useState } from "react";
import { localDate } from "@/lib/local-date";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { DailyCheckIn, type InitialCheckInData } from "@/components/health/check-in/DailyCheckIn";
import { wellnessApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";

export default function CheckInPage() {
  const router = useRouter();
  const locale = useLocale();
  const healthHubHref = locale === "en" ? "/health" : `/${locale}/health`;
  const [initialData, setInitialData] = useState<InitialCheckInData | null>(null);
  const [loading, setLoading] = useState(true);

  const token = useAuthStore(s => s.token);
  const day = localDate();
  const [error, setError] = useState<unknown>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setInitialData(null);
    setError(null);
    if (!token) {
      setError(new Error("Sign in to load your check-in."));
      setLoading(false);
      return;
    }
    void wellnessApi.getTodayCheckIn(token, day)
      .then(data => { if (active) setInitialData(data); })
      .catch(err => { if (active) setError(err); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, day, retry]);

  if (isHealthProfileRequiredError(error)) {
    return <HealthProfileRequiredCard section="daily check-ins" />;
  }

  if (error) {
    const message = error instanceof Error ? error.message : "Unable to load check-in.";
    return (
      <Card padding="md" className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-ink">{message}</p>
        {token && (
          <Button type="button" variant="secondary" size="sm" onClick={() => setRetry(value => value + 1)}>
            Retry
          </Button>
        )}
      </Card>
    );
  }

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
