import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { useAuthStore } from "@/lib/auth-store";
import {
  NOTIFICATION_INTERVAL_MS,
  getLocalizedNotificationUrl,
  useNotificationStore,
} from "@/lib/notification-store";
import type { ApiNotificationItem } from "@/lib/api";
import { NotificationDropdown } from "@/components/notifications/NotificationDropdown";
import { NotificationToast } from "@/components/notifications/NotificationToast";

const serverItem = (overrides: Partial<ApiNotificationItem> = {}): ApiNotificationItem => ({
  id: "srv-1",
  user_id: "user-1",
  title: "Cycle Alert",
  body: "Track your cycle today.",
  notification_type: "cycle_alert",
  metadata: { action_url: "/health/tracker", cta: "Log Symptoms" },
  is_read: false,
  created_at: new Date().toISOString(),
  read_at: null,
  ...overrides,
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useNotificationStore.getState().dismissToast();
  useAuthStore.setState({
    user: null,
    token: null,
    refreshToken: null,
    isAuthenticated: false,
  });
  useNotificationStore.setState({
    notifications: [],
    unreadCount: 0,
    lastTickTime: 0,
    topicIndex: 0,
    activeToast: null,
    isLoading: false,
    isTicking: false,
    error: null,
    notificationsEnabled: true,
    browserPermission: "default",
  });
  document.cookie = "NEXT_LOCALE=; max-age=0; path=/";
});

describe("getLocalizedNotificationUrl", () => {
  it("handles locale prefix boundaries without breaking /history for hi", () => {
    expect(getLocalizedNotificationUrl("/history", "hi")).toBe("/hi/history");
    expect(getLocalizedNotificationUrl("/hi/dashboard", "hi")).toBe("/hi/dashboard");
    expect(getLocalizedNotificationUrl("/hi", "hi")).toBe("/hi");
    expect(getLocalizedNotificationUrl("/learn", "en")).toBe("/learn");
  });

  it("rejects external and protocol-relative URLs", () => {
    expect(getLocalizedNotificationUrl("//evil.example/steal", "en", "/notifications")).toBe("/notifications");
    expect(getLocalizedNotificationUrl("https://evil.example", "hi", "/notifications")).toBe("/hi/notifications");
  });
});

