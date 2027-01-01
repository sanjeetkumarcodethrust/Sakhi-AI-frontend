"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import { BookOpen } from "lucide-react";

export function HealthHeader() {
  const pathname = usePathname();
  const locale = useLocale();
  const { isAuthenticated, token } = useAuthStore();

  const isUserAuthenticated = Boolean(isAuthenticated && token);
  const cleanPath = (pathname || "").replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const isJournal = cleanPath === "/health/journal" || cleanPath.startsWith("/health/journal/");

  return (
    <header className="signature-health-header mb-6 pt-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-ink md:text-5xl">
            Health Hub
          </h1>
          <p className="text-ink/70 text-xs sm:text-sm">
            Your cycle, check-ins and daily habits.
          </p>
        </div>

        {isUserAuthenticated && !isJournal && (
          <Link
            href={locale === "en" ? "/health/journal" : `/${locale}/health/journal`}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E8DED3] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#76283E] shadow-sm transition-colors hover:border-[#76283E]/40 hover:bg-[#F6E9E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76283E]/50"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Journal</span>
          </Link>
        )}
      </div>
    </header>
  );
}
