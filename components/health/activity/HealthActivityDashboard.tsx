'use client';
import { localDate } from "@/lib/local-date";

import React, { useEffect, useState, useCallback } from 'react';
import { ActivityTodayCard } from './ActivityTodayCard';
import { useAuthStore } from '@/lib/auth-store';
import { energyApi, type ActivityDailySummary } from '@/lib/api';

export function HealthActivityDashboard() {
  const token = useAuthStore(s => s.token);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<ActivityDailySummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const today = localDate();
      const data = await energyApi.getTodaySummary(token, today);
      setSummary(data.activity_summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load activity.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (!token) return <div className="text-center py-10">Please log in to view activity.</div>;
  if (loading) return <div role="status" className="text-center py-10">Loading activity data…</div>;
  if (error) return <div className="p-6">
    <p role="alert">{error}</p>
    <button className="text-berry underline" onClick={() => void fetchSummary()}>Retry</button>
  </div>;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <div className="col-span-full">
        <ActivityTodayCard 
          token={token} 
          summary={summary} 
          onActivityLogged={fetchSummary} 
        />
      </div>
    </div>
  );
}
