"use client";

import posthog from "posthog-js";
import type { ConsentState } from "./consent";

let started = false;

/**
 * Starts PostHog (EU cloud) only after the visitor opted in to analytics.
 * Called by ConsentBanner on load and whenever the choice changes.
 */
export function syncAnalytics(consent: ConsentState) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  if (consent.analytics && !started) {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
      persistence: "localStorage+cookie",
      capture_pageview: true,
      autocapture: false,
      mask_all_text: true,
      disable_session_recording: true,
    });
    started = true;
    return;
  }

  if (!consent.analytics && started) {
    posthog.opt_out_capturing();
    posthog.reset();
    started = false;
  }
}

export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (!started) return; // no consent, no events
  posthog.capture(event, props);
}
