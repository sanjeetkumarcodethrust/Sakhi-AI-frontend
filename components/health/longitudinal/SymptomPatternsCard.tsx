"use client";

import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { longitudinalApi, LongitudinalPatternsResponse } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { Activity, AlertCircle } from "lucide-react";

export function SymptomPatternsCard() {
  const hi = useLocale() === "hi";
  const { token } = useAuthStore();
  const [data, setData] = useState<LongitudinalPatternsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!token) return;
    longitudinalApi.getPatterns(token, "90d")
      .then(res => { if (active) setData(res); })
      .catch(() => { if (active) setData(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  if (loading) {
    return (
      <div className="bg-white/40 p-6 rounded-3xl animate-pulse flex items-center justify-center h-40">
        <span className="text-ink/50 text-sm">{hi ? "रिकॉर्ड देख रहे हैं…" : "Loading patterns…"}</span>
      </div>
    );
  }

  if (!data || data.symptom_patterns.length === 0) {
    return null; // Don't show if no patterns detected
  }

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-3xl border border-indigo-100 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <Activity className="w-5 h-5 text-indigo-500" />
        <h2 className="text-lg font-medium text-ink">{hi ? "चक्र और लक्षण" : "Cycle & Symptoms"}</h2>
      </div>

      <div className="space-y-4">
        {data.symptom_patterns.map((pattern, idx) => (
          <div key={idx} className="bg-white/60 p-4 rounded-2xl">
            <p className="text-sm text-ink leading-relaxed">
              <strong>{pattern.symptom_code.replaceAll("_", " ")}</strong>
              {hi ? ` · पिछले 90 दिनों में ${pattern.occurrences} बार दर्ज` : ` · ${pattern.occurrences} entries in 90 days`}
            </p>
            {pattern.cycle_correlation && pattern.periods_observed && pattern.period_occurrences ? (
              <p className="mt-2 text-sm text-ink/80">{hi
                ? `इनमें से ${pattern.period_occurrences} लक्षणों की शुरुआत ${pattern.periods_observed} अलग-अलग पीरियड्स के दर्ज दिनों में हुई।`
                : `${pattern.period_occurrences} started on logged period days across ${pattern.periods_observed} distinct periods.`}
              </p>
            ) : null}
          </div>
        ))}
      </div>
      
      <div className="mt-4 flex items-start gap-2 text-xs text-ink/50 bg-white/40 p-3 rounded-xl">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <p>{hi ? "बिना रिकॉर्ड वाले दिनों की जानकारी नहीं है। इन आँकड़ों से कारण या निदान तय नहीं होता।" : "Missing days are unknown. These records cannot establish a cause or diagnosis."}</p>
      </div>
    </div>
  );
}
