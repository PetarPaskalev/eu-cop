// Real results from EU Cop runs on AI_Agent_Logistics (a logistics AI agent that reads a moving company's
// customer mail and completes orders). Copied from the engine's audit records on 2026-12-15; quotes and
// evidence are verbatim and passed EU Cop's mechanical checks. Update by re-running and re-copying.

export type RunSummary = {
  label: string;
  /** Size of one SubQ Savant request: repo + law, or retrieved excerpts. */
  contextTokens: number;
  findings: number;
  verified: number;
  costUsd: number;
  minutes: number;
};

export const showcase = {
  repo: "AI_Agent_Logistics",
  what: "an AI agent that reads a moving company's customer mail and completes its orders",
  full: {
    label: "Full context",
    contextTokens: 2_870_891,
    codeTokens: 1_440_444,
    lawTokens: 1_430_447,
    findings: 3,
    verified: 3,
    costUsd: 0.23,
    minutes: 11.25,
    readTokens: 8_172_419,
    cachedShare: 0.83,
  },
  /** The first request's cache hit: the law was already cached from an audit of a different repo. */
  firstRequest: { prompt: 2_721_845, cached: 1_325_312 },
  rag: {
    label: "RAG baseline",
    /** SubQ's count of the first request (the engine estimated 200,760). */
    contextTokens: 191_102,
    findings: 3,
    verified: 3,
    costUsd: 0.04,
    minutes: 6.4,
  } as RunSummary,
  /** Matched by the compare view: same law, and the same article or file. */
  overlap: {
    both: ["No processor agreement with the client (GDPR Art. 28)", "Mail sent to AI providers outside the EU (GDPR Art. 44)"],
    onlyRag: "Evaluation traces on real customer data are kept where erasure cannot reach them (GDPR Art. 28, 24)",
  },
  /** The finding only the full-context run made: it needs a fact from the project notes, code in another folder and national law. */
  highlight: {
    title: "Operator handling-time metric monitors named employees without a documented basis",
    severity: "low" as const,
    confidence: 0.4,
    evidence: [
      { file: "CLAUDE.md", line: 270, snippet: "about 131 a working day (Genk 61%, Novara 26%, Duisburg 7%, Istanbul 6%)", why: "a German office" },
      {
        file: "supabase/functions/review-timing-metrics/aggregate.ts",
        line: 6,
        snippet: "// landed). Their difference is one operator's handling time for one action. Two clocks means",
        why: "times each operator",
      },
      {
        file: "supabase/functions/review-timing-metrics/index.ts",
        line: 163,
        snippet: '.select("operator_id, decision, opened_at, decided_at")',
        why: "per named operator",
      },
    ],
    laws: [
      {
        ref: "GDPR Art. 88(1)",
        quote:
          "Member States may, by law or by collective agreements, provide for more specific rules to ensure the protection of the rights and freedoms in respect of the processing of employees' personal data in the employment context",
        lang: "en",
        url: "https://eur-lex.europa.eu/eli/reg/2016/679/oj",
      },
      {
        ref: "BDSG \u00a7 26 Abs. 1",
        quote:
          "Personenbezogene Daten von Besch\u00e4ftigten d\u00fcrfen f\u00fcr Zwecke des Besch\u00e4ftigungsverh\u00e4ltnisses verarbeitet werden, wenn dies f\u00fcr die Entscheidung \u00fcber die Begr\u00fcndung eines Besch\u00e4ftigungsverh\u00e4ltnisses oder nach Begr\u00fcndung des Besch\u00e4ftigungsverh\u00e4ltnisses f\u00fcr dessen Durchf\u00fchrung oder Beendigung",
        lang: "de",
        url: "https://www.gesetze-im-internet.de/bdsg_2018/",
      },
    ],
    finding:
      "Germany applies because of the Duisburg office. The function times each named operator\u2019s reviews and shows the result to tenant admins. That is monitoring employees, and German law allows processing employee data only where it is necessary for the employment relationship.",
  },
};
