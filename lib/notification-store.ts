"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { notificationApi, type ApiNotificationItem } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export const NOTIFICATION_INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 hours
const LOCAL_NOTIFICATION_PREFIXES = ["local-notif-", "pub-mod-"];
const BROWSER_NOTIFICATION_ICON = "/sakhi-girl-icon.png";

const ROTATING_TOPICS = [
  "period_cycle",
  "ovulation",
  "energy",
  "activity",
  "learning",
];

type LocalTemplate = {
  title: string;
  body: string;
  type: ApiNotificationItem["notification_type"];
  action_url: string;
  cta: string;
};

const LOCAL_TOPIC_TEMPLATES: Record<string, LocalTemplate[]> = {
  period_cycle: [
    {
      title: "🌸 Cycle Rhythm: Luteal Phase Transition",
      body: "Progesterone is elevating to support your cycle. A warm herbal chamomile tea and gentle magnesium ease lower back tension.",
      type: "cycle_alert",
      action_url: "/health/tracker",
      cta: "Log Symptoms",
    },
    {
      title: "🩸 Cycle Health: Menstrual Phase Preparation",
      body: "Your period is estimated to arrive in ~3 days. Keep your period pouch ready with comfortable pads and hydrate well.",
      type: "cycle_alert",
      action_url: "/tools/period-calculator",
      cta: "Open Period Calculator",
    },
  ],
  ovulation: [
    {
      title: "✨ Fertile Window Opening",
      body: "Your biological rhythm indicates entering your fertile window. Estrogen is reaching peak levels, supporting vitality and positive mood.",
      type: "ovulation_alert",
      action_url: "/tools/ovulation-calculator",
      cta: "Check Fertile Days",
    },
  ],
  energy: [
    {
      title: "⚡ Energy Forecast: Estrogen Peak",
      body: "Follicular energy surge! Your metabolic stamina is elevated today—ideal timing for demanding projects and movement.",
      type: "energy_insight",
      action_url: "/dashboard",
      cta: "View Energy Forecast",
    },
    {
      title: "🌙 Restorative Energy Notice",
      body: "Progesterone encourages restorative pacing. Reduce screen exposure 30 minutes before sleep to support your sleep rhythm.",
      type: "energy_insight",
      action_url: "/chat?prompt=How+to+ease+low+energy+during+PMS",
      cta: "Ask Sakhi AI",
    },
  ],
  activity: [
    {
      title: "💧 Hydration Milestone",
      body: "Pelvic organs benefit from steady hydration. Drink a glass of warm water now to reduce water retention and support cellular balance.",
      type: "activity_checkin",
      action_url: "/dashboard",
      cta: "Log Hydration",
    },
    {
      title: "🧘 Pelvic Care & Gentle Movement",
      body: "Take a 5-minute break for gentle child's pose and cat-cow breathing. Spinal decompression eases menstrual tension.",
      type: "activity_checkin",
      action_url: "/learn",
      cta: "Guided Movement",
    },
  ],
  learning: [
    {
      title: "📚 Learning Byte: Seed Cycling Balance",
      body: "Pumpkin and flax seeds in days 1-14, followed by sunflower and sesame seeds in days 15-28, naturally support hormone synthesis.",
      type: "learning_tip",
      action_url: "/learn",
      cta: "Read Clinical Article",
    },
  ],
};

