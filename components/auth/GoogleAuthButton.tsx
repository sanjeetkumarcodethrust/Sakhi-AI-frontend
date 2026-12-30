"use client";

import { useRef, useState } from "react";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { authApi } from "@/lib/api";
import { resolveLogin } from "@/lib/resolve-login";
import { useAuthStore } from "@/lib/auth-store";

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(target: HTMLElement, options: Record<string, string>): void;
};

export function GoogleAuthButton({ mode, onSuccess, onError, className }: {
  mode?: "signin" | "signup";
  onSuccess?: () => void;
  onError?: (message: string) => void;
  className?: string;
}) {
  const target = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return null;

  function fail(message: string) {
    setError(message);
    onError?.(message);
  }
  function render() {
    const identity = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id;
    if (!identity || !target.current || !clientId) return fail("Google sign-in unavailable.");
    identity.initialize({ client_id: clientId, callback: async ({ credential }) => {
      try {
        const session = await authApi.loginWithGoogle({ credential });
        const user = await resolveLogin(session);
        useAuthStore.getState().login(user, session.access_token, session.refresh_token);
        if (onSuccess) onSuccess();
        else router.push(user.onboardingComplete ? "/dashboard" : "/onboarding");
      } catch (err) {
        fail(err instanceof Error ? err.message : "Unable to sign in.");
      }
    } });
    identity.renderButton(target.current, { theme: "outline", size: "large", text: mode === "signup" ? "signup_with" : "continue_with" });
  }
  return <div className={className}>
    <Script src="https://accounts.google.com/gsi/client" onReady={render} onError={() => fail("Google sign-in unavailable.")} />
    <div ref={target} />
    {error && <p role="alert">{error}</p>}
  </div>;
}
