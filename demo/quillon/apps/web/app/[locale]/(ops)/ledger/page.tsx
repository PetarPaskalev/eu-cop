import { requireStaff } from "@/lib/staff";
import { listJournals, listEntries, listLedgerAccounts } from "@/lib/api/ledger";
import { JournalTable } from "@/components/ops/ledger/JournalTable";
import { EntryTable } from "@/components/ops/ledger/EntryTable";
import { LedgerAccountTable } from "@/components/ops/ledger/LedgerAccountTable";

export const dynamic = "force-dynamic";

/** Ops console: Ledger. Staff only; every page view is written to the audit log by the BFF. */
export default async function OpsLedgerPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireStaff(["ledger:read"]);
  const sp = await searchParams;
  const [journals, entries, ledgerAccounts] = await Promise.all([
    listJournals({ status: sp.status, limit: "50" }),
    listEntries({ status: sp.status, limit: "50" }),
    listLedgerAccounts({ status: sp.status, limit: "50" }),
  ]);
  return (
    <main className="q-ops">
      <h1>Ledger</h1>
      <JournalTable initial={journals.items} nextCursor={journals.next_cursor} onLoadMore={loadMoreJournals} />
      <EntryTable initial={entries.items} nextCursor={entries.next_cursor} onLoadMore={loadMoreEntries} />
      <LedgerAccountTable initial={ledgerAccounts.items} nextCursor={ledgerAccounts.next_cursor} onLoadMore={loadMoreLedgerAccounts} />
    </main>
  );
}

async function loadMoreJournals(cursor: string) {
  "use server";
  return listJournals({ cursor, limit: "50" });
}
async function loadMoreEntries(cursor: string) {
  "use server";
  return listEntries({ cursor, limit: "50" });
}
async function loadMoreLedgerAccounts(cursor: string) {
  "use server";
  return listLedgerAccounts({ cursor, limit: "50" });
}
