// GET /v1/quality/teams/:team/coaching - data for the team-lead coaching board (apps/web (ops)/quality).
import type { FastifyPluginAsync } from "fastify";
import { sql } from "@quillon/db";
import { requireRole } from "@quillon/auth";

const quality: FastifyPluginAsync = async (app) => {
  app.get("/v1/quality/teams/:team/coaching", { preHandler: requireRole("care_team_lead") }, async (req) => {
    const { team } = req.params as { team: string };
    const { from, to } = req.query as { from: string; to: string };
    return sql`
      select s.id as staff_id, s.display_name, t.day, t.calls, t.frustrated_share, t.stressed_share, t.bored_share,
             t.enthusiastic_share, t.mean_valence, t.mean_arousal, h.handle_seconds, h.hold_seconds
        from staff_members s
        left join qa_agent_tone_daily t on t.staff_id = s.id and t.day between ${from} and ${to}
        left join qa_handle_time_daily h on h.staff_id = s.id and h.day = t.day
       where s.team = ${team}
       order by s.display_name, t.day`;
  });

  app.post("/v1/quality/staff/:staffId/coaching-flags", { preHandler: requireRole("care_team_lead") }, async (req) => {
    const { staffId } = req.params as { staffId: string };
    const { reason, note } = req.body as { reason: string; note?: string };
    await sql`insert into coaching_flags (staff_id, reason, note, created_by) values (${staffId}, ${reason}, ${note ?? null}, ${req.user.id})`;
    return { ok: true };
  });
};

export default quality;
