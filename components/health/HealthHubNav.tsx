"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  Activity,
  CalendarHeart,
  ClipboardCheck,
  HeartPulse,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { locales } from "@/lib/i18n-config";

export interface HealthHubSection {
  key: "checkIn" | "cycle" | "nutrition" | "activity" | "symptoms";
  href: string;
  labelKey: string;
  fallbackLabel: string;
  matchPrefixes?: string[];
  icon: LucideIcon;
}

export const HEALTH_HUB_SECTIONS: HealthHubSection[] = [
  {
    key: "checkIn",
    href: "/health/check-in",
    labelKey: "checkIn",
    fallbackLabel: "Check-in",
    icon: ClipboardCheck,
  },
  {
    key: "cycle",
    href: "/health/cycle",
    labelKey: "cycle",
    fallbackLabel: "Cycle",
    matchPrefixes: ["/health/tracker"],
    icon: CalendarHeart,
  },
  {
    key: "nutrition",
    href: "/health/nutrition",
    labelKey: "nutrition",
    fallbackLabel: "Nutrition",
    icon: Utensils,
  },
  {
    key: "activity",
    href: "/health/activity",
    labelKey: "activity",
    fallbackLabel: "Activity",
    icon: Activity,
  },
  {
    key: "symptoms",
    href: "/health/symptoms",
    labelKey: "symptoms",
    fallbackLabel: "Symptoms",
    icon: HeartPulse,
  },
];

function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/");
  if (segments.length > 1 && locales.includes(segments[1] as (typeof locales)[number])) {
    const stripped = "/" + segments.slice(2).join("/");
    return stripped === "/" ? "/" : stripped.replace(/\/+$/, "") || "/";
  }
  return pathname.replace(/\/+$/, "") || "/";
}

function getLocalizedHref(locale: string, path: string): string {
  return locale === "en" ? path : `/${locale}${path}`;
}

export function HealthHubNav() {
  const pathname = usePathname() || "/health";
  const locale = useLocale();
  const t = useTranslations("Health");
  const normalizedPath = stripLocalePrefix(pathname);
  const isSubpage = normalizedPath !== "/health" && normalizedPath.startsWith("/health/");

  const getSectionLabel = (section: HealthHubSection): string => {
    switch (section.key) {
      case "checkIn":
        return t("checkIn");
      case "cycle":
        return t("cycle");
      case "nutrition":
        return t("nutrition");
      case "activity":
        return t("activity");
      case "symptoms":
        return t("symptoms");
      default:
        return section.fallbackLabel;
    }
  };

  return (
    <div className="mb-4 flex flex-col gap-2">
      {isSubpage && (
        <div>
          <Link
            href={getLocalizedHref(locale, "/health")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-berry hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-berry/40"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t("backToHub")}</span>
          </Link>
        </div>
      )}

      <nav
        aria-label={t("sectionsLabel")}
        className="flex items-center gap-1.5 overflow-x-auto pb-2"
      >
        <ul className="flex items-center gap-1.5">
          {HEALTH_HUB_SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive =
              normalizedPath === section.href ||
              normalizedPath.startsWith(`${section.href}/`) ||
              Boolean(
                section.matchPrefixes?.some(
                  (prefix) =>
                    normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
                )
              );
            const label = getSectionLabel(section);

            return (
              <li key={section.key} className="shrink-0">
                <Link
                  href={getLocalizedHref(locale, section.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-berry/40",
                    isActive
                      ? "bg-berry text-white shadow-2xs"
                      : "text-ink/70 hover:bg-white hover:text-ink",
                  ].join(" ")}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
