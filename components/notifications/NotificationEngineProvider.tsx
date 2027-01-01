"use client";

import React, { useEffect, useRef } from "react";
import { useNotificationStore, NOTIFICATION_INTERVAL_MS } from "@/lib/notification-store";
import { useAuthStore } from "@/lib/auth-store";
import { NotificationToast } from "@/components/notifications/NotificationToast";

export function NotificationEngineProvider({ children }: { children?: React.ReactNode }) {
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const previousUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const previousUserId = previousUserIdRef.current;
    previousUserIdRef.current = userId;

    const store = useNotificationStore.getState();
    store.fetchNotifications();

    // Do not auto-spawn a guest notification immediately after a user logs out
    const isLogoutTransition = previousUserId !== undefined && previousUserId !== null && userId === null;
    if (!isLogoutTransition && store.notificationsEnabled) {
      const now = Date.now();
      if (!store.lastTickTime || now - store.lastTickTime >= NOTIFICATION_INTERVAL_MS) {
        void store.triggerEngineTick();
      }
    }

    // Check every 60 seconds for 2-hour interval
    const interval = setInterval(() => {
      const latest = useNotificationStore.getState();
      if (!latest.notificationsEnabled) return;
      const currentTime = Date.now();
      if (!latest.lastTickTime || currentTime - latest.lastTickTime >= NOTIFICATION_INTERVAL_MS) {
        void latest.triggerEngineTick();
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [userId]);

  return (
    <>
      {children}
      <NotificationToast />
    </>
  );
}
