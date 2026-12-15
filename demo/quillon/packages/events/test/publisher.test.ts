import { describe, expect, it, vi } from "vitest";

vi.mock("@quillon/queue", () => ({ kafka: { send: vi.fn() } }));
const { publisher } = await import("../src/index.js");

describe("publisher", () => {
  it("writes into the schema-qualified outbox", async () => {
    const tx = { query: vi.fn().mockResolvedValue({ rows: [] }) } as never;
    await publisher.publish("payments.transfer.created", { id: "t1" }, tx);
    expect((tx as { query: ReturnType<typeof vi.fn> }).query.mock.calls[0][0]).toContain("payments.outbox");
  });
});
