// Coaching signals for care-team leads (WF-212). Runs per finished call from the recordings bucket.
// Stereo recordings: channel 0 = Quillon staff member, channel 1 = customer.
import { flag, flagList } from "@quillon/flags";
import { scoreUtterance } from "@quillon/affect";
import { sql } from "@quillon/db";
import { recordings } from "../clients/recordings";
import { diarize } from "../clients/diarize";

const CHANNEL = { agent: 0, customer: 1 } as const;

export async function computeCoachingSignals(callId: string): Promise<void> {
  if (!flag("workforce.coachingSignals.enabled")) return;
  const [call] = await sql<{ staff_id: string; team: string; started_at: string; handle_seconds: number; hold_seconds: number }>`
    select staff_id, team, started_at, handle_seconds, hold_seconds from call_records where id = ${callId}`;
  if (!flagList("workforce.coachingSignals.teams").includes(call.team)) return;

  const audio = await recordings.stereoPcm(callId, { sampleRate: 16000 });
  const turns = await diarize(callId);

  for (const ch of flagList("workforce.coachingSignals.channels") as Array<keyof typeof CHANNEL>) {
    const own = turns.filter((t) => t.channel === CHANNEL[ch]);
    const scores = [];
    for (const t of own) {
      const pcm = audio[CHANNEL[ch]].subarray(t.startSample, t.endSample);
      scores.push(await scoreUtterance({ text: t.text, audio: pcm, sampleRate: 16000 }));
    }
    const share = (label: string) => scores.filter((s) => s.labels[0]?.label === label).length / Math.max(1, scores.length);

    await sql`
      insert into qa_agent_tone_daily (staff_id, team, day, calls, frustrated_share, stressed_share, bored_share, enthusiastic_share, mean_valence, mean_arousal)
      values (${call.staff_id}, ${call.team}, ${call.started_at}::date, 1, ${share("frustrated")}, ${share("stressed")}, ${share("bored")},
              ${share("enthusiastic")}, ${avg(scores.map((s) => s.valence))}, ${avg(scores.map((s) => s.arousal ?? 0))})
      on conflict (staff_id, day) do update set
        calls = qa_agent_tone_daily.calls + 1,
        frustrated_share = (qa_agent_tone_daily.frustrated_share * qa_agent_tone_daily.calls + excluded.frustrated_share) / (qa_agent_tone_daily.calls + 1),
        stressed_share = (qa_agent_tone_daily.stressed_share * qa_agent_tone_daily.calls + excluded.stressed_share) / (qa_agent_tone_daily.calls + 1),
        bored_share = (qa_agent_tone_daily.bored_share * qa_agent_tone_daily.calls + excluded.bored_share) / (qa_agent_tone_daily.calls + 1),
        enthusiastic_share = (qa_agent_tone_daily.enthusiastic_share * qa_agent_tone_daily.calls + excluded.enthusiastic_share) / (qa_agent_tone_daily.calls + 1)`;
  }

  await sql`insert into qa_handle_time_daily (staff_id, day, handle_seconds, hold_seconds) values (${call.staff_id}, ${call.started_at}::date, ${call.handle_seconds}, ${call.hold_seconds})
            on conflict (staff_id, day) do update set handle_seconds = qa_handle_time_daily.handle_seconds + excluded.handle_seconds, hold_seconds = qa_handle_time_daily.hold_seconds + excluded.hold_seconds`;
}

function avg(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}
