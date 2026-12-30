import type { AgeGroup, SupportedLanguage, User } from "./auth-store";

export function isDemoMode(): boolean {
  return false;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function normalizeUser(raw: unknown, fallbackEmail = ""): User {
  const u = (raw ?? {}) as Partial<User> & Record<string, unknown>;
  const isAnon = Boolean(u.is_anonymous ?? u.isAnonymous);
  const recoveryKey = (u.recovery_key ?? u.recoveryKey) as string | undefined;
  const languages: Record<string, SupportedLanguage> = {
    english: "en", hindi: "hi", bengali: "bn", marathi: "mr", tamil: "ta", telugu: "te",
    kannada: "kn", gujarati: "gu", punjabi: "pa", odia: "or",
  };
  const language = String(u.preferred_language ?? u.language ?? "en").toLowerCase();
  return {
    id: u.id ?? `user-${Date.now()}`,
    name: u.name ?? (isAnon ? "Anonymous Sakhi" : ""),
    email: u.email ?? fallbackEmail,
    role: u.role ?? "user",
    ageGroup: (u.ageGroup as AgeGroup) ?? "unknown",
    language: languages[language] ?? Object.values(languages).find(code => code === language) ?? "en",
    avatarUrl: u.avatarUrl,
    onboardingComplete: u.onboardingComplete ?? isAnon,
    isAnonymous: isAnon,
    recoveryKey: recoveryKey,
  };
}

export function demoDelay(ms = 800): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function safeRedirect(value?: string | null) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}
