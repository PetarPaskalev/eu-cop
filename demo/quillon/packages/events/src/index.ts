import { db, type Tx } from "@quillon/db";
import { kafka } from "@quillon/queue";
import { createLogger } from "@quillon/logger";

const log = createLogger({ service: "events" });

export interface Publisher {
  publish(topic: string, payload: Record<string, unknown>, tx?: Tx): Promise<void>;
}

/** Writes to the service's outbox table; the relay forwards to Kafka after commit (ADR-0005). */
export const publisher: Publisher = {
  async publish(topic, payload, tx = db) {
    const schema = topic.split(".")[0];
    await tx.query(`insert into ${schema}.outbox (topic, key, payload) values ($1, $2, $3)`, [topic, String(payload.id ?? ""), JSON.stringify(payload)]);
  },
};

export const publish = (topic: string, payload: Record<string, unknown>, tx?: Tx) => publisher.publish(topic, payload, tx);

export function startOutboxRelay(o: { db: typeof db; topicPrefix: string; batch?: number; intervalMs?: number }) {
  const schema = o.topicPrefix.replace(/-/g, "_");
  const batch = o.batch ?? 200;
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      await o.db.transaction(async (tx) => {
        const rows = await tx.many<{ id: string; topic: string; key: string | null; payload: unknown }>({
          text: `select id, topic, key, payload from ${schema}.outbox where relayed_at is null order by id limit $1 for update skip locked`,
          values: [batch],
        });
        if (rows.length === 0) return;
        await kafka.send(rows.map((r) => ({ topic: r.topic, key: r.key ?? undefined, value: JSON.stringify(r.payload) })));
        await tx.query(`update ${schema}.outbox set relayed_at = now() where id = any($1)`, [rows.map((r) => r.id)]);
      });
    } catch (err) {
      log.warn({ err, schema }, "outbox relay failed; retrying");
    } finally {
      if (!stopped) setTimeout(tick, o.intervalMs ?? 250);
    }
  };
  void tick();
  return () => {
    stopped = true;
  };
}
