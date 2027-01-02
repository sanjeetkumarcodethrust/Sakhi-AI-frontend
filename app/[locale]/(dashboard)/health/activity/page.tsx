import { Metadata } from 'next';
import { HealthActivityDashboard } from '@/components/health/activity/HealthActivityDashboard';

export const metadata: Metadata = {
  title: 'Activity Tracking | Sakhi AI',
  description: 'Track your daily activity and estimated energy expenditure.',
};

export default function ActivityPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 pb-8">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#36212B] md:text-3xl">
          Activity
        </h1>
      </div>
      <HealthActivityDashboard />
    </div>
  );
}
