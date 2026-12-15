import { describe, expect, it } from "vitest";
import { Writable } from "node:stream";
import pino from "pino";

describe("logger redaction", () => {
  it("never prints IBANs", () => {
    const lines: string[] = [];
    const sink = new Writable({ write(chunk, _enc, cb) { lines.push(String(chunk)); cb(); } });
    const log = pino({ redact: { paths: ["*.iban"], censor: "[redacted]" } }, sink);
    log.info({ payout: { iban: "DE89370400440532013000" } }, "payout scheduled");
    expect(lines.join("")).not.toContain("DE8937");
  });
});
