import { healthApi, type AuthResponse } from "./api";
import { ApiError, normalizeUser } from "./api-config";

export async function resolveLogin(session: AuthResponse) {
  const user = normalizeUser(session.user);
  try {
    const profile = await healthApi.getProfile(session.access_token);
    user.ageGroup = profile.age_band === "teen" ? "14-18" : "18+";
    user.onboardingComplete = true;
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 404)) throw error;
    user.onboardingComplete = !!user.isAnonymous;
  }
  return user;
}