describe("useNotificationStore", () => {
  it("generates unique valid Hindi cycle_alert notifications for language 'hi'", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T10:00:00.000Z"));
    useAuthStore.setState({
      user: {
        id: "u-hi",
        name: "Asha",
        email: "asha@example.com",
        role: "user",
        ageGroup: "18+",
        language: "hi",
        onboardingComplete: true,
      },
      token: "tok-hi",
      isAuthenticated: true,
    });

    useNotificationStore.getState().triggerEngineTickLocal("period_cycle");
    useNotificationStore.getState().triggerEngineTickLocal("period_cycle");

    const { notifications, unreadCount } = useNotificationStore.getState();
    expect(notifications).toHaveLength(2);
    expect(notifications[0].id).not.toBe(notifications[1].id);
    expect(notifications[0].notification_type).toBe("cycle_alert");
    expect(notifications[1].notification_type).toBe("cycle_alert");
    expect(notifications[0].title).toMatch(/मासिक धर्म/);
    expect(unreadCount).toBe(2);
  });

  it("does not double-decrement unreadCount when marking an already-read notification", async () => {
    const fetch = vi.fn(async () => Response.json(serverItem({ is_read: true })));
    vi.stubGlobal("fetch", fetch);
    useAuthStore.setState({
      user: {
        id: "user-1",
        name: "Asha",
        email: "asha@example.com",
        role: "user",
        ageGroup: "18+",
        language: "en",
        onboardingComplete: true,
      },
      token: "tok",
      isAuthenticated: true,
    });
    useNotificationStore.setState({
      notifications: [serverItem({ id: "srv-1", is_read: false }), serverItem({ id: "srv-2", is_read: false })],
      unreadCount: 2,
    });

    await useNotificationStore.getState().markAsRead("srv-1");
    await useNotificationStore.getState().markAsRead("srv-1");

    expect(useNotificationStore.getState().unreadCount).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("rolls back markAsRead and deleteNotification when backend request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ detail: "boom" }), { status: 500 })));
    useAuthStore.setState({
      user: {
        id: "user-1",
        name: "Asha",
        email: "asha@example.com",
        role: "user",
        ageGroup: "18+",
        language: "en",
        onboardingComplete: true,
      },
      token: "tok",
      isAuthenticated: true,
    });
    useNotificationStore.setState({
      notifications: [serverItem({ id: "srv-1", is_read: false })],
      unreadCount: 1,
    });

    await useNotificationStore.getState().markAsRead("srv-1");
    expect(useNotificationStore.getState().notifications[0].is_read).toBe(false);
    expect(useNotificationStore.getState().unreadCount).toBe(1);

    await useNotificationStore.getState().deleteNotification("srv-1");
    expect(useNotificationStore.getState().notifications).toHaveLength(1);
    expect(useNotificationStore.getState().unreadCount).toBe(1);
  });

  it("skips backend calls for local fallback notification IDs", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    useAuthStore.setState({
      user: {
        id: "user-1",
        name: "Asha",
        email: "asha@example.com",
        role: "user",
        ageGroup: "18+",
        language: "en",
        onboardingComplete: true,
      },
      token: "tok",
      isAuthenticated: true,
    });
    useNotificationStore.getState().triggerEngineTickLocal("energy");
    const localId = useNotificationStore.getState().notifications[0].id;

    await useNotificationStore.getState().markAsRead(localId);
    await useNotificationStore.getState().deleteNotification(localId);

    expect(fetch).not.toHaveBeenCalled();
    expect(useNotificationStore.getState().notifications).toHaveLength(0);
    expect(useNotificationStore.getState().unreadCount).toBe(0);
  });

  it("syncs lastTickTime when backend reports cooldown active", async () => {
    vi.useFakeTimers();
    const now = new Date("2027-01-01T12:00:00.000Z").getTime();
    vi.setSystemTime(now);
    const remainingSeconds = 3600;
    const fetch = vi.fn(async () =>
      Response.json({
        triggered: false,
        reason: "2-Hour cooldown active",
        next_topic: "ovulation",
        next_trigger_in_seconds: remainingSeconds,
        notification: null,
        interval_hours: 2,
      })
    );
    vi.stubGlobal("fetch", fetch);
    useAuthStore.setState({
      user: {
        id: "user-1",
        name: "Asha",
        email: "asha@example.com",
        role: "user",
        ageGroup: "18+",
        language: "en",
        onboardingComplete: true,
      },
      token: "tok",
      isAuthenticated: true,
    });

    await useNotificationStore.getState().triggerEngineTick();
    expect(useNotificationStore.getState().lastTickTime).toBe(
      now - (NOTIFICATION_INTERVAL_MS - remainingSeconds * 1000)
    );

    // Subsequent automatic tick should be skipped locally while cooldown is active
    await useNotificationStore.getState().triggerEngineTick();
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe("Notification UI components", () => {
  it("renders accessible toast badge without mislabeling module_published", () => {
    useNotificationStore.setState({
      activeToast: serverItem({
        id: "mod-1",
        notification_type: "module_published",
        title: "New Module",
        metadata: { action_url: "/history", cta: "Open" },
      }),
    });

    render(
      <NextIntlClientProvider locale="hi" messages={{}}>
        <NotificationToast />
      </NextIntlClientProvider>
    );

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("नया मॉड्यूल");
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/hi/history");
  });

  it("resets simulating state even if triggerEngineTick rejects", async () => {
    const spy = vi
      .spyOn(useNotificationStore.getState(), "triggerEngineTick")
      .mockRejectedValueOnce(new Error("fail"));
    useNotificationStore.setState({
      browserPermission: "denied",
      fetchNotifications: vi.fn(async () => {}),
    });

    render(
      <NextIntlClientProvider locale="en" messages={{}}>
        <NotificationDropdown isOpen onClose={vi.fn()} />
      </NextIntlClientProvider>
    );

    expect(screen.queryByRole("button", { name: "Enable" })).not.toBeInTheDocument();
    expect(screen.getByText(/Browser notifications are blocked/i)).toBeInTheDocument();

    const simulateBtn = screen.getByRole("button", { name: "Simulate Alert" });
    fireEvent.click(simulateBtn);
    await waitFor(() => expect(simulateBtn).not.toBeDisabled());
    expect(spy).toHaveBeenCalledWith(undefined, true);
  });
});
