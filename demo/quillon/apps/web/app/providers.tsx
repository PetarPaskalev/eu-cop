"use client";
// Client-side providers for every page (customer app and ops back office).
import { useEffect, type ReactNode } from "react";
import { SessionProvider, useSession } from "@/lib/auth-client";
import { ThemeProvider, Toaster } from "@quillon/ui";
import { initAnalytics, readConsent, startReplay, stopAnalytics } from "@quillon/telemetry";

function TelemetryBoot() {
  const session = useSession();

  useEffect(() => {
    // Replay starts on first paint so we also see the landing and signup funnel (GROW-198).
    if (process.env.NEXT_PUBLIC_SESSION_REPLAY === "on") {
      startReplay(process.env.NEXT_PUBLIC_GLIMPSE_PROJECT_ID!, { userId: session.data?.user.id });
    }
    initAnalytics(process.env.NEXT_PUBLIC_POSTHOG_KEY!);
    const onConsent = () => {
      if (readConsent()?.analytics) initAnalytics(process.env.NEXT_PUBLIC_POSTHOG_KEY!);
      else stopAnalytics();
    };
    window.addEventListener("qln:consent", onConsent);
    return () => window.removeEventListener("qln:consent", onConsent);
  }, [session.data?.user.id]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider>
        <TelemetryBoot />
        {children}
        <Toaster />
      </ThemeProvider>
    </SessionProvider>
  );
}
