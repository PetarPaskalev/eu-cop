// Product analytics (PostHog EU cloud). Only after an explicit "analytics" opt-in in the banner.
import posthog from "posthog-js";
import { readConsent } from "./consent";

let started = false;

export function initAnalytics(key: string) {
  const consent = readConsent();
  if (!consent?.analytics) return;            // no decision or declined: nothing is loaded or stored
  posthog.init(key, { api_host: "https://eu.i.posthog.com", persistence: "localStorage+cookie", autocapture: false });
  started = true;
}

export function track(event: string, props?: Record<string, unknown>) {
  if (started) posthog.capture(event, props);
}

export function stopAnalytics() {
  if (!started) return;
  posthog.opt_out_capturing();
  posthog.reset();
  started = false;
}
