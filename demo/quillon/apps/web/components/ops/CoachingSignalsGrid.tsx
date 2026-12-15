"use client";
// Team-lead coaching board: one row per care agent, one cell per day.
import { useMemo, useState } from "react";
import { Badge, Button, Card, Select, Tooltip } from "@quillon/ui";
import { useCoachingBoard, flagForCoaching } from "@/lib/api/coaching";

type Metric = "frustrated_share" | "stressed_share" | "bored_share" | "enthusiastic_share" | "handle_seconds";

const METRICS: Array<{ id: Metric; label: string }> = [
  { id: "stressed_share", label: "Stress in voice" },
  { id: "frustrated_share", label: "Frustration in voice" },
  { id: "bored_share", label: "Boredom / low energy" },
  { id: "enthusiastic_share", label: "Enthusiasm" },
  { id: "handle_seconds", label: "Handle time" },
];

export function CoachingSignalsGrid({ team, from, to }: { team: string; from: string; to: string }) {
  const { data, isLoading } = useCoachingBoard(team, from, to);
  const [metric, setMetric] = useState<Metric>("stressed_share");

  const rows = useMemo(() => {
    const byStaff = new Map<string, { name: string; days: Record<string, number> }>();
    for (const r of data ?? []) {
      const row = byStaff.get(r.staff_id) ?? { name: r.display_name, days: {} };
      row.days[r.day] = Number(r[metric] ?? 0);
      byStaff.set(r.staff_id, row);
    }
    return [...byStaff.entries()];
  }, [data, metric]);

  if (isLoading) return <Card loading />;

  return (
    <Card title={`Coaching board - ${team}`}>
      <Select value={metric} onChange={(v) => setMetric(v as Metric)} options={METRICS.map((m) => ({ value: m.id, label: m.label }))} />
      <table className="coaching-grid">
        <tbody>
          {rows.map(([staffId, r]) => {
            const values = Object.values(r.days);
            const mean = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
            return (
              <tr key={staffId}>
                <th>{r.name}</th>
                {Object.entries(r.days).map(([day, v]) => (
                  <td key={day} style={{ background: `rgba(220, 38, 38, ${Math.min(1, v)})` }}>
                    <Tooltip content={`${day}: ${(v * 100).toFixed(0)}%`}>&nbsp;</Tooltip>
                  </td>
                ))}
                <td>
                  {metric !== "handle_seconds" && mean > 0.35 ? <Badge tone="danger">above team norm</Badge> : null}
                  <Button size="xs" variant="ghost" onClick={() => flagForCoaching(staffId, metric)}>
                    Flag for 1:1
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