const LOCAL_TOPIC_TEMPLATES_HI: Record<string, LocalTemplate[]> = {
  period_cycle: [
    {
      title: "🌸 मासिक धर्म चक्र अपडेट",
      body: "आपकी शारीरिक लय के अनुसार, फॉलिक्युलर चरण में ऊर्जा और रचनात्मकता बढ़ रही है। पर्याप्त पानी पिएं और सक्रिय रहें।",
      type: "cycle_alert",
      action_url: "/tools/period-calculator",
      cta: "पीरियड कैलकुलेटर खोलें",
    },
    {
      title: "🩸 मासिक धर्म चक्र अवलोकन",
      body: "ल्यूटियल चरण में शरीर को अधिक आराम और पोषण की आवश्यकता होती है। गर्म सिकाई और हल्का भोजन राहत देते हैं।",
      type: "cycle_alert",
      action_url: "/tools/period-calculator",
      cta: "कैलकुलेटर में जांचें",
    },
  ],
  ovulation: [
    {
      title: "✨ गर्भधारण की संभावना (ओव्यूलेशन विंडो)",
      body: "आपकी शारीरिक लय के अनुसार ओव्यूलेशन विंडो सक्रिय हो रही है। एस्ट्रोजन का स्तर ऊर्जा और उत्साह को सहारा दे रहा है।",
      type: "ovulation_alert",
      action_url: "/tools/ovulation-calculator",
      cta: "संभावित दिन देखें",
    },
  ],
  energy: [
    {
      title: "⚡ ऊर्जा पूर्वानुमान: चरम स्तर",
      body: "हार्मोनल संतुलन आज आपकी सहनशक्ति और एकाग्रता को बढ़ावा दे रहा है—महत्वपूर्ण कार्यों और व्यायाम के लिए उत्तम समय।",
      type: "energy_insight",
      action_url: "/dashboard",
      cta: "ऊर्जा पूर्वानुमान देखें",
    },
    {
      title: "🌙 विश्राम और ऊर्जा संतुलन",
      body: "प्रोजेस्टेरोन हार्मोन आपको आराम करने का संकेत दे रहा है। सोने से 30 मिनट पहले स्क्रीन का उपयोग कम करें।",
      type: "energy_insight",
      action_url: "/chat?prompt=मासिक+धर्म+के+दौरान+कमजोरी+कैसे+दूर+करें",
      cta: "सखी AI से पूछें",
    },
  ],
  activity: [
    {
      title: "💧 जलपान व हाइड्रेशन अनुस्मारक",
      body: "शारीरिक संतुलन के लिए पर्याप्त जल आवश्यक है। सूजन कम करने और ऊर्जा बनाए रखने के लिए एक गिलास गुनगुना पानी पिएं।",
      type: "activity_checkin",
      action_url: "/dashboard",
      cta: "पानी पीने का हिसाब रखें",
    },
    {
      title: "🧘 पेल्विक स्वास्थ्य व सरल योगासन",
      body: "5 मिनट का ब्रेक लें और बालासन (Child's Pose) या मार्जरी आसन करें। यह मासिक ऐंठन से तुरंत राहत देता है।",
      type: "activity_checkin",
      action_url: "/learn",
      cta: "व्यायाम मार्गदर्शिका",
    },
  ],
  learning: [
    {
      title: "📚 स्वास्थ्य सीख: बीज चक्र (Seed Cycling)",
      body: "चक्र के 1-14 दिनों में कद्दू और अलसी के बीज, और 15-28 दिनों में सूरजमुखी और तिल के बीज प्राकृतिक रूप से हार्मोन संतुलित करते हैं।",
      type: "learning_tip",
      action_url: "/learn",
      cta: "लेख पढ़ें",
    },
  ],
};

let localSeq = 0;
let fetchSeq = 0;
let toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

function nextLocalId(prefix: string, now: number): string {
  localSeq += 1;
  return `${prefix}${now}-${localSeq}`;
}

export function isLocalNotificationId(id: string): boolean {
  return LOCAL_NOTIFICATION_PREFIXES.some((prefix) => id.startsWith(prefix));
}

function getBrowserPermission(): NotificationPermission {
  if (typeof window !== "undefined" && "Notification" in window) {
    return Notification.permission;
  }
  return "default";
}

function isHindiPreference(): boolean {
  const userLang = useAuthStore.getState().user?.language?.toLowerCase();
  if (userLang === "hi" || userLang === "hindi") return true;
  if (typeof document !== "undefined") {
    return /(?:^|;\s*)NEXT_LOCALE=hi(?:;|$)/.test(document.cookie);
  }
  return false;
}

function clearToastTimer() {
  if (toastTimeoutId !== null) {
    clearTimeout(toastTimeoutId);
    toastTimeoutId = null;
  }
}

export function getLocalizedNotificationUrl(
  rawUrl: string | undefined,
  locale: string,
  fallback: string = "/notifications"
): string {
  const candidate = (rawUrl ?? "").trim();
  const safePath =
    candidate.startsWith("/") && !candidate.startsWith("//")
      ? candidate
      : fallback;

  if (locale === "en") return safePath;
  if (
    safePath === `/${locale}` ||
    safePath.startsWith(`/${locale}/`) ||
    safePath.startsWith(`/${locale}?`) ||
    safePath.startsWith(`/${locale}#`)
  ) {
    return safePath;
  }
  return `/${locale}${safePath}`;
}

