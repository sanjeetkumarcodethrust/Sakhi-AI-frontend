"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Card } from "@/components/ui/Card";
import { ApiError } from "@/lib/api-config";

export function isHealthProfileRequiredError(err: unknown): boolean {
  if (err instanceof ApiError && err.status === 404 && /health profile/i.test(err.message)) {
    return true;
  }
  if (err instanceof Error && /health profile (required|not found)/i.test(err.message)) {
    return true;
  }
  return false;
}

interface HealthProfileRequiredCardProps {
  section?: string;
}

export function HealthProfileRequiredCard({ section }: HealthProfileRequiredCardProps) {
  const locale = useLocale();
  const healthHref = locale === "en" ? "/health" : `/${locale}/health`;

  return (
    <Card padding="lg" className="flex flex-col items-center justify-center text-center py-12">
      <div
        className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-peach/30 text-2xl"
        aria-hidden="true"
      >
        🌸
      </div>
      <h2 className="mb-2 font-display text-xl font-semibold text-berry">
        Complete your health profile first
      </h2>
      <p className="mb-6 max-w-md text-sm text-ink/70">
        {section
          ? `Set up your basic health profile in Health Hub to start tracking ${section}.`
          : "Set up your basic health profile in Health Hub to unlock this section."}
      </p>
      <Link
        href={healthHref}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-berry px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-berry/40 focus-visible:ring-offset-2"
      >
        Complete Health Profile
      </Link>
    </Card>
  );
}
