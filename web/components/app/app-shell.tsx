"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FlaskConical, FolderSearch, Activity } from "lucide-react";

import { AgentPanel } from "@/components/app/agent-panel";
import { Mark, Wordmark } from "@/components/site/mark";
import { USE_MOCKS } from "@/lib/config";
import { DISCLAIMER } from "@/lib/contract";
import { cn } from "@/lib/utils";
import { ThemeSwitch } from "@/components/theme-switch";

const nav = [
  { href: "/audits", label: "Audits", icon: FolderSearch },
  { href: "/evals", label: "Experiments", icon: FlaskConical },
  { href: "/evals/traces", label: "Traces", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const [agentOpen, setAgentOpen] = useState(false);
  const [question, setQuestion] = useState<{ text: string; n: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAgentOpen((o) => !o);
      }
      if (e.key === "Escape") setAgentOpen(false);
    };
    const onAsk = (e: Event) => {
      setQuestion((q) => ({ text: (e as CustomEvent<string>).detail, n: (q?.n ?? 0) + 1 }));
      setAgentOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("eucop:ask", onAsk);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("eucop:ask", onAsk);
    };
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-paper text-ink">
      <nav className="hidden w-56 shrink-0 flex-col border-r border-rule bg-surface md:flex" aria-label="App">
        <Link href="/" className="flex h-14 items-center border-b border-rule px-4">
          <Wordmark />
        </Link>
        <Suspense fallback={<NavList pathname="" />}>
          <NavWithPath />
        </Suspense>
        <p className="border-t border-rule p-4 text-[0.75rem] leading-relaxed text-quiet">{DISCLAIMER}</p>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {USE_MOCKS && (
          <p className="shrink-0 border-b border-gold/60 bg-gold/12 px-4 py-1.5 text-center text-[0.8rem]">
            Sample data. The engine isn&rsquo;t connected, so nothing here is a real result.
          </p>
        )}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-rule bg-surface px-4 md:justify-end">
          <Link href="/" className="md:hidden" aria-label="EU Cop home">
            <Mark className="h-7" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitch className="hidden sm:inline-flex" />
            <button
              onClick={() => setAgentOpen((o) => !o)}
              aria-expanded={agentOpen}
              className="inline-flex items-center gap-2 rounded-lg border border-rule px-3 py-1.5 text-[0.9rem] hover:border-eu/40"
            >
              <Mark className="h-4" /> Ask EU Cop
              <kbd className="rounded border border-rule px-1.5 text-[0.72rem] text-quiet">⌘K</kbd>
            </button>
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
          {agentOpen && (
            <div className="fixed inset-0 z-50 sm:static sm:z-auto">
              <Suspense fallback={null}>
                <AgentWithPath question={question} onClose={() => setAgentOpen(false)} />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NavWithPath() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string }) {
  const active = (href: string) =>
    href === "/evals" ? pathname === "/evals" || /^\/evals\/(compare|datasets|review)/.test(pathname) : pathname.startsWith(href);
  return (
    <ul className="flex-1 space-y-0.5 p-2">
      {nav.map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.92rem]",
              active(href) ? "bg-eu/6 font-medium text-eu" : "text-quiet hover:bg-paper hover:text-ink"
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AgentWithPath(props: Omit<React.ComponentProps<typeof AgentPanel>, "auditId">) {
  // Sample mode always has an audit to talk about; with the engine, the agent needs an open audit.
  const auditId = usePathname().match(/^\/audits\/([^/]+)/)?.[1] ?? (USE_MOCKS ? "aud_7Q2k" : null);
  return <AgentPanel auditId={auditId} {...props} />;
}
