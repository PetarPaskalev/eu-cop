import Link from "next/link";
import { Wordmark } from "@/components/site/mark";
import { ThemeSwitch } from "@/components/theme-switch";
import { REPO_URL } from "@/lib/config";

/** Header shared by the landing page and /inside. Section links point at the landing page so they work from both. */
export function SiteHeader({ current }: { current?: "inside" }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-rule/70 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label="EU Cop home">
            <Wordmark className="whitespace-nowrap" />
          </Link>
          <ul className="hidden items-center gap-7 text-[0.95rem] text-quiet md:flex">
            <li><Link className="hover:text-ink" href="/#how">How it works</Link></li>
            <li><Link className="hover:text-ink" href="/#run">Where it runs</Link></li>
            <li><Link className="hover:text-ink" href="/#laws">Laws</Link></li>
            <li><Link className="hover:text-ink" href="/#evals">Evals</Link></li>
            <li>
              <Link
                className={current === "inside" ? "text-ink" : "hover:text-ink"}
                aria-current={current === "inside" ? "page" : undefined}
                href="/inside"
              >
                Inside
              </Link>
            </li>
            <li><a className="hover:text-ink" href={REPO_URL}>GitHub</a></li>
            <li><Link className="font-medium text-eu hover:underline" href="/audits">App preview</Link></li>
          </ul>
          {/* Wrappers carry the breakpoint: both children set their own inline-flex, which would beat a bare "hidden". */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:block">
              <ThemeSwitch />
            </div>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-rule bg-surface px-3 py-1 text-[0.85rem] text-quiet">
              <span aria-hidden className="size-1.5 rounded-full bg-gold ring-2 ring-gold/30" />
              In development
            </span>
          </div>
        </nav>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-[0.85rem] text-quiet sm:px-8 md:flex-row md:items-center md:justify-between">
        <Wordmark className="opacity-80" />
        <p className="max-w-[46rem] leading-relaxed">
          EU Cop gives information, not legal advice. It isn&rsquo;t affiliated
          with the European Union or its institutions. Draft laws are labelled
          as drafts.
        </p>
      </div>
    </footer>
  );
}