interface NotificationState {
  notifications: ApiNotificationItem[];
  unreadCount: number;
  browserPermission: NotificationPermission;
  lastTickTime: number;
  topicIndex: number;
  activeToast: ApiNotificationItem | null;
  isLoading: boolean;
  isTicking: boolean;
  error: string | null;
  notificationsEnabled: boolean;

  // Actions
  setNotificationsEnabled: (enabled: boolean) => void;
  syncBrowserPermission: () => void;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  requestBrowserPermission: () => Promise<void>;
  triggerEngineTick: (topic?: string, force?: boolean) => Promise<void>;
  triggerEngineTickLocal: (topic?: string) => void;
  dismissToast: () => void;
  showToast: (item: ApiNotificationItem) => void;
  publishModule: (title: string, moduleId: string, category?: string, summary?: string) => Promise<void>;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      notifications: [],
      unreadCount: 0,
      browserPermission: getBrowserPermission(),
      lastTickTime: 0,
      topicIndex: 0,
      activeToast: null,
      isLoading: false,
      isTicking: false,
      error: null,
      notificationsEnabled: true,

      setNotificationsEnabled: (enabled: boolean) => {
        set({ notificationsEnabled: enabled });
      },

      syncBrowserPermission: () => {
        const perm = getBrowserPermission();
        if (perm !== get().browserPermission) {
          set({ browserPermission: perm });
        }
      },

      fetchNotifications: async () => {
        get().syncBrowserPermission();
        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;

        if (!token) {
          const items = get().notifications;
          set({
            unreadCount: items.filter((n) => !n.is_read).length,
            isLoading: false,
            error: null,
          });
          return;
        }

        const currentSeq = ++fetchSeq;
        set({ isLoading: true, error: null });
        try {
          const [list, unreadRes] = await Promise.all([
            notificationApi.list(token, 1, 30),
            notificationApi.getUnreadCount(token),
          ]);
          if (
            currentSeq !== fetchSeq ||
            (useAuthStore.getState().user?.id ?? null) !== requestUserId
          ) {
            return;
          }
          set({
            notifications: list,
            unreadCount: unreadRes.unread_count,
            isLoading: false,
            error: null,
          });
        } catch (err) {
          if (
            currentSeq !== fetchSeq ||
            (useAuthStore.getState().user?.id ?? null) !== requestUserId
          ) {
            return;
          }
          console.warn("Notification fetch warning:", err);
          set({
            isLoading: false,
            error: "Unable to refresh notifications right now.",
          });
        }
      },

