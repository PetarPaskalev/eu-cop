// Session replay (Glimpse) for funnel debugging: records DOM mutations, clicks, scrolls and form focus
// (input values are masked). Identifies the browser with a persistent device id so sessions can be
// stitched across visits and joined to the account after login.
import { Glimpse } from "@glimpse-io/browser";

const DEVICE_KEY = "qln_did";
let session: Glimpse | null = null;

function deviceId(): string {
  let id = window.localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, id);
    document.cookie = `${DEVICE_KEY}=${id}; Max-Age=31536000; Path=/; Domain=.quillon.eu; SameSite=Lax; Secure`;
  }
  return id;
}

export function startReplay(projectId: string, opts: { userId?: string } = {}) {
  if (session) return session;
  session = new Glimpse({
    projectId,
    endpoint: "https://ingest.eu.glimpse.io",
    deviceId: deviceId(),
    maskAllInputs: true,
    captureNetwork: true,
    sampleRate: 1.0,
  });
  if (opts.userId) session.identify(opts.userId);
  session.start();
  return session;
}

export function stopReplay() {
  session?.stop();
  session = null;
}
