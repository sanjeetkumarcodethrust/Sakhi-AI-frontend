"use client";

import { useAnonymousTimerStore } from "./anonymous-timer-store";
import { useChatStore } from "./chat-store";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const setLocaleCookie = (locale: string) => {
  if (typeof document !== "undefined") {
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  }
};

export type AgeGroup = "unknown" | "10-13" | "14-18" | "18+" | "caregiver";
export type SupportedLanguage =
  | "en"
  | "hi"
  | "bn"
  | "mr"
  | "ta"
  | "te"
  | "kn"
  | "gu"
  | "pa"
  | "or";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  ageGroup: AgeGroup;
  language: SupportedLanguage;
  avatarUrl?: string;
  onboardingComplete: boolean;
  isAnonymous?: boolean;
  recoveryKey?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPanicBlurred: boolean;
  // Actions
  login: (user: User, token: string, refreshToken?: string | null) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  setLoading: (loading: boolean) => void;
  completeOnboarding: (ageGroup: AgeGroup, language: SupportedLanguage, name: string) => void;
  togglePanicBlur: () => void;
  setPanicBlur: (blurred: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      isPanicBlurred: false,

      login: (user, token, refreshToken = null) => {
        useChatStore.getState().clearChat();
        useAnonymousTimerStore.getState().clear();
        setLocaleCookie(user.language);
        set({ user, token, refreshToken, isAuthenticated: true, isLoading: false });
      },

      logout: () => {
        const { token, refreshToken } = useAuthStore.getState();
        useChatStore.getState().clearChat();
        useAnonymousTimerStore.getState().clear();
        set({ user: null, token: null, refreshToken: null, isAuthenticated: false, isLoading: false });
        if (token) {
          const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
          void fetch(base + "/auth/logout", {
            method: "POST", keepalive: true,
            headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : null),
          }).catch(() => console.warn("Server logout could not be confirmed."));
        }
      },

      updateUser: (updates) =>
        set((state) => {
          if (updates.language) {
            setLocaleCookie(updates.language);
          }
          return {
            user: state.user ? { ...state.user, ...updates } : null,
          };
        }),

      setLoading: (loading) => set({ isLoading: loading }),

      completeOnboarding: (ageGroup, language, name) =>
        set((state) => {
          setLocaleCookie(language);
          return {
            user: state.user
              ? { ...state.user, ageGroup, language, name, onboardingComplete: true }
              : null,
          };
        }),

      togglePanicBlur: () =>
        set((state) => ({ isPanicBlurred: !state.isPanicBlurred })),

      setPanicBlur: (blurred) => set({ isPanicBlurred: blurred }),
    }),
    {
      name: "sakhi-auth",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Sync essential auth state to cookies for middleware
if (typeof window !== "undefined") {
  useAuthStore.subscribe((state) => {
    // Self-heal: If authenticated but missing token (corrupted state), force logout
    if (state.isAuthenticated && !state.token) {
      console.warn("Corrupted auth state detected (missing token). Auto-logging out.");
      useAuthStore.getState().logout();
      return;
    }
    
    const minimalState = {
      state: {
        isAuthenticated: state.isAuthenticated,
        user: { 
          onboardingComplete: state.user?.onboardingComplete ?? false,
          isAnonymous: state.user?.isAnonymous ?? false
        }
      }
    };
    document.cookie = `sakhi-auth=${encodeURIComponent(JSON.stringify(minimalState))}; path=/; max-age=31536000; SameSite=Lax`;
  });
  
  // Run once on load to heal any existing corrupted state immediately
  const initialState = useAuthStore.getState();
  if (initialState.isAuthenticated && !initialState.token) {
    initialState.logout();
  }
}