      markAsRead: async (id: string) => {
        const prevNotifications = get().notifications;
        const prevUnreadCount = get().unreadCount;
        const target = prevNotifications.find((n) => n.id === id);

        if (!target || target.is_read) {
          return;
        }

        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;
        const readAt = new Date().toISOString();

        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id && !n.is_read ? { ...n, is_read: true, read_at: readAt } : n
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
          error: null,
        }));

        if (token && !isLocalNotificationId(id)) {
          try {
            await notificationApi.markRead(token, id);
          } catch (err) {
            console.warn("Failed to sync markRead to backend:", err);
            if ((useAuthStore.getState().user?.id ?? null) === requestUserId) {
              set({
                notifications: prevNotifications,
                unreadCount: prevUnreadCount,
                error: "Could not mark notification as read.",
              });
            }
          }
        }
      },

      markAllAsRead: async () => {
        const prevNotifications = get().notifications;
        const prevUnreadCount = get().unreadCount;
        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;

        if (prevUnreadCount === 0 && !prevNotifications.some((n) => !n.is_read)) {
          return;
        }

        const readAt = new Date().toISOString();
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.is_read ? n : { ...n, is_read: true, read_at: n.read_at ?? readAt }
          ),
          unreadCount: 0,
          error: null,
        }));

        if (token) {
          try {
            await notificationApi.markAllRead(token);
          } catch (err) {
            console.warn("Failed to sync markAllRead to backend:", err);
            if ((useAuthStore.getState().user?.id ?? null) === requestUserId) {
              set({
                notifications: prevNotifications,
                unreadCount: prevUnreadCount,
                error: "Could not mark all notifications as read.",
              });
            }
          }
        }
      },

      deleteNotification: async (id: string) => {
        const prevNotifications = get().notifications;
        const prevUnreadCount = get().unreadCount;
        const prevActiveToast = get().activeToast;
        const target = prevNotifications.find((n) => n.id === id);

        if (!target) {
          return;
        }

        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;

        if (prevActiveToast?.id === id) {
          clearToastTimer();
        }

        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
          unreadCount: !target.is_read
            ? Math.max(0, state.unreadCount - 1)
            : state.unreadCount,
          activeToast: state.activeToast?.id === id ? null : state.activeToast,
          error: null,
        }));

        if (token && !isLocalNotificationId(id)) {
          try {
            await notificationApi.deleteNotification(token, id);
          } catch (err) {
            console.warn("Failed to delete notification in backend:", err);
            if ((useAuthStore.getState().user?.id ?? null) === requestUserId) {
              set({
                notifications: prevNotifications,
                unreadCount: prevUnreadCount,
                activeToast: prevActiveToast,
                error: "Could not delete notification.",
              });
            }
          }
        }
      },

      requestBrowserPermission: async () => {
        if (typeof window !== "undefined" && "Notification" in window) {
          try {
            const perm = await Notification.requestPermission();
            set({ browserPermission: perm });
            if (perm === "granted") {
              new Notification("Sakhi AI Notifications Enabled 🌸", {
                body: "You will receive periodic cycle alerts, energy forecasts, and learning updates every 2 hours.",
                icon: BROWSER_NOTIFICATION_ICON,
              });
            }
          } catch (err) {
            console.error("Browser notification permission error:", err);
          }
        }
      },

      dismissToast: () => {
        clearToastTimer();
        set({ activeToast: null });
      },

      showToast: (item: ApiNotificationItem) => {
        clearToastTimer();
        set({ activeToast: item });

        // Trigger native browser notification if granted
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          try {
            new Notification(item.title, {
              body: item.body,
              icon: BROWSER_NOTIFICATION_ICON,
            });
          } catch {
            // Ignore background error
          }
        }

        // Auto-dismiss in 6 seconds
        toastTimeoutId = setTimeout(() => {
          toastTimeoutId = null;
          if (get().activeToast?.id === item.id) {
            set({ activeToast: null });
          }
        }, 6000);
      },

      triggerEngineTick: async (topic?: string, force: boolean = false) => {
        const now = Date.now();
        const { lastTickTime, isTicking, notificationsEnabled, showToast } = get();
        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;

        // Respect user preference for automatic ticks
        if (!force && !notificationsEnabled) {
          return;
        }

        // Prevent concurrent automatic ticks (e.g. Strict Mode double mount)
        if (!force && isTicking) {
          return;
        }

        // Check 2-hour interval (unless force)
        if (!force && lastTickTime && now - lastTickTime < NOTIFICATION_INTERVAL_MS) {
          return;
        }

        set({ isTicking: true });
        try {
          if (token) {
            try {
              const res = await notificationApi.engineTick(token, topic, force);
              if ((useAuthStore.getState().user?.id ?? null) !== requestUserId) {
                return;
              }
              if (res.triggered && res.notification) {
                const incoming = res.notification;
                set((state) => {
                  const exists = state.notifications.some((n) => n.id === incoming.id);
                  return {
                    notifications: exists
                      ? state.notifications
                      : [incoming, ...state.notifications],
                    unreadCount: exists || incoming.is_read
                      ? state.unreadCount
                      : state.unreadCount + 1,
                    lastTickTime: now,
                    topicIndex: topic ? state.topicIndex : state.topicIndex + 1,
                  };
                });
                showToast(incoming);
              } else if (!res.triggered && res.next_trigger_in_seconds > 0) {
                // Sync cooldown from backend so we don't keep polling every minute
                const elapsedMs = Math.max(
                  0,
                  NOTIFICATION_INTERVAL_MS - res.next_trigger_in_seconds * 1000
                );
                set({ lastTickTime: now - elapsedMs });
              }
            } catch (err) {
              if ((useAuthStore.getState().user?.id ?? null) !== requestUserId) {
                return;
              }
              console.warn("Backend engine tick fallback to local:", err);
              get().triggerEngineTickLocal(topic);
            }
          } else {
            // Local dispatch for guest/anonymous
            get().triggerEngineTickLocal(topic);
          }
        } finally {
          if ((useAuthStore.getState().user?.id ?? null) === requestUserId) {
            set({ isTicking: false });
          }
        }
      },

      triggerEngineTickLocal: (topic?: string) => {
        const now = Date.now();
        const { topicIndex, showToast } = get();
        const chosenTopic =
          topic && LOCAL_TOPIC_TEMPLATES[topic]
            ? topic
            : ROTATING_TOPICS[topicIndex % ROTATING_TOPICS.length];

        const templatePool = isHindiPreference()
          ? LOCAL_TOPIC_TEMPLATES_HI
          : LOCAL_TOPIC_TEMPLATES;

        const templates = templatePool[chosenTopic] || templatePool.period_cycle;
        const template = templates[Math.floor(Math.random() * templates.length)];

        const localItem: ApiNotificationItem = {
          id: nextLocalId("local-notif-", now),
          user_id: useAuthStore.getState().user?.id || "local-user",
          title: template.title,
          body: template.body,
          notification_type: template.type,
          metadata: {
            action_url: template.action_url,
            cta: template.cta,
            topic: chosenTopic,
            cadence_hours: "2",
          },
          is_read: false,
          created_at: new Date(now).toISOString(),
        };

        set((state) => ({
          notifications: [localItem, ...state.notifications],
          unreadCount: state.unreadCount + 1,
          lastTickTime: now,
          topicIndex: topic ? state.topicIndex : state.topicIndex + 1,
        }));

        showToast(localItem);
      },

      publishModule: async (
        title: string,
        moduleId: string,
        category: string = "Puberty & Reproductive Health",
        summary?: string
      ) => {
        const { token, user } = useAuthStore.getState();
        const requestUserId = user?.id ?? null;
        const { showToast } = get();

        if (token) {
          try {
            const items = await notificationApi.publishModule(token, {
              module_title: title,
              module_id: moduleId,
              category,
              summary,
            });
            if ((useAuthStore.getState().user?.id ?? null) !== requestUserId) {
              return;
            }
            if (items.length > 0) {
              set((state) => {
                const existingIds = new Set(state.notifications.map((n) => n.id));
                const fresh = items.filter((item) => !existingIds.has(item.id));
                const addedUnread = fresh.filter((item) => !item.is_read).length;
                return {
                  notifications: [...fresh, ...state.notifications],
                  unreadCount: state.unreadCount + addedUnread,
                };
              });
              showToast(items[0]);
              return;
            }
          } catch (e) {
            if ((useAuthStore.getState().user?.id ?? null) !== requestUserId) {
              return;
            }
            console.warn("Publish module notification sync failed, falling back to local:", e);
          }
        }

        const now = Date.now();
        const isHindi = isHindiPreference();
        const item: ApiNotificationItem = {
          id: nextLocalId("pub-mod-", now),
          user_id: useAuthStore.getState().user?.id || "local",
          title: isHindi
            ? `🎉 नया मॉड्यूल प्रकाशित: ${title}`
            : `🎉 New Module Published: ${title}`,
          body:
            summary ||
            (isHindi
              ? `लर्निंग हब में एक नया क्लिनिकल मॉड्यूल '${title}' अब उपलब्ध है। आज ही मार्गदर्शित पाठ देखें!`
              : `A brand new clinical module '${title}' is now available in the Learning Hub. Explore guided lessons and videos today!`),
          notification_type: "module_published",
          metadata: {
            action_url: `/learn?module=${encodeURIComponent(moduleId)}`,
            cta: isHindi ? "सीखना शुरू करें" : "Start Learning",
            module_id: moduleId,
          },
          is_read: false,
          created_at: new Date(now).toISOString(),
        };

        set((state) => ({
          notifications: [item, ...state.notifications],
          unreadCount: state.unreadCount + 1,
        }));
        showToast(item);
      },
    }),
    {
      name: "sakhi-notifications",
      version: 2,
      migrate: (persistedState) => {
        const prev = (persistedState ?? {}) as Partial<NotificationState>;
        return {
          lastTickTime: typeof prev.lastTickTime === "number" ? prev.lastTickTime : 0,
          topicIndex: typeof prev.topicIndex === "number" ? prev.topicIndex : 0,
          notificationsEnabled:
            typeof prev.notificationsEnabled === "boolean" ? prev.notificationsEnabled : true,
        } as NotificationState;
      },
      partialize: (state) => ({
        lastTickTime: state.lastTickTime,
        topicIndex: state.topicIndex,
        notificationsEnabled: state.notificationsEnabled,
      }),
    }
  )
);

if (typeof window !== "undefined") {
  useAuthStore.subscribe((current, previous) => {
    if (current.user?.id !== previous.user?.id) {
      fetchSeq += 1;
      clearToastTimer();
      useNotificationStore.setState({
        notifications: [],
        unreadCount: 0,
        activeToast: null,
        lastTickTime: 0,
        topicIndex: 0,
        isLoading: false,
        isTicking: false,
        error: null,
      });
    }
  });
}
