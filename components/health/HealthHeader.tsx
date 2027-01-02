"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import {
  ArrowLeft,
  Calendar,
  Activity,
  Heart,
  Apple,
  CheckCircle2,
  LayoutDashboard,
} from "lucide-react";

export function HealthHeader() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("Health");
  const { isAuthenticated, token } = useAuthStore();

  const isUserAuthenticated = Boolean(isAuthenticated && token);
  const cleanPath = (pathname || "").replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
  const isSubpage = cleanPath !== "/health" && cleanPath.startsWith("/health/");
  const localize = (href: string) => (locale === "en" ? href : `/${locale}${href}`);

  const hi = locale === "hi";
  const navItems = [
    { href: "/health", label: hi ? "आज" : "Overview", icon: LayoutDashboard, exact: true },
    { href: "/health/journal", label: hi ? "मेरे ट्रैकर" : "My trackers", icon: Heart, exact: false },
    { href: "/health/tracker", label: hi ? "माहवारी कैलेंडर" : "Cycle & calendar", icon: Calendar, exact: false },
    { href: "/health/symptoms", label: hi ? "लक्षण" : "Symptoms", icon: Heart, exact: false },
    { href: "/health/activity", label: hi ? "गतिविधि" : "Activity", icon: Activity, exact: false },
    { href: "/health/nutrition", label: hi ? "पोषण" : "Nutrition", icon: Apple, exact: false },
    { href: "/health/check-in", label: hi ? "चेक-इन" : "Daily Check-in", icon: CheckCircle2, exact: false },
  ];

  const isActive = (href: string, exact: boolean) => {
    if (!pathname) return false;
    if (exact) {
      return cleanPath === href;
    }
    return (
      cleanPath === href ||
      cleanPath.startsWith(`${href}/`) ||
      (href === "/health/tracker" && cleanPath.startsWith("/health/cycle"))
    );
  };

  return (
    <header className="signature-health-header mb-6 pt-6 space-y-4">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <div>
          {isSubpage && (
            <Link
              href={localize("/health")}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-berry hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-berry/40"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("backToHub")}</span>
            </Link>
          )}
          <h1 className="font-display text-4xl tracking-tight text-ink md:text-5xl">
            {t("title")}
          </h1>

        </div>
      </div>

      {/* Compact horizontal navigation tabs preserved across all Health Hub subpages */}
      {isUserAuthenticated && (
        <nav aria-label={t("sectionsLabel")} className="flex items-center gap-1.5 overflow-x-auto pb-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={localize(item.href)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-berry text-white shadow-2xs"
                    : "text-ink/70 hover:bg-white hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
