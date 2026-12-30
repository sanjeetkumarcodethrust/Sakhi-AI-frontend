"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";

export default function Recovery() {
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
  return <main className="mx-auto max-w-md px-5 py-16">
    <form className="space-y-6 rounded-3xl border border-peach bg-white p-7 shadow-sm" onSubmit={submit}>
      <h1 className="font-display text-2xl font-bold text-ink">Reset your password</h1>
      {!done && <><label className="block font-semibold">{token ? "New password (at least 8 characters)" : "Account email"}
        <input className="mt-2 w-full rounded-xl border p-3" required name="value" type={token ? "password" : "email"}
          minLength={token ? 8 : undefined} maxLength={token ? 128 : 254} autoComplete={token ? "new-password" : "email"} />
      </label>
      <button disabled={busy} className="w-full rounded-xl bg-berry p-3 text-white">{token ? "Change password" : "Send reset link"}</button></>}
      <p role="status">{message}</p>
      <Link className="text-berry underline" href="/login">Back to sign in</Link>
    </form>
  </main>;
}
