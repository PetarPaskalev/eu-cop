import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";

const BASE = "https://hireflow.eu";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = ["", "/pricing", "/jobs", "/students", "/premium", "/legal/terms", "/legal/privacy"];
  const pages = routing.locales.flatMap((l) =>
    staticPaths.map((p) => ({ url: `${BASE}${l === routing.defaultLocale ? "" : `/${l}`}${p}`, changeFrequency: "weekly" as const })),
  );

  const jobs = await db.job.findMany({ where: { status: "open" }, select: { id: true, createdAt: true } });
  const profiles = await db.candidateProfile.findMany({ where: { isPublic: true }, select: { handle: true, updatedAt: true } });

  return [
    ...pages,
    ...jobs.map((j) => ({ url: `${BASE}/jobs/${j.id}`, lastModified: j.createdAt })),
    ...profiles.map((p) => ({ url: `${BASE}/p/${p.handle}`, lastModified: p.updatedAt })),
  ];
}
