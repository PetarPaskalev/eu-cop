import { http } from "@quillon/http";

const base = process.env.SIP_GATEWAY_URL ?? "http://sip-gateway.care.svc:5060";

export const sip = {
  async dial(o: { to: string; callerId: string; recording: boolean }): Promise<{ id: string; answered: boolean }> {
    return (await http.post(`${base}/calls`, o)).json();
  },
  async playToVoicemail(callId: string, audio: Buffer) {
    await http.post(`${base}/calls/${callId}/voicemail`, audio, { headers: { "content-type": "audio/mpeg" } });
  },
};
