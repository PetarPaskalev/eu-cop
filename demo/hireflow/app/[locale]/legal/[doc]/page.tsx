import { readFile } from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { renderMarkdown } from "@/lib/markdown";

const DOCS = ["terms", "privacy", "dpa", "subprocessors"] as const;
const FILES: Record<(typeof DOCS)[number], string> = {
  terms: "terms",
  privacy: "privacy",
  dpa: "dpa-employer",
  subprocessors: "subprocessors",
};

async function load(doc: (typeof DOCS)[number], locale: string): Promise<string> {
  const dir = path.join(process.cwd(), "content/legal");
  // Localised version if we have one (privacy is translated), English otherwise.
  for (const file of [`${FILES[doc]}.${locale}.md`, `${FILES[doc]}.en.md`, `${FILES[doc]}.md`]) {
    try {
      return await readFile(path.join(dir, file), "utf8");
    } catch {}
  }
  notFound();
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string; doc: string }> }) {
  const { locale, doc } = await params;
  setRequestLocale(locale);
  if (!DOCS.includes(doc as never)) notFound();
  const md = await load(doc as (typeof DOCS)[number], locale);
  return <article className="prose max-w-3xl" dangerouslySetInnerHTML={{ __html: renderMarkdown(md) }} />;
}
