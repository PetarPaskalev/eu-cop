import { Kafka, logLevel, type Producer, type Message } from "kafkajs";

const client = new Kafka({
  clientId: process.env.QUILLON_SERVICE ?? "quillon",
  brokers: (process.env.KAFKA_BROKERS ?? "localhost:9092").split(","),
  ssl: process.env.KAFKA_TLS === "1",
  logLevel: logLevel.WARN,
});

let producer: Producer | null = null;

async function getProducer(): Promise<Producer> {
  if (!producer) {
    producer = client.producer({ idempotent: true, maxInFlightRequests: 1 });
    await producer.connect();
  }
  return producer;
}

export const kafka = {
  async send(messages: Array<{ topic: string; key?: string; value: string }>): Promise<void> {
    const p = await getProducer();
    const byTopic = new Map<string, Message[]>();
    for (const m of messages) byTopic.set(m.topic, [...(byTopic.get(m.topic) ?? []), { key: m.key, value: m.value }]);
    await p.sendBatch({ topicMessages: [...byTopic].map(([topic, msgs]) => ({ topic, messages: msgs })), acks: -1 });
  },
  async ping(): Promise<void> {
    const admin = client.admin();
    await admin.connect();
    await admin.listTopics();
    await admin.disconnect();
  },
  consumer: (groupId: string) => client.consumer({ groupId, sessionTimeout: 30_000 }),
};
