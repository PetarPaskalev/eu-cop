export interface SqlQuery {
  text: string;
  values: unknown[];
}

const RAW = Symbol("raw");
interface Raw {
  [RAW]: string;
}

function isQuery(v: unknown): v is SqlQuery {
  return typeof v === "object" && v !== null && "text" in v && "values" in v;
}

/** Tagged template that turns interpolations into $n parameters; nested sql`` fragments are inlined. */
export function sql(strings: TemplateStringsArray, ...values: unknown[]): SqlQuery {
  let text = "";
  const out: unknown[] = [];
  strings.forEach((s, i) => {
    text += s;
    if (i >= values.length) return;
    const v = values[i];
    if (isQuery(v)) {
      text += v.text.replace(/\$(\d+)/g, (_, n) => `$${Number(n) + out.length}`);
      out.push(...v.values);
    } else if (typeof v === "object" && v !== null && RAW in v) {
      text += (v as Raw)[RAW];
    } else {
      out.push(v);
      text += `$${out.length}`;
    }
  });
  return { text, values: out };
}

sql.raw = (s: string): Raw => ({ [RAW]: s });

/** `col = $n, ...` for an UPDATE; keys are validated as identifiers. */
sql.assignments = (patch: Record<string, unknown>): SqlQuery => {
  const keys = Object.keys(patch).filter((k) => patch[k] !== undefined);
  for (const k of keys) if (!/^[a-z_][a-z0-9_]*$/.test(k)) throw new Error(`bad column ${k}`);
  return { text: keys.map((k, i) => `${k} = $${i + 1}`).join(", "), values: keys.map((k) => patch[k]) };
};
