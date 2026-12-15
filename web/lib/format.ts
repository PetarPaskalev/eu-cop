export function fmtTokens(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return String(n);
}

export function fmtMs(ms: number | null | undefined) {
  if (ms == null) return "–";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`;
  return `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`;
}

export function fmtUsd(n: number | null | undefined) {
  if (n == null) return "–";
  if (n === 0) return "$0";
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(n < 1 ? 3 : 2)}`;
}

export function fmtPct(n: number | null | undefined) {
  if (n == null) return "–";
  return `${(n * 100).toFixed(1)}%`;
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** A short name for an audited repo: owner/repo for a Git URL, the folder name for a local path. */
export function repoName(source: { kind: string; value: string }) {
  const parts = source.value.replace(/\.git$/, "").split(/[/\\]/).filter(Boolean);
  if (source.kind === "git" && parts.length >= 2) return parts.slice(-2).join("/");
  return parts.pop() ?? source.value;
}
