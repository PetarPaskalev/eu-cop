import { db } from "./db";

const strip = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9а-я]+/g, "-").replace(/^-|-$/g, "");

/** Public profile handle, e.g. "anna-de-vries-7k2". */
export async function slugHandle(first: string, last: string): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const handle = `${strip(first)}-${strip(last)}-${Math.random().toString(36).slice(2, 5)}`;
    if (!(await db.candidateProfile.findUnique({ where: { handle } }))) return handle;
  }
  throw new Error("could not allocate handle");
}
