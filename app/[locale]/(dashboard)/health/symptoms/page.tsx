"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { wellnessApi, SymptomLogResponse } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from "@/components/health/HealthProfileRequiredCard";

export default function SymptomsHistoryPage() {
  const router = useRouter();
  const locale = useLocale();
  const checkInHref = locale === "en" ? "/health/check-in" : `/${locale}/health/check-in`;
  const t = useTranslations("Wellness.history");
  const ts = useTranslations("Wellness.symptoms");
  const tsev = useTranslations("Wellness.severity");
  const tCheckin = useTranslations("Wellness.checkin");
  
  const token = useAuthStore(s => s.token);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [retry, setRetry] = useState(0);
  const [symptoms, setSymptoms] = useState<SymptomLogResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    setSymptoms([]);
    setError(null);
    setDeleteError("");
    setLoading(!!token);
    if (!token) {
      setError(new Error("Sign in to view symptom history."));
      return;
    }
    void wellnessApi.listSymptoms(token, 50, 0)
      .then(items => { if (active) setSymptoms(items); })
      .catch(err => { if (active) setError(err); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, retry]);

  const handleDelete = async (id: string) => {
    if (!token || deleting || !window.confirm("Delete this symptom entry?")) return;
    setDeleting(id);
    setDeleteError("");
    try {
      await wellnessApi.deleteSymptom(token, id);
      setSymptoms(items => items.filter(item => item.id !== id));
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Unable to delete this symptom entry.");
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-berry/30 border-t-berry" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h1 className="font-display text-2xl font-bold text-[#36212B] md:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[#36212B]/70 md:text-base">{t("subtitle")}</p>
      </header>

      {deleteError && <p role="alert" className="text-sm text-red-700">{deleteError}</p>}
      {isHealthProfileRequiredError(error) ? (
        <HealthProfileRequiredCard section="symptoms and mood" />
      ) : error ? (
        <Card padding="md" className="flex flex-col items-start gap-4 border-red-200 bg-red-50 text-red-700">
          <p role="alert" className="text-sm">{error instanceof Error ? error.message : "Unable to load symptom history."}</p>
          {token && (
            <Button type="button" variant="secondary" size="sm" onClick={() => setRetry(value => value + 1)}>
              Retry
            </Button>
          )}
        </Card>
      ) : symptoms.length === 0 ? (
        <Card padding="lg" className="text-center">
          <p className="text-ink/75">{t("noData")}</p>
          <Button
            type="button"
            variant="primary"
            className="mt-4"
            onClick={() => router.push(checkInHref)}
          >
            {tCheckin("title")}
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {symptoms.map((log) => (
            <div key={log.id} className="bg-white p-4 rounded-xl border border-peach/30 flex justify-between items-start">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-ink">
                    {ts(`options.${log.symptom_code}`)}
                  </h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    log.severity === "SEVERE" ? "bg-red-100 text-red-700" :
                    log.severity === "MODERATE" ? "bg-orange-100 text-orange-700" :
                    "bg-green-100 text-green-700"
                  }`}>
                    {tsev(`options.${log.severity}`)}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-ink/60">
                  <span>{new Date(log.start_date + "T00:00:00").toLocaleDateString()}</span>
                  {log.cycle_day && (
                    <span className="bg-peach text-berry px-2 py-0.5 rounded text-xs font-medium">
                      Cycle Day {log.cycle_day}
                    </span>
                  )}
                </div>
                {log.notes && (
                  <p className="mt-2 text-sm text-ink/80 bg-sand/30 p-2 rounded-lg italic">
                    &quot;{log.notes}&quot;
                  </p>
                )}
              </div>
              <button
                disabled={deleting !== null}
                onClick={() => void handleDelete(log.id)}
                className="text-ink/40 hover:text-red-500 transition-colors p-2"
                aria-label="Delete"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
