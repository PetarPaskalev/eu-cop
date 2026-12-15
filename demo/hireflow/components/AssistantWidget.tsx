"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { persona, typingDelay } from "@/lib/ai/assistant/persona";

type Msg = { role: "user" | "assistant"; content: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function AssistantWidget() {
  const t = useTranslations("assistant");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: t("greeting") }]);

  async function send() {
    const text = input.trim();
    if (!text) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setTyping(true);
    const res = await fetch("/api/assistant/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: next, locale }),
    });
    const { reply } = (await res.json()) as { reply: string };
    await sleep(typingDelay(reply));
    setTyping(false);
    setMessages([...next, { role: "assistant", content: reply }]);
  }

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open && (
        <div className="mb-3 flex h-[520px] w-[360px] flex-col rounded-2xl bg-white shadow-2xl">
          <header className="flex items-center gap-3 border-b p-4">
            <img src={persona.avatarUrl} alt={t("name")} className="h-10 w-10 rounded-full object-cover" />
            <div>
              <div className="font-semibold">{t("name")}</div>
              <div className="text-xs text-slate-500">{t("role")} · <span className="text-emerald-600">{t("status")}</span></div>
            </div>
          </header>
          <ol className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, i) => (
              <li key={i} className={m.role === "user" ? "ml-auto max-w-[80%] rounded-xl bg-indigo-600 p-3 text-white" : "max-w-[80%] rounded-xl bg-slate-100 p-3"}>
                {m.content}
              </li>
            ))}
            {typing && <li className="text-xs text-slate-400">{t("name")} …</li>}
          </ol>
          <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("placeholder")} />
            <button className="btn-primary" type="submit">{t("send")}</button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen(!open)} className="ml-auto flex items-center gap-2 rounded-full bg-white p-1 pr-4 shadow-lg">
        <img src={persona.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
        <span className="text-sm font-medium">{t("name")}</span>
      </button>
    </div>
  );
}
