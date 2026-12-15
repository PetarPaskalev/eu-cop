"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, Check, CircleHelp, FileCode2, ListChecks, Scale, X } from "lucide-react";
import { useSWRConfig } from "swr";

import { Mark } from "@/components/site/mark";
import { chatUrl, exportUrl, patchProfile, useAudit, type ExportFile } from "@/lib/api";
import { USE_MOCKS, isLive } from "@/lib/config";
import type { ClarifyCard, Override } from "@/lib/contract";
import { cn } from "@/lib/utils";

/** What the agent can propose. It never acts on its own: each one waits for Approve. */
type ActionData =
  | { kind: "override_profile"; title: string; fields: Record<string, string>; payload: { overrides: Override[] } }
  | { kind: "export"; title: string; fields: Record<string, string>; payload: { file: ExportFile } };

type AgentMessage = UIMessage<never, { action: ActionData; clarify: ClarifyCard }>;
type Decision = "approved" | "rejected";

/**
 * The chat is kept per audit on this device. The engine gets the whole history each turn; its repo + law prefix stays
 * cached however long the chat gets, and it drops the oldest turns past ~150k tokens.
 */
const chatKey = (auditId: string) => `eu-cop-chat:${auditId}`;
const TRIM_CHARS = 150_000 * 4;

function loadChat(auditId: string): { messages: AgentMessage[]; decisions: Record<string, Decision> } {
  try {
    const raw = localStorage.getItem(chatKey(auditId));
    if (raw) {
      const saved = JSON.parse(raw) as { v: number; messages: AgentMessage[]; decisions?: Record<string, Decision> };
      if (saved.v === 1 && Array.isArray(saved.messages)) return { messages: saved.messages, decisions: saved.decisions ?? {} };
    }
  } catch {}
  return { messages: [], decisions: {} };
}

const suggestions = [
  "What's the most serious finding?",
  "Which laws apply to us, and why?",
  "We're B2B only, update the profile",
  "Export this audit as SARIF",
];

/** The engine's read-only tools, shown as small chips so you can see what the agent looked at. */
function toolChip(type: string, input: Record<string, unknown> | undefined) {
  const i = input ?? {};
  switch (type) {
    case "tool-open_file":
      return { icon: FileCode2, text: i.path ? `${i.path}${i.start ? `:${i.start}-${i.end}` : ""}` : "Opening a file" };
    case "tool-get_provision":
      return { icon: Scale, text: i.law_id ? `${i.law_id} ${i.article ?? ""}`.trim() : "Reading the law" };
    case "tool-get_finding":
      return { icon: ListChecks, text: i.id ? String(i.id) : "Opening a finding" };
    case "tool-list_findings":
      return { icon: ListChecks, text: "Findings" + (i.severity ? `, ${i.severity}` : "") + (i.jurisdiction ? `, ${i.jurisdiction}` : "") };
    default:
      return null; // propose_* tools surface as approval cards instead
  }
}

/** The engine answers errors as JSON {error}; the transport hands us the raw body or a stream error. */
function chatError(e: Error) {
  let msg = e.message;
  try {
    msg = (JSON.parse(e.message) as { error?: string }).error ?? msg;
  } catch {}
  if (/rate.?limit|concurrent input tokens|busy/i.test(msg)) {
    return "SubQ is busy: too many tokens are being read at once on this key. Send again in a minute.";
  }
  if (msg.includes("stage 1")) return "Chat opens once the audit has worked out which laws apply.";
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return "Can't reach the engine. Check that it's running, then send again.";
  // The AI SDK masks stream errors as "An error occurred." unless the server forwards them.
  if (msg && msg.length < 160 && !msg.startsWith("{") && !/^an error occurred/i.test(msg)) return `${msg.charAt(0).toUpperCase()}${msg.slice(1).replace(/\.?$/, ".")}`;
  return "The agent didn't answer. Send again; if it keeps failing, check the engine log.";
}

export function AgentPanel({
  auditId,
  question,
  onClose,
}: {
  auditId: string | null;
  question: { text: string; n: number } | null;
  onClose: () => void;
}) {
  return (
    <aside aria-label="EU Cop agent" className="flex h-full w-full flex-col border-l border-rule bg-surface sm:w-[420px]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-rule px-4">
        <span className="inline-flex items-center gap-2">
          <Mark className="h-6" />
          <span className="font-semibold">EU Cop</span>
          <span className="text-[0.75rem] text-quiet">AI system, not legal advice</span>
        </span>
        <button onClick={onClose} className="rounded-md p-1.5 text-quiet hover:bg-paper hover:text-ink" aria-label="Close agent">
          <X className="size-4" />
        </button>
      </header>
      {auditId ? (
        <Chat key={auditId} auditId={auditId} question={question} />
      ) : (
        <p className="flex flex-1 items-end px-4 py-6 text-[0.93rem] text-quiet">Open an audit to ask about it.</p>
      )}
    </aside>
  );
}

