"use client";
import { useEffect, useState } from "react";
import { request } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useAnonymousTimerStore } from "@/lib/anonymous-timer-store";
import { useAnonymousModalStore } from "@/lib/anonymous-modal-store";

type Plan = { id: string; name: string; price: number; currency: string; interval: string };

export function AnonymousPaywallModal() {
  const { token, user } = useAuthStore();
  const { isPaywallOpen, closePaywall, isExpired } = useAnonymousTimerStore();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!isPaywallOpen) return;
    setError("");
    setPlans([]);
    request<Plan[]>("/subscriptions/plans").then(items => {
      setPlans(items);
      if (!items.length) setError("Paid plans are currently unavailable.");
    }).catch(() => setError("Unable to load paid plans."));
  }, [isPaywallOpen]);
  if (!isPaywallOpen || !token || !user?.isAnonymous) return null;

  async function checkout(plan: Plan) {
    if (!token) return;
    setBusy(true);
    try {
      const result = await request<{ checkout_url: string }>("/subscriptions/checkout", {
        method: "POST", token, body: { plan_id: plan.id },
      });
      const url = new URL(result.checkout_url);
      if (url.origin !== "https://checkout.stripe.com") throw new Error();
      window.location.assign(url.href);
    } catch {
      setError("Checkout could not start. Please try again.");
      setBusy(false);
    }
  }

  return <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4">
    <section role="dialog" aria-modal="true" aria-label="Anonymous plans" className="w-full max-w-md space-y-5 rounded-3xl bg-white p-7 text-ink shadow-xl">
      <button className="float-right" onClick={closePaywall} aria-label="Close">✕</button>
      <h2 className="font-display text-2xl font-bold">{isExpired ? "Your trial has ended" : "Anonymous plans"}</h2>
      <p className="text-sm">Continue with a free account or subscribe. Stripe handles payments and may collect billing information.</p>
      {plans.map(plan => <button key={plan.id} disabled={busy} onClick={() => checkout(plan)}
        className="block w-full rounded-xl bg-berry p-4 font-semibold text-white disabled:opacity-60">
        {plan.name} · {new Intl.NumberFormat(undefined, { style: "currency", currency: plan.currency }).format(plan.price)} / {plan.interval}
      </button>)}
      {error && <p role="alert">{error}</p>}
      <button className="font-semibold text-berry underline" onClick={() => {
        closePaywall();
        useAnonymousModalStore.getState().openModal("convert");
      }}>Link a free account and keep your data</button>
    </section>
  </div>;
}
