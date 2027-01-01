"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/lib/auth-store";
import {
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
  const { isAuthenticated, token } = useAuthStore();

  const isUserAuthenticated = Boolean(isAuthenticated && token);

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
    // Strip locale prefix if present
    const cleanPath = pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
    if (exact) {
      return cleanPath === href;
    }
    return cleanPath === href || cleanPath.startsWith(`${href}/`) || (href === "/health/tracker" && cleanPath.startsWith("/health/cycle"));
  };

  return (
    <header className="signature-health-header mb-6 pt-6 space-y-4">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl tracking-tight text-ink md:text-5xl">
            {hi ? "मेरी सेहत" : "Health Hub"}
          </h1>

        </div>
      </div>

      {/* Nav Tabs for Authenticated Users */}
      {isUserAuthenticated && (
        <nav aria-label="Health Hub" className="flex items-center gap-1.5 overflow-x-auto pb-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={locale === "en" ? item.href : `/${locale}${item.href}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-berry text-white shadow-2xs"
                    : "text-ink/70 hover:bg-white hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
