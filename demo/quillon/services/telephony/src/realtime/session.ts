import { streamSynthesize } from "@quillon/speech";
import { providerFor } from "@quillon/llm";

export async function startRealtimeSession(call: { id: string }, o: { agent: string; voice: string; locale: string; opening: string; context: Record<string, unknown> }) {
  const p = providerFor("northwind");
  const ws = new WebSocket(`${p.baseUrl.replace("https", "wss")}/realtime?agent=${o.agent}`);
  ws.addEventListener("open", () => ws.send(JSON.stringify({ type: "session.start", call: call.id, opening: o.opening, context: o.context, voice: o.voice })));
  return { ws, speak: (text: AsyncIterable<string>) => streamSynthesize(text, { voice: o.voice, locale: o.locale as never, format: "mulaw_8k" }) };
}
