// JSON Canvas 1.0 (jsoncanvas.org): columns evidence → applicability → provision → finding → fix, one row per
// finding; a provision cited by several findings is one shared node.
import { DISCLAIMER } from "../contract.ts";
import { type AuditOutput, provisionLabel } from "./types.ts";

interface Node { id: string; type: "text"; text: string; x: number; y: number; width: number; height: number; color?: string }
interface Edge { id: string; fromNode: string; toNode: string; fromSide: "right"; toSide: "left"; label?: string }

const COLOR = { critical: "1", high: "2", medium: "3", low: "4" } as const;
const COLS = { evidence: 0, applicability: 460, provision: 920, finding: 1380, fix: 1840 };
const W = 400;
const H = 220;

export function toCanvas(a: AuditOutput): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const provisionNodes = new Map<string, string>();
  let e = 0;
  const edge = (from: string, to: string, label?: string) =>
    edges.push({ id: `e${++e}`, fromNode: from, toNode: to, fromSide: "right", toSide: "left", ...(label ? { label } : {}) });

  nodes.push({ id: "disclaimer", type: "text", text: `**EU Cop audit**\n\n${DISCLAIMER}`, x: 0, y: -280, width: 900, height: 140 });
  a.findings.forEach((f, i) => {
    const y = i * (H + 80);
    const ev = `ev-${f.id}`;
    const ap = `ap-${f.id}`;
    const fi = `fi-${f.id}`;
    const fx = `fx-${f.id}`;
    nodes.push({ id: ev, type: "text", x: COLS.evidence, y, width: W, height: H,
      text: `**Evidence**\n${f.chain.evidence.map((x) => `\`${x.file}:${x.line_start}\`\n\`${x.snippet.split("\n")[0].slice(0, 80)}\``).join("\n")}` });
    nodes.push({ id: ap, type: "text", x: COLS.applicability, y, width: W, height: H,
      text: `**Applies because**\n${f.applies_because}\n\n${f.chain.applicability.profile_fields.join(", ")}` });
    nodes.push({ id: fi, type: "text", x: COLS.finding, y, width: W, height: H, color: COLOR[f.severity],
      text: `**${f.id} · ${f.severity}**\n${f.title}\n\n${f.chain.finding}` });
    nodes.push({ id: fx, type: "text", x: COLS.fix, y, width: W, height: H, color: "4", text: `**Fix**\n${f.chain.fix.description}` });
    edge(ev, ap);
    for (const p of f.chain.provisions) {
      const key = provisionLabel(p);
      let pid = provisionNodes.get(key);
      if (!pid) {
        pid = `pr-${provisionNodes.size + 1}`;
        provisionNodes.set(key, pid);
        nodes.push({ id: pid, type: "text", x: COLS.provision, y, width: W, height: H, color: p.status === "draft" ? "6" : "5",
          text: `**${key}**${p.status === "draft" ? " (DRAFT)" : ""}\n> ${p.quote.slice(0, 220)}` });
      }
      edge(ap, pid);
      edge(pid, fi);
    }
    if (!f.chain.provisions.length) edge(ap, fi);
    edge(fi, fx);
  });
  return { nodes, edges };
}
