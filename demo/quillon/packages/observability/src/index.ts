import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { Resource } from "@opentelemetry/resources";

let sdk: NodeSDK | null = null;

/** Traces go to the in-cluster OpenTelemetry collector (ADR-0021); nothing leaves the cluster directly. */
export function initTracing(o: { service: string; version: string }) {
  if (sdk || process.env.OTEL_DISABLED === "1") return;
  sdk = new NodeSDK({
    resource: new Resource({ "service.name": o.service, "service.version": o.version, "deployment.environment": process.env.QUILLON_ENV ?? "local" }),
    traceExporter: new OTLPTraceExporter({ url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? "http://otel-collector.observability:4318/v1/traces" }),
    instrumentations: [getNodeAutoInstrumentations({ "@opentelemetry/instrumentation-fs": { enabled: false } })],
  });
  sdk.start();
}

export async function shutdownTracing() {
  await sdk?.shutdown();
  sdk = null;
}
