// `eu-cop eval run|report|compare` — run experiments over a dataset and print scores.
import { parseArgs } from "node:util";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { loadEnv } from "../env.ts";
import { openDb } from "../store/db.ts";
import { getExperiment, upsertDataset } from "../store/eval.ts";
import { loadCorpus } from "../corpus/load.ts";
import { loadPrompts } from "../audit/prompts.ts";
import { createGateway, type Gateway } from "../subq/gateway.ts";
import { createFakeGateway } from "../subq/fake.ts";
import { DatasetItem } from "../contract.ts";
import { runExperiment, loadAnswerKey, loadDataset } from "./experiment.ts";
import { auditorTarget, ragTarget, makeJudge, type JudgeMode } from "./targets.ts";

const fmt = (v: number | null | undefined) => (v === null || v === undefined ? "—" : Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(3));

function printAggregate(agg: Record<string, number>): void {
  for (const k of Object.keys(agg).sort()) console.log(`  ${k.padEnd(28)} ${fmt(agg[k])}`);
}

export async function evalCommand(argv: string[]): Promise<number> {
  const [sub, ...rest] = argv;
  const env = loadEnv();
  const db = openDb(env.DB_PATH);
  if (sub === "run") {
    const { values } = parseArgs({
      args: rest,
      options: {
        dataset: { type: "string", default: "hireflow" }, "dataset-file": { type: "string" },
        target: { type: "string", default: "auditor" }, judge: { type: "string", default: "snap" }, only: { type: "string" },
      },
    });
    const corpus = loadCorpus();
    const prompts = loadPrompts();
    const fakeFile = process.env.EUCOP_FAKE_GATEWAY;
    if (!fakeFile && !env.SUBQ_API_KEY) throw new Error("SUBQ_API_KEY is not set");
    const gateway: Gateway = fakeFile ? createFakeGateway(fakeFile) : createGateway({ apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL, db });
    let items: DatasetItem[];
    let datasetId = values.dataset!;
    if (values["dataset-file"]) {
      items = z.array(DatasetItem).parse(JSON.parse(readFileSync(values["dataset-file"], "utf8")));
      datasetId = items[0]?.dataset_id ?? datasetId;
      upsertDataset(db, { id: datasetId, name: datasetId, items });
    } else items = loadDataset(db, datasetId);
    if (values.only) {
      const keep = new Set(values.only.split(","));
      items = items.filter((i) => keep.has(i.variant) || keep.has(i.id));
    }
    const target = values.target === "rag" ? "rag" : "auditor";
    const deps = { db, corpus, gateway, prompts };
    const judgeMode = (fakeFile ? "none" : values.judge) as JudgeMode;
    console.log(`eval · dataset ${datasetId} (${items.length} items) · target ${target} · judge ${judgeMode} · model ${gateway.modelId}`);
    const ex = await runExperiment({
      db, corpus, datasetId, items, target, promptVersion: prompts.version, loadKey: loadAnswerKey,
      runTarget: target === "rag" ? await ragTarget(deps) : auditorTarget(deps),
      judge: makeJudge(judgeMode, { ...deps, apiKey: env.SUBQ_API_KEY, baseURL: env.SUBQ_BASE_URL }),
      onProgress: (m) => console.log(`  ${m}`),
    });
    console.log(`experiment ${ex.id} · ${ex.status}`);
    printAggregate(ex.aggregate);
    return ex.status === "done" ? 0 : 1;
  }
  if (sub === "report") {
    const ex = getExperiment(db, rest[0] ?? "");
    if (!ex) throw new Error(`no experiment ${rest[0]}`);
    console.log(`experiment ${ex.id} · ${ex.target} · dataset ${ex.dataset_id} · prompts ${ex.prompt_version} · ${ex.status}`);
    printAggregate(ex.aggregate);
    for (const it of ex.items) console.log(`  item ${it.item_id}: f1 ${fmt(it.scores.f1)} · profile ${fmt(it.scores["profile.overall"])} · findings ${fmt(it.scores.findings)}`);
    return 0;
  }
  if (sub === "compare") {
    const a = getExperiment(db, rest[0] ?? "");
    const b = getExperiment(db, rest[1] ?? "");
    if (!a || !b) throw new Error("compare needs two experiment ids");
    console.log(`${"metric".padEnd(28)} ${a.target.padStart(10)} ${b.target.padStart(10)}`);
    for (const k of [...new Set([...Object.keys(a.aggregate), ...Object.keys(b.aggregate)])].sort()) {
      console.log(`${k.padEnd(28)} ${fmt(a.aggregate[k]).padStart(10)} ${fmt(b.aggregate[k]).padStart(10)}`);
    }
    return 0;
  }
  throw new Error("usage: eu-cop eval run --dataset <id> --target auditor|rag [--judge snap|savant|both|none] | eval report <id> | eval compare <a> <b>");
}
