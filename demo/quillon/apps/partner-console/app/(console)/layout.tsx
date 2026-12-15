import Link from "next/link";
import type { ReactNode } from "react";

const NAV = [
  { href: "/tenants", label: "Tenant" },
  { href: "/api-clients", label: "API clients" },
  { href: "/webhooks", label: "Webhooks" },
  { href: "/usage", label: "Usage" },
];

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="pc-shell">
      <nav className="pc-nav" aria-label="Partner console">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="pc-content">{children}</div>
    </div>
  );
}
