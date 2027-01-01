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
    <div className="mb-5 flex flex-col gap-3">
      {isSubpage && (
        <div>
          <Link
            href={getLocalizedHref(locale, "/health")}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#E8DED3] bg-[#FFFDF9] px-4 py-2 text-sm font-medium text-[#36212B] shadow-sm transition-colors hover:border-[#76283E]/40 hover:bg-[#F6E9E8] hover:text-[#76283E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76283E]/50 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("backToHub")}</span>
          </Link>
        </div>
      )}

      <nav
        aria-label={t("sectionsLabel")}
        className="w-full overflow-hidden rounded-2xl border border-[#E8DED3] bg-[#FFFDF9]/95 p-2 shadow-sm backdrop-blur-sm"
      >
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {HEALTH_HUB_SECTIONS.map((section, index) => {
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
              <li
                key={section.key}
                className={
                  index === HEALTH_HUB_SECTIONS.length - 1
                    ? "col-span-2 min-w-0 sm:col-span-1"
                    : "min-w-0"
                }
              >
                <Link
                  href={getLocalizedHref(locale, section.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "flex h-full min-h-[44px] w-full flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-semibold leading-tight transition-all lg:flex-row lg:gap-1.5 lg:px-3 lg:text-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76283E]/50 focus-visible:ring-offset-1",
                    isActive
                      ? "bg-[#3F1F36] text-[#FFFAF3] shadow-sm"
                      : "border border-[#E8DED3] bg-[#FCFAF5] text-[#36212B]/85 hover:border-[#76283E]/35 hover:bg-[#F6E9E8] hover:text-[#76283E]",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="max-w-full break-words">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
