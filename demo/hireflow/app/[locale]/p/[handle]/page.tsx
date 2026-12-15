import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { PublicProfile } from "@/lib/candidates/serialize";

async function getProfile(handle: string): Promise<PublicProfile | null> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/public/profile/${handle}`, { next: { revalidate: 300 } });
  return res.ok ? res.json() : null;
}

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const p = await getProfile((await params).handle);
  return p ? { title: `${p.displayName} · HireFlow`, description: p.headline ?? undefined } : {};
}

export default async function PublicProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const p = await getProfile((await params).handle);
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow-sm">
      <h1 className="text-3xl font-bold">{p.displayName}{p.premium && <span className="ml-2 text-sm text-amber-500">★ Premium</span>}</h1>
      {p.headline && <p className="mt-1 text-lg text-slate-600">{p.headline}</p>}
      <p className="mt-1 text-sm text-slate-500">{[p.city, p.country].filter(Boolean).join(", ")}</p>
      <ul className="mt-6 flex flex-wrap gap-2">{p.skills.map((s) => <li key={s} className="rounded-full bg-slate-100 px-3 py-1 text-sm">{s}</li>)}</ul>
    </article>
  );
}
