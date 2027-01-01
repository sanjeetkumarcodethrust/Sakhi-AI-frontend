"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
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
  emoji: string;
  icon: LucideIcon;
}

export const HEALTH_HUB_SECTIONS: HealthHubSection[] = [
  {
    key: "checkIn",
    href: "/health/check-in",
    labelKey: "checkIn",
    fallbackLabel: "Check-in",
    emoji: "📝",
    icon: ClipboardCheck,
  },
  {
    key: "cycle",
    href: "/health/cycle",
    labelKey: "cycle",
    fallbackLabel: "Cycle",
    emoji: "🌸",
    icon: CalendarHeart,
  },
  {
    key: "nutrition",
    href: "/health/nutrition",
    labelKey: "nutrition",
    fallbackLabel: "Nutrition",
    emoji: "🥗",
    icon: Utensils,
  },
  {
    key: "activity",
    href: "/health/activity",
    labelKey: "activity",
    fallbackLabel: "Activity",
    emoji: "🏃‍♀️",
    icon: Activity,
  },
  {
    key: "symptoms",
    href: "/health/symptoms",
    labelKey: "symptoms",
    fallbackLabel: "Symptoms",
    emoji: "💗",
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

export function HealthHubNav() {
  const pathname = usePathname() || "/health";
  const t = useTranslations("Health");
  const normalizedPath = stripLocalePrefix(pathname);
  const isSubpage = normalizedPath !== "/health" && normalizedPath.startsWith("/health/");

  const getSectionLabel = (section: HealthHubSection): string => {
    switch (section.key) {
      case "checkIn":
        return "Check-in";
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
    <div className="mb-6 flex flex-col gap-3">
      {isSubpage && (
        <div>
          <Link
            href="/health"
            className="inline-flex items-center gap-2 rounded-full border border-peach/70 bg-white px-4 py-2 text-sm font-medium text-ink/80 shadow-sm transition-all hover:border-berry/30 hover:bg-blush/50 hover:text-berry focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry/40 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to {t("title")}</span>
          </Link>
        </div>
      )}

      <nav
        aria-label="Health Hub sections"
        className="w-full rounded-2xl border border-peach/60 bg-white/85 p-2 shadow-sm backdrop-blur-sm"
      >
        <ul className="flex flex-wrap gap-2 sm:grid sm:grid-cols-5">
          {HEALTH_HUB_SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive =
              normalizedPath === section.href ||
              normalizedPath.startsWith(`${section.href}/`);
            const label = getSectionLabel(section);

            return (
              <li key={section.key} className="min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:basis-auto">
                <Link
                  href={section.href}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "flex h-full min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-medium leading-tight transition-all lg:flex-row lg:gap-1.5 lg:px-3 lg:text-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-berry/40 focus-visible:ring-offset-1",
                    isActive
                      ? "bg-berry text-white shadow-sm"
                      : "border border-peach/50 bg-cream/60 text-ink/80 hover:border-berry/30 hover:bg-blush/60 hover:text-berry",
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
