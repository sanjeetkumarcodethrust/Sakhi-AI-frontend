'use client';
import { localDate } from "@/lib/local-date";

import React, { useEffect, useState, useCallback } from 'react';
import { ActivityTodayCard } from './ActivityTodayCard';
import { useAuthStore } from '@/lib/auth-store';
import { energyApi, type ActivityDailySummary } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  HealthProfileRequiredCard,
  isHealthProfileRequiredError,
} from '@/components/health/HealthProfileRequiredCard';

export function HealthActivityDashboard() {
  const token = useAuthStore(s => s.token);
  const [error, setError] = useState<unknown>(null);
  const [summary, setSummary] = useState<ActivityDailySummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const today = localDate();
      const data = await energyApi.getTodaySummary(token, today);
      setSummary(data.activity_summary);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  if (!token) return <Card padding="md" className="text-center text-sm text-ink/70">Please log in to view activity.</Card>;
  if (loading) return <div role="status" className="py-10 text-center text-sm text-ink/50">Loading activity data…</div>;
  if (isHealthProfileRequiredError(error)) {
    return <HealthProfileRequiredCard section="your daily activity" />;
  }
  if (error) {
    return (
      <Card padding="md" className="flex flex-col items-start gap-4">
        <p role="alert" className="text-sm text-ink">{error instanceof Error ? error.message : "Failed to load activity."}</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void fetchSummary()}>
          Retry
        </Button>
      </Card>
    );
  }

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
