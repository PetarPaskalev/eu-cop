import { http } from "@quillon/http";

export interface Turn { channel: 0 | 1; startSample: number; endSample: number; text: string }

export async function diarize(callId: string): Promise<Turn[]> {
  return (await http.get(`${process.env.TELEPHONY_URL ?? "http://telephony.care.svc:4100"}/v1/calls/${callId}/turns`)).json();
}