function Chat({ auditId, question }: { auditId: string; question: { text: string; n: number } | null }) {
  const transport = useMemo(() => new DefaultChatTransport<AgentMessage>({ api: chatUrl(auditId) }), [auditId]);
  // The panel only mounts in the browser (after a click), so localStorage is there on first render.
  const [saved] = useState(() => loadChat(auditId));
  const [decisions, setDecisions] = useState(saved.decisions);
  const { messages, sendMessage, setMessages, status, error } = useChat<AgentMessage>({
    id: `agent-${auditId}`,
    messages: saved.messages,
    transport,
  });
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const asked = useRef(0);
  useEffect(() => {
    if (question && question.n !== asked.current && status === "ready") {
      asked.current = question.n;
      sendMessage({ text: question.text });
    }
  }, [question, status, sendMessage]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);
  // Save once a turn settles (not on every streamed token).
  useEffect(() => {
    if (status === "streaming") return;
    try {
      if (messages.length) localStorage.setItem(chatKey(auditId), JSON.stringify({ v: 1, messages, decisions }));
      else localStorage.removeItem(chatKey(auditId));
    } catch {}
  }, [auditId, messages, decisions, status]);

  const trimmed = useMemo(() => JSON.stringify(messages).length > TRIM_CHARS, [messages]);
  const decide = (key: string, d: Decision) => setDecisions((all) => ({ ...all, [key]: d }));
  function clear() {
    setMessages([]);
    setDecisions({});
  }

  function send(text: string) {
    if (!text.trim() || busy) return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto px-4 py-5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end">
            <Mark className="h-10" />
            <p className="mt-3 text-[1.35rem] font-semibold tracking-[-0.02em]">What should we look at?</p>
            <ul className="mt-5 space-y-1.5">
              {suggestions.map((s) => (
                <li key={s}>
                  <button
                    onClick={() => send(s)}
                    className="w-full rounded-lg border border-rule px-3 py-2.5 text-left text-[0.92rem] hover:border-eu/40 hover:bg-paper"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ol className="space-y-4">
            <li className="flex items-center justify-between text-[0.75rem] text-quiet">
              <span>{trimmed ? "Older messages aren\u2019t sent to SubQ anymore" : "Kept for this audit on this device"}</span>
              <button onClick={clear} disabled={busy} className="rounded px-1.5 py-0.5 hover:bg-paper hover:text-ink disabled:opacity-40">
                Clear chat
              </button>
            </li>
            {messages.map((m, mi) => (
              <li key={m.id}>
                {m.parts.map((part, i) => {
                  if (part.type === "text") {
                    return m.role === "user" ? (
                      <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-eu px-3.5 py-2.5 text-[0.93rem] text-white">
                        {part.text}
                      </p>
                    ) : (
                      <p key={i} className="text-[0.93rem] leading-relaxed text-ink">
                        {part.text}
                      </p>
                    );
                  }
                  if (part.type === "data-action") {
                    const key = `${m.id}:${i}`;
                    return (
                      <ApprovalCard key={i} auditId={auditId} action={part.data} decided={decisions[key]} onDecide={(d) => decide(key, d)} />
                    );
                  }
                  if (part.type === "data-clarify") {
                    const answer = messages.slice(mi + 1).find((x) => x.role === "user");
                    const answerText = answer?.parts.find((x) => x.type === "text")?.text;
                    return <Clarify key={i} card={part.data} answer={answer ? (answerText ?? "") : null} disabled={busy} onPick={send} />;
                  }
                  if (part.type.startsWith("tool-")) {
                    const chip = toolChip(part.type, (part as { input?: Record<string, unknown> }).input);
                    if (!chip) return null;
                    const Icon = chip.icon;
                    return (
                      <span
                        key={i}
                        className="mr-1.5 mb-1.5 inline-flex max-w-full items-center gap-1.5 rounded-md bg-paper px-2 py-1 font-mono text-[0.75rem] text-quiet"
                      >
                        <Icon className="size-3 shrink-0" aria-hidden />
                        <span className="truncate">{chip.text}</span>
                      </span>
                    );
                  }
                  return null;
                })}
              </li>
            ))}
            {status === "submitted" && <Waiting />}
            {error && (
              <li className="rounded-lg border border-violation/30 bg-violation/5 px-3 py-2 text-[0.88rem] text-violation">
                {chatError(error)}
              </li>
            )}
          </ol>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="shrink-0 border-t border-rule p-3"
      >
        <div className="rounded-xl border border-rule focus-within:border-eu/50">
          <label htmlFor="agent-input" className="sr-only">
            Ask EU Cop
          </label>
          <textarea
            id="agent-input"
            ref={inputRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask about this audit…"
            className="block w-full resize-none bg-transparent px-3 pt-2.5 text-[0.93rem] outline-none placeholder:text-quiet/70"
          />
          <div className="flex items-center justify-between px-2 pb-2">
            <span className="px-1 text-[0.75rem] text-quiet">{isLive(`/api/audits/${auditId}`) ? "SubQ Savant, cached context" : "Sample agent"}</span>
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send"
              className="grid size-8 place-items-center rounded-full bg-ink text-paper disabled:opacity-30"
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

/** The first token can take a while on a multi-million-token context: show that it's working. */
function Waiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => {
      clearInterval(t);
    };
  }, []);
  return (
    <li className="flex items-center gap-2 text-[0.88rem] text-quiet" aria-live="polite">
      <span className="size-1.5 animate-pulse rounded-full bg-eu motion-reduce:animate-none" aria-hidden />
      Reading your repo and the law from SubQ&rsquo;s cache
      {seconds >= 3 && <span className="tabular-nums">{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}</span>}
    </li>
  );
}

/** The agent asks instead of guessing: one question, 2–4 answers. Picking one sends it as your next message. */
function Clarify({ card, answer, disabled, onPick }: { card: ClarifyCard; answer: string | null; disabled: boolean; onPick: (text: string) => void }) {
  return (
    <div className="mt-3 rounded-xl border border-eu/25 bg-eu/[0.04] p-3.5">
      <p className="flex items-start gap-2 text-[0.93rem] font-medium">
        <CircleHelp className="mt-0.5 size-4 shrink-0 text-eu" aria-hidden />
        {card.question}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5 pl-6">
        {card.options.map((o) => {
          const picked = answer === o;
          return (
            <button
              key={o}
              onClick={() => onPick(o)}
              disabled={answer !== null || disabled}
              aria-pressed={picked}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[0.85rem]",
                picked ? "border-eu bg-eu text-white" : "border-rule bg-surface enabled:hover:border-eu/50 disabled:opacity-50"
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ApprovalCard({
  auditId,
  action,
  decided,
  onDecide,
}: {
  auditId: string;
  action: ActionData;
  decided?: Decision;
  onDecide: (d: Decision) => void;
}) {
  const { mutate } = useSWRConfig();
  const { data: audit } = useAudit(auditId);
  const [state, setState] = useState<"waiting" | "running" | "approved" | "rejected">(decided ?? "waiting");
  const [failure, setFailure] = useState<string | null>(null);
  // The engine refuses a profile change while a re-check is still running (409).
  const rechecking = action.kind === "override_profile" && !!audit && audit.status !== "done" && audit.status !== "error";

  async function approve() {
    setState("running");
    try {
      if (action.kind === "override_profile") {
        // The engine merges overrides by field, new wins, so earlier approvals stay.
        const updated = await patchProfile(auditId, action.payload.overrides);
        if (updated) void mutate(`/api/audits/${auditId}`, updated, { revalidate: false });
      }
      if (action.kind === "export" && !USE_MOCKS) window.open(exportUrl(auditId, action.payload.file), "_blank");
      setState("approved");
      onDecide("approved");
    } catch (err) {
      // Keep the buttons so it can be approved again, e.g. once a re-check finishes.
      setFailure((err as Error).message);
      setState("waiting");
    }
  }

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-rule bg-surface shadow-[0_10px_28px_-18px_rgb(0_36_107/0.45)]">
      <p className="px-4 pt-3.5 text-[0.95rem] font-semibold">{action.title}</p>
      <dl className="grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-1.5 px-4 py-3 text-[0.88rem]">
        {Object.entries(action.fields).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-quiet">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {failure && state === "waiting" && (
        <p role="alert" className="border-t border-rule px-4 py-2 text-[0.82rem] text-violation">
          {failure}
        </p>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-rule px-3 py-2.5">
        {state === "waiting" || state === "running" ? (
          <>
            <button
              onClick={() => {
                setState("rejected");
                onDecide("rejected");
              }}
              disabled={state === "running"}
              className="rounded-lg px-3 py-1.5 text-[0.88rem] font-medium hover:bg-paper"
            >
              Reject
            </button>
            <button
              onClick={approve}
              disabled={state === "running" || rechecking}
              title={rechecking ? "Wait for the current re-check to finish" : undefined}
              className="rounded-lg bg-eu px-3.5 py-1.5 text-[0.88rem] font-medium text-white hover:bg-eu-deep disabled:opacity-60"
            >
              {state === "running" ? "Approving…" : rechecking ? "Re-check running…" : "Approve"}
            </button>
          </>
        ) : (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-[0.88rem] font-medium",
              state === "approved" ? "text-eu" : "text-quiet"
            )}
          >
            {state === "approved" && <Check className="size-4" />}
            {state === "approved" ? "Approved" : "Rejected"}
          </span>
        )}
      </div>
    </div>
  );
}
