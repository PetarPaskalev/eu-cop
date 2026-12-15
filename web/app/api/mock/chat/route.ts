import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";

import { mockChatReply } from "@/lib/mock-data";

/**
 * Sample agent while the engine isn't connected. It streams text, and for some questions it
 * proposes an action as a `data-action` part, which the panel shows as an approval card.
 * The real stream comes from the engine: POST /api/audits/:id/chat.
 */
export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const last = messages.at(-1);
  const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").toLowerCase() ?? "";

  const wantsOverride = /b2b|override|only employers|not b2c/.test(text);
  const wantsExport = /export|sarif|obsidian|vault/.test(text);

  const reply = wantsOverride
    ? "I can mark HireFlow as B2B only and re-check the findings on the cached context. That would drop F-006 (the Premium trial), which only applies to consumers."
    : wantsExport
      ? "I can export this audit as SARIF for GitHub code scanning."
      : mockChatReply;

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: "start" });
      writer.write({ type: "text-start", id: "t1" });
      for (const word of reply.split(/(?<= )/)) {
        writer.write({ type: "text-delta", id: "t1", delta: word });
        await new Promise((r) => setTimeout(r, 18));
      }
      writer.write({ type: "text-end", id: "t1" });
      if (wantsOverride) {
        writer.write({
          type: "data-action",
          id: "a1",
          data: {
            kind: "override_profile",
            title: "Mark HireFlow as B2B only?",
            fields: { Field: "business_model", From: "both", To: "b2b", Effect: "Re-checks findings on the cached context (about 3 s)" },
            payload: { overrides: [{ field: "business_model", value: "b2b", note: "Set from the agent" }] },
          },
        });
      }
      if (wantsExport) {
        writer.write({
          type: "data-action",
          id: "a2",
          data: {
            kind: "export",
            title: "Export results.sarif?",
            fields: { Format: "SARIF 2.1.0", Findings: "6", For: "GitHub code scanning" },
            payload: { file: "results.sarif" },
          },
        });
      }
      writer.write({ type: "finish" });
    },
  });

  return createUIMessageStreamResponse({ stream });
}
