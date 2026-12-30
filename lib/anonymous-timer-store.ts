"use client";
import { create } from "zustand";

export const DEFAULT_ANONYMOUS_TRIAL_SECONDS = 600;
const initial = { secondsRemaining: 0, isExpired: false, isPaid: false, isPaywallOpen: false, deadline: 0 };

export const useAnonymousTimerStore = create<typeof initial & {
  sync: (access: { paid: boolean; remaining: number }) => void;
  clear: () => void;
  tick: () => void;
  openPaywall: () => void;
  closePaywall: () => void;
}>((set) => ({
  ...initial,
  clear: () => set(initial),
  sync: ({ paid, remaining }) => set({
    isPaid: paid, secondsRemaining: remaining, isExpired: !paid && !remaining,
    deadline: Date.now() + remaining * 1000, ...(paid && { isPaywallOpen: false }),
  }),
  tick: () => set(({ deadline, isPaid }) => {
    if (!deadline || isPaid) return {};
    const secondsRemaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    return { secondsRemaining, isExpired: !secondsRemaining };
  }),
  openPaywall: () => set({ isPaywallOpen: true }),
  closePaywall: () => set({ isPaywallOpen: false }),
}));
