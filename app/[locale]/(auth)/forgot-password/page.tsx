"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { SignatureBrand } from "@/components/layout/SignatureBrand";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export default function Recovery() {
  const locale = useLocale();
  const prefix = locale === "en" ? "" : `/${locale}`;
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const value = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (value) {
      setToken(value);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const value = String(new FormData(e.currentTarget).get("value"));
    try {
      if (token) {
        await authApi.resetPassword(token, value);
        useAuthStore.getState().logout();
        setMessage("Password changed. Sign in with your new password.");
      } else {
        setMessage((await authApi.forgotPassword(value)).message);
      }
      setDone(true);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Please try again.");
    } finally { setBusy(false); }
  }
  return (
    <div className="signature-recovery mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <Link href={prefix || "/"} aria-label="Sakhi home"><SignatureBrand /></Link>
      <div className="signature-recovery-grid mt-6">
        <div className="signature-cover signature-recovery-art" aria-hidden="true" />
        <section className="signature-recovery-panel" aria-labelledby="recovery-title">
          <h1 id="recovery-title">Reset your password</h1>
          {!done && (
            <form className="mt-6 space-y-5" onSubmit={submit}>
              <p className="text-sm text-ink/75">
                {token ? "Choose a new password for your Sakhi account." : "Enter your account email to request a password reset link."}
              </p>
              <Input
                label={token ? "New password (at least 8 characters)" : "Account email"}
                required
                name="value"
                type={token ? "password" : "email"}
                minLength={token ? 8 : undefined}
                maxLength={token ? 128 : 254}
                autoComplete={token ? "new-password" : "email"}
              />
              <Button type="submit" isLoading={busy} fullWidth>
                {token ? "Change password" : "Send reset link"}
              </Button>
            </form>
          )}
          <p className="mt-4 text-sm text-ink/80" role="status">{message}</p>
          <Link className="mt-4 inline-flex text-sm font-semibold text-berry underline underline-offset-4" href={`${prefix}/login`}>
            Back to sign in
          </Link>
        </section>
      </div>
    </div>
  );
}
