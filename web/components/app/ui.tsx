"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

import type { Evidence, Provision, Severity } from "@/lib/contract";
import { LAWS } from "@/lib/laws";
import { cn } from "@/lib/utils";

export const severityStyle: Record<Severity, { dot: string; pill: string; label: string }> = {
  critical: { dot: "bg-violation", pill: "bg-violation text-white", label: "Critical" },
  high: { dot: "bg-[#E0452F]", pill: "bg-violation/8 text-violation", label: "High" },
  medium: { dot: "bg-[#D99A00]", pill: "bg-gold/20 text-gold-ink", label: "Medium" },
  low: { dot: "bg-quiet/50", pill: "bg-quiet/8 text-quiet", label: "Low" },
};

export function SeverityPill({ s }: { s: Severity }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[0.75rem] font-medium", severityStyle[s].pill)}>
      {severityStyle[s].label}
    </span>
  );
}

export function Chip({
  children,
  tone = "plain",
  className,
  title,
}: {
  children: React.ReactNode;
  tone?: "plain" | "eu" | "draft";
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[0.75rem] font-medium tabular-nums",
        tone === "plain" && "border-rule bg-surface text-ink",
        tone === "eu" && "border-eu/20 bg-eu/5 text-eu",
        tone === "draft" && "border-gold bg-gold/15 text-ink",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Shows a short summary; the rest appears only when asked for. */
export function More({ label = "More", children }: { label?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-[0.8rem] font-medium text-eu hover:underline"
      >
        {open ? "Less" : label}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && <div className="mt-2">{children}</div>}
    </div>
  );
}

export function CodeBlock({ ev, flagged = true }: { ev: Evidence; flagged?: boolean }) {
  const lines = ev.snippet.split("\n");
  return (
    <figure className="m-0 overflow-hidden rounded-lg border border-rule bg-surface">
      <figcaption className="flex justify-between border-b border-rule px-3 py-1.5 font-mono text-[0.75rem] text-quiet">
        <span>{ev.file}</span>
        <span>
          {ev.line_start === ev.line_end ? `line ${ev.line_start}` : `lines ${ev.line_start}–${ev.line_end}`}
        </span>
      </figcaption>
      <pre className="overflow-x-auto py-2 font-mono text-[0.78rem] leading-[1.7]">
        {lines.map((l, i) => (
          <div key={i} className={cn(flagged && "bg-violation/[0.03]")}>
            <span className="inline-block w-9 select-none pr-2.5 text-right text-quiet/50">{ev.line_start + i}</span>
            <span className="whitespace-pre">{l}</span>
          </div>
        ))}
      </pre>
    </figure>
  );
}

export function PatchBlock({ patch }: { patch: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-rule bg-surface px-3 py-2 font-mono text-[0.78rem] leading-[1.7]">
      {patch.split("\n").map((l, i) => (
        <div
          key={i}
          className={cn(
            "whitespace-pre",
            l.startsWith("+") && "bg-ok/6 text-ok",
            l.startsWith("-") && "bg-violation/5 text-violation"
          )}
        >
          {l}
        </div>
      ))}
    </pre>
  );
}

export function LawQuote({ p }: { p: Provision }) {
  const law = LAWS[p.law_id];
  return (
    <div className="rounded-lg border border-rule bg-surface-2 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="law-quote text-[1rem] font-semibold">
          {law?.short ?? p.law_id} {p.article}
        </span>
        {p.status === "draft" && <Chip tone="draft">Draft, not in force</Chip>}
        {p.status === "repealed" && <Chip>Repealed</Chip>}
        {p.layer === "national" && <Chip>National</Chip>}
      </div>
      <blockquote lang={law?.lang} className="law-quote mt-2 line-clamp-3 text-[0.92rem] leading-[1.6] text-ink">
        &ldquo;{p.quote}&rdquo;
      </blockquote>
      <div className="mt-2">
        <More label="Full text">
          <blockquote lang={law?.lang} className="law-quote text-[0.92rem] leading-[1.6]">
            &ldquo;{p.quote}&rdquo;
          </blockquote>
          {p.quote_en && (
            <p className="mt-2 text-[0.85rem] leading-relaxed text-quiet">
              <span className="font-medium text-ink">English: </span>
              {p.quote_en}
            </p>
          )}
          <a href={p.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[0.8rem] text-eu underline-offset-2 hover:underline">
            Open the official text
          </a>
        </More>
      </div>
    </div>
  );
}

export function PageHeader({ title, back, children }: { title: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-surface px-6 py-4">
      <h1 className="text-[1.25rem] font-semibold tracking-[-0.02em]">
        {back && (
          <>
            <Link href={back.href} className="font-normal text-quiet hover:text-ink">
              {back.label}
            </Link>
            <span aria-hidden className="mx-2 font-normal text-rule">/</span>
          </>
        )}
        {title}
      </h1>
      {children}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="p-6 text-[0.9rem] text-quiet" aria-live="polite">
      {label}
    </p>
  );
}

export function ErrorNote({ error }: { error: Error }) {
  return (
    <p className="m-6 rounded-lg border border-violation/30 bg-violation/5 px-4 py-3 text-[0.9rem] text-violation">
      {error.message}. Check that the engine is running at NEXT_PUBLIC_ENGINE_URL, then reload.
    </p>
  );
}

/** Asks the agent panel a question from anywhere in the app. */
export function askAgent(question: string) {
  window.dispatchEvent(new CustomEvent("eucop:ask", { detail: question }));
}
