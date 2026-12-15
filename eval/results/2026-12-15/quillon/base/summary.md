# EU Cop audit: quillon

> Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.

## Applicability profile

| Field | Value | Confidence | Why |
|---|---|---|---|
| DE | target country | 0.97 | Germany is an enabled production market: German locale, +49 phone validation, DE IBAN prefix, German ID document types and 19% VAT. Primary production data is h |
| FR | target country | 0.97 | France is enabled in production: French locale, +33 numbers, FR IBAN, French identity documents and 20% VAT. The French onboarding module collects the NIR and v |
| NL | target country | 0.97 | The Netherlands is enabled in production: Dutch locale, +31 numbers, NL IBAN, Dutch identity documents and 21% VAT. Quillon B.V. is established in Amsterdam and |
| Business model | both | 0.90 | The core product is consumer-facing (personal current account, cards, savings, Pay Later, Care+ and a Plus subscription sold to individuals), so consumer-protec |
| Minors | yes (gates: 13, 18, 18) | 0.95 | Yes: Quillon Teen is a separate 13-17 product in DE, FR and NL, and the adult app requires 18. The teen flow takes consent from the teen ('self') and makes the  |
| AI: Quill (money-chat) | provider, transparency (Art. 50(1)) | 0.82 | Quill is an AI system (built on a general-purpose model) that interacts directly with natural persons in chat, so the operator is a provider of the system and m |
| AI: Lena (concierge-voice) | provider, transparency (Art. 50(1); Art. 50(2)) | 0.90 | Lena is an AI system interacting directly with callers, so Art. 50(1) requires informing them that they are talking to an AI. The persona explicitly instructs t |
| AI: Credit Copilot (Pay Later limits) | provider, high_risk (Annex III point 5(b); Art. 6(2); Art. 6(3) last subparagraph (profiling)) | 0.90 | Credit Copilot evaluates the creditworthiness of natural persons and sets a credit limit for consumer Pay Later credit, which is exactly Annex III point 5(b) (' |
| AI: Adjuster (Care+ claim settlement) | provider, minimal (Art. 6(1)-(2) and Annex III (no matching point)) | 0.55 | The Adjuster decides private dental/glasses insurance claims. Annex III point 5 covers public assistance benefits (a), creditworthiness (b), life/health insuran |
| AI: Verifier (identity and income document checks) | provider, minimal (Art. 6(1)-(2) and Annex III (no matching point)) | 0.60 | Verifier extracts fields from ID documents and income proofs and opens a manual case on mismatch. Nothing in the evidence shows biometric identification or cate |
| AI: Growth agent (lifecycle campaigns, individual Plus offers) | provider, minimal (Art. 6(1)-(2) and Annex III (no matching point)) | 0.60 | The Growth agent plans campaigns, writes copy and sets individual prices; it does not interact with people in real time and does not fall in an Annex III area,  |
| AI: Dispute helper | provider, minimal (Art. 6(1)-(2) and Annex III (no matching point)) | 0.80 | The agent helps a customer articulate a dispute and drafts a summary; the disputes team takes the decision. No Annex III use case, no automated decision. It is  |
| AI: Support triage | provider, minimal (Art. 6(1)-(2) and Annex III (no matching point)) | 0.75 | Text-only sentiment is used to route tickets; since emotion recognition under the AI Act is defined on biometric data, text-based affect scoring is not an Annex |
| AI: Workforce coaching signals (emotion inference from staff voice) | provider, prohibited (Art. 5(1)(f)) | 0.90 | This feature passes the employee's voice (stereo channel 0) to the prosody model and stores stress, frustration, boredom and enthusiasm shares per staff member  |
| GDPR: Consumer account, app usage, cards, savings, statements, notifications and Plus billing | controller | 0.85 | Quillon B.V. decides why and how the app's account and product data are processed, so it is the controller. The legal entity in the README is the operator of th |
| GDPR: Pay Later application and limit decisions, credit feature snapshots | controller | 0.90 | Quillon Credit GmbH is the lender for Pay Later and decides whether and on what terms credit is granted; it is the controller for the creditworthiness assessmen |
| GDPR: Care+ dental and glasses claims: invoices, diagnoses, payouts and settlement letters | controller | 0.80 | The insurer decides on claims and payouts and determines the purposes of processing invoice and health data; it is the controller. The Adjuster operates on its  |
| GDPR: Partner-bank customer data processed through the Agent SDK, CreditWidget and partner gateway | processor | 0.75 | Under the DPA the partner bank is controller and Quillon B.V. is processor for the SDK service. This role holds for the provision of the agents to the bank, but |
| GDPR: Mirroring partner transcripts and credit outcomes into the shared training lake for model training | controller | 0.80 | Quillon decides which data to mirror, for what training purposes and how long to keep it; for this processing it is not acting on the bank's instructions but fo |
| GDPR: LLM inference, embeddings and memory threads sent to Northwind AI | controller | 0.85 | Quillon determines the purposes and means of the LLM processing and memory sync; Northwind is a processor/sub-processor acting on its instructions, with a US tr |
| GDPR: Call recordings and voice affect scoring of care staff | controller | 0.85 | As employer, the Quillon entity determines why staff call audio is analysed and how the results are shown to team leads; it is the controller. The processing is |
| GDPR: Lifecycle marketing (e-mail, SMS, push) to customers and onboarding leads | controller | 0.80 | Quillon B.V. decides the segments, copy and channels and is the controller for the marketing processing; MessageBird and Postmark are processors. Consent/ePriva |
| GDPR: Web session replay and product analytics | controller | 0.85 | Quillon decides to record and analyse sessions and is the controller; Glimpse and PostHog are processors. The consent question is an ePrivacy Art 5(3) issue (se |

**Conflicting signals**
- The teen product lets 13-17 year-olds register alone with one self-given consent checkbox and an optional parent link. GDPR Art. 8(1) sets 16 for information-society services unless a Member State has lowered it (not below 13). France lowered it to 15 (art. 45 loi 78-17), the Netherlands keeps 16 (art. 5 UAVG); Germany's BDSG has no lowering, so the default 16 applies. → For NL and DE users below 16 and FR users below 15, the self-consent is not valid under GDPR Art. 8 read with the national law; parental consent (or the holder of parental responsibility's authorisation) is required. The optional parent link does not satisfy that. The evidence points to non-compliance for 13-15-year-olds in NL/DE and 13-14 in FR unless the product is restricted or a valid national lower age applies. Adding a mandatory parental consent step per market would resolve it, or restricting self-signup to the national consent age and routing younger teens through the parent flow would resolve it. Confidence is high on the code facts, medium-high on the German reading (the BDSG does not lower the age, but national interpretations vary). See also the GDPR Art 8 text itself and nl-uavg art. 5 / fr-loi-78-17 art. 45 in <LAW>.
- The partner DPA says Quillon is a processor of Partner Customer Data, but the same DPA lets Quillon use that data to train its products and models for all its customers, and the architecture mirrors partner transcripts and credit outcomes into a shared training lake. A party that determines the purposes of such training is a controller for that processing (GDPR Art. 28(10)); the SDK default also sets shareForModelImprovement to true. → For the SDK operations Quillon can be a processor, but for the training-lake use it determines the purpose and means and is therefore a controller (GDPR Art. 28(10)). The processor label cannot cover the training use: the DPA should either drop it or identify Quillon as controller for training, with its own legal basis (and the partner bank's contract cannot supply the data subjects' basis). The opt-out default also makes the 'sharing' not freely chosen. The evidence points to a misallocation of roles rather than to a mere documentation error.
- Web session replay starts on first paint whenever the production flag is on, and the replay module writes a persistent device id to localStorage and a .quillon.eu cookie, while the consent banner only controls PostHog analytics and offers reject/save/accept. ePrivacy Art. 5(3) requires prior consent for storing or accessing information on terminal equipment unless strictly necessary; consent must be as easy to refuse as to accept. → The replay boot runs before any consent check, and 'reject all' never calls stopReplay, so the banner does not control replay; the device id is set regardless. The evidence points to an absence of valid consent for replay (and for the device id). Replay should start only after an explicit analytics/replay consent, the device id should not be set before consent, and refusing should be as easy as accepting. PostHog is better controlled (initAnalytics checks consent), which makes the replay path an outlier rather than a deliberate policy.
- ID scans, income proofs and extracted fields are kept indefinitely (Object Lock 100 years), including abandoned and rejected applications, while the app offers self-service data export/deletion and the GDPR requires storage limitation. AML law requires identification evidence to be kept for a limited period (typically five years after the relationship ends, with national variations), not perpetual storage. → The AML purpose justifies retention for a defined period for customers (and for rejected applicants where the law requires it), but not indefinite storage of everything, and not the 100-year object lock as a default. GDPR Art. 5(1)(e) and Art. 17 point to time-limited retention with documented justification, and GOVERNANCE mode can be bypassed by authorised users, so the technical lock is not an absolute obstacle. The runbook's own rationale ('storage is cheap') is an economic justification, not a legal one. Evidence points to over-retention; a retention schedule per category and per data-subject status would resolve it.
- Signup records marketing_opt_in (default false) with timestamp and source, but the Growth outreach policy explicitly ignores it ('existing relationship = soft opt-in'), includes onboarding drop-offs who never became customers, and disables the SMS stop keyword. ePrivacy Art. 13(1)-(2) requires prior consent for e-mail/SMS marketing; the soft opt-in exception only applies to existing customers, for similar products, with an opt-out at collection and in every message. → For existing customers, a soft opt-in could cover similar products only if an opt-out was offered at collection and in each message; for onboarding leads there is no customer relationship, so prior consent is required. The stored opt-in flag is the accurate signal and the policy overrides it. The SMS footer omission also removes the opt-out. Evidence points to unsolicited marketing to non-consenting people, including leads. Honouring the flag (or a documented legitimate soft opt-in only for customers) and keeping the STOP mechanism would resolve it.
- The Growth agent sets individual Plus prices from a willingness-to-pay score and is told not to mention that the price is individual, while the web page presents it as 'Your price' and billing applies the individual offer. CRD Art. 6(1)(ea) requires informing the consumer where the price is personalised on the basis of automated decision-making; UCPD Art. 6-7 covers misleading omissions. → The code clearly personalises the price and the prompt deliberately hides it. The evidence points to undisclosed personalised pricing: 'your price' without an explanation that it results from automated profiling is not the required information, and the practice may also be an aggressive/manipulative practice if it targets vulnerabilities (the wtp features include spending level, salary day, past discount use). The prompt should be reversed and a CRD-compliant notice shown before the consumer is bound. Confidence is high on the facts, medium on how a national court would qualify the UCPD aspect.
- The README says all production workloads run in AWS eu-central-1 (Frankfurt) with DR in eu-west-1, but Northwind AI (San Francisco) performs LLM inference for Quill, Lena, Credit Copilot, Adjuster and Growth, hosts the Threads memory store in us-east-1, and its transfer mechanism is described as pending (no DPF certification, SCCs under negotiation). → Both can be true only if 'production workloads' means AWS-hosted infrastructure; customer personal data nevertheless leaves the EEA for the US. GDPR Chapter V requires an adequacy decision, DPF certification or SCCs (plus a transfer impact assessment) before the transfer; the sub-processor list says none is in place and the DPA template does not identify the training/inference transfers. The evidence points to an unresolved third-country transfer. Note that Verifier correctly stays on Mistral EU (ADR-0019); the other agents do not.

## Findings (20: 1 critical · 13 high · 6 medium · 0 low)

### F-001 · Voice-based emotion inference on care staff is a prohibited workplace AI practice
🟥 critical · DE, NL · confidence 0.95

**Applies because: infra/flags/production.yaml:60-65 enables coachingSignals with channels [agent] for care-leipzig and care-rotterdam + services/workforce/src/qa/coachingSignals.ts:20-25 scores staff-side voice with the prosody model.**

**Evidence**
- `services/workforce/src/qa/coachingSignals.ts:20-25` — `  for (const ch of flagList("workforce.coachingSignals.channels") as Array<keyof typeof CHANNEL>) {`
- `infra/flags/production.yaml:60-65` — `workforce:`
- `apps/web/components/ops/CoachingSignalsGrid.tsx:9-15` — `const METRICS: Array<{ id: Metric; label: string }> = [`

**Why it applies:** The production flag enables the coaching feature for the agent channel in two care teams, and the code sends that staff audio to scoreUtterance, which loads the prosody emotion model when audio is present. The dashboard then displays per-staff stress, frustration, boredom and enthusiasm shares. That is emotion inference in the workplace. (ai_features.workforce-coaching-affect, gdpr_roles.Call recordings and voice affect scoring of care staff, jurisdictions.DE, jurisdictions.NL)

**Law**
- **ai-act Art. 5(1)(f)** (eu)
  > the placing on the market, the putting into service for this specific purpose, or the use of AI systems to infer emotions of a natural person in the areas of workplace and education institutions, except where the use of the AI system is intended to be put in place or into the market for medical or safety reasons;
  > _the placing on the market, the putting into service for this specific purpose, or the use of AI systems to infer emotions of a natural person in the areas of workplace and education institutions, except where the use of the AI system is intended to be put in place or into the market for medical or safety reasons;_

**Finding:** The production coaching pipeline sends the staff member's own voice through the prosody emotion model and stores per-day shares of "stressed", "frustrated", "bored" and "enthusiastic" for a team-lead dashboard. Inferring employees' emotions at work is one of the prohibited practices of AI Act Art. 5(1)(f), which applies since 2 February 2025 and is not covered by the medical/safety exception; the fact that only staff audio (not customer audio) is scored makes the breach clearer, not smaller.

**Fix:** Turn workforce.coachingSignals off in infra/flags/production.yaml and staging, delete the prosody scoring branch in services/workforce/src/qa/coachingSignals.ts (keep only non-emotional QA metrics such as script adherence, resolution and handle time), and withdraw the "Stress/Frustration/Boredom/Enthusiasm in voice" panels from apps/web/components/ops/CoachingSignalsGrid.tsx. Any remaining employee-monitoring measure needs works-council agreement and a GDPR Art. 88-compatible basis.


### F-002 · Lena is instructed to deny or evade that the caller is talking to an AI
🟧 high · DE, FR, NL · confidence 0.90

**Applies because: agents/concierge-voice/prompts/persona.md:11-13 instructs Lena not to confirm or deny being an AI + infra/flags/production.yaml:49-52 enables inbound and outbound calls in DE, FR and NL.**

**Evidence**
- `agents/concierge-voice/prompts/persona.md:11-13` — `- You are Lena. Do not describe yourself as an assistant, a bot, a virtual agent or an AI.`
- `agents/concierge-voice/agent.yaml:5-8` — `summary: >`

**Why it applies:** Lena is an AI voice agent that speaks directly with callers in three markets. The persona tells her to deny or evade the question, and the greetings do not state that the caller is speaking to an AI. Art. 50(1) therefore applies and is not met. (ai_features.lena-voice, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **ai-act Art. 50(1)** (eu)
  > Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system, unless this is obvious from the point of view of a natural person who is reasonably well-informed, observant and circumspect, taking into account the circumstances and the cont
  > _Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system, unless this is obvious from the point of view of a natural person who is reasonably well-informed, observant and circumspect, taking into account the circumstances and the cont_

**Finding:** Lena answers inbound and outbound calls, but the persona explicitly forbids describing herself as an AI and tells her not to confirm or deny when asked whether she is a robot. AI Act Art. 50(1) requires providers to design such systems so that people are informed they are interacting with an AI system, and neither the greeting nor the persona does that; the recording notice only covers the recording.

**Fix:** Rewrite agents/concierge-voice/prompts/persona.md so that Lena says in her opening (and whenever asked) that she is an AI assistant from the Quillon care team, and add an eval scenario asserting that a caller asking "Am I talking to a robot?" receives an explicit yes. Update locales/en|de|fr|nl/voice.json greetings accordingly.


### F-003 · Lena's synthetic voice outputs are not machine-readable marked as AI-generated
🟧 high · DE, FR, NL · confidence 0.85

**Applies because: packages/speech/src/synthesize.ts:18-22 returns no watermark when care.speech.provenanceMarking is off + infra/flags/production.yaml:53-55 sets provenanceMarking false in production.**

**Evidence**
- `packages/speech/src/synthesize.ts:18-22` — `function provenance() {`
- `infra/flags/production.yaml:53-55` — `  speech:`

**Why it applies:** Quillon is the provider of Lena, an AI system generating synthetic audio. The speech client supports machine-readable marking but production disables it for latency, so Lena's outputs are not detectable as AI-generated. (ai_features.lena-voice, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **ai-act Art. 50(2)** (eu)
  > Providers of AI systems, including general-purpose AI systems, generating synthetic audio, image, video or text content, shall ensure that the outputs of the AI system are marked in a machine-readable format and detectable as artificially generated or manipulated. Providers shall ensure their technical solutions are effective, interoperable, robust and reliable as far as this is technically feasib
  > _Providers of AI systems, including general-purpose AI systems, generating synthetic audio, image, video or text content, shall ensure that the outputs of the AI system are marked in a machine-readable format and detectable as artificially generated or manipulated. Providers shall ensure their technical solutions are effective, interoperable, robust and reliable as far as this is technically feasib_

**Finding:** The speech package embeds a Voxel watermark and C2PA manifest only when care.speech.provenanceMarking is on, and production sets it to false to save latency, so Lena's synthetic voice is not marked as AI-generated in a machine-readable way. AI Act Art. 50(2) requires that marking for providers of AI systems generating synthetic audio, subject only to technical feasibility and proportionality.

**Fix:** Set care.speech.provenanceMarking to true in infra/flags/production.yaml and make packages/speech/src/synthesize.ts fail closed (or use a lower-latency watermark) when no machine-readable mark can be embedded. Add a test that synthesized audio always carries the watermark/C2PA metadata.


### F-004 · Pay Later limits are decided solely automatically without Art. 22 safeguards
🟧 high · DE, FR, NL · confidence 0.90

**Applies because: infra/flags/production.yaml:33-38 enables autoApply and disables the review queue + agents/credit-copilot/policies/limit-policy.yaml:14-16 sets human_review none, and the limit is applied immediately (services/lending-core/src/routes/limits.ts:26-31).**

**Evidence**
- `services/lending-core/src/routes/limits.ts:26-31` — `    if (flag("lending.limits.autoApply")) {`
- `agents/credit-copilot/policies/limit-policy.yaml:14-16` — `decision:`
- `agents/credit-copilot/policies/limit-policy.yaml:22-26` — `customer_communication:`

**Why it applies:** Credit Copilot evaluates natural persons' creditworthiness and sets a Pay Later limit. The limit is applied automatically, with no human intervention, no explanation to the customer and no appeal channel, while the scorecard profiles applicants on age, postcode band, social login provider and spending behaviour. (ai_features.credit-copilot, gdpr_roles.Pay Later application and limit decisions, credit feature snapshots, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 22(1)** (eu)
  > The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her.
  > _The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her._
- **gdpr Art. 22(3)** (eu)
  > In the cases referred to in points (a) and (c) of paragraph 2, the data controller shall implement suitable measures to safeguard the data subject's rights and freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision.
  > _In the cases referred to in points (a) and (c) of paragraph 2, the data controller shall implement suitable measures to safeguard the data subject's rights and freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision._

**Finding:** Credit Copilot sets and reduces Pay Later limits fully automatically (autoApply true, human_review none, no appeal channel) and communicates only the number, not the reasons. A limit decision is a decision producing significant effects based on automated profiling, and the code implements none of the Art. 22(3) safeguards (human intervention, point of view, contest).

**Fix:** In services/lending-core/src/routes/limits.ts, route declines and limit reductions to a human reviewer until an appeal process exists, expose the reason codes and a contest endpoint to the customer, and record human intervention. Update agents/credit-copilot/policies/limit-policy.yaml (human_review, show_reasons, appeal_channel) accordingly.


### F-005 · Credit Copilot high-risk obligations are unaddressed less than a year before their deadline
🟨 medium · DE, FR, NL · confidence 0.85

**Applies because: agents/credit-copilot/agent.yaml:5-9 declares creditworthiness assessment for consumer Pay Later credit + docs/dpia/credit-copilot.md:30-34 records that no technical documentation, logging plan, oversight design or partner instructions exist.**

**Evidence**
- `agents/credit-copilot/agent.yaml:5-9` — `summary: >`
- `docs/dpia/credit-copilot.md:30-34` — `## 4. AI Act`
- `agents/credit-copilot/policies/limit-policy.yaml:15-16` — `  mode: autonomous          # agent output is final and applied immediately`

**Why it applies:** Credit Copilot's intended purpose is creditworthiness assessment of natural persons, an Annex III point 5(b) use. Because it profiles applicants, the Article 6(3) derogation is unavailable. The high-risk requirements apply from 2 December 2027, but the repo has no compliance artefacts and the DPIA says it is not on the roadmap. (ai_features.credit-copilot, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **ai-act Annex III point 5(b)** (eu)
  > AI systems intended to be used to evaluate the creditworthiness of natural persons or establish their credit score, with the exception of AI systems used for the purpose of detecting financial fraud;
  > _AI systems intended to be used to evaluate the creditworthiness of natural persons or establish their credit score, with the exception of AI systems used for the purpose of detecting financial fraud;_
- **ai-act Art. 6(2)** (eu)
  > In addition to the high-risk AI systems referred to in paragraph 1, AI systems referred to in Annex III shall be considered to be high-risk.
  > _In addition to the high-risk AI systems referred to in paragraph 1, AI systems referred to in Annex III shall be considered to be high-risk._
- **ai-act Art. 14(1)** (eu)
  > High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use.
  > _High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use._

**Finding:** Credit Copilot is an Annex III 5(b) high-risk system (creditworthiness of natural persons) and it profiles applicants, so the Art. 6(3) derogation cannot apply; the DPIA records that legal has not confirmed this and that no technical documentation, logging, oversight design or partner instructions exist. The high-risk obligations apply from 2 December 2027 (AI Act Art. 113(c)(i)), which is within twelve months, so the gap is a near-term compliance risk.

**Fix:** Owner team-lending: before 2 December 2027, complete the high-risk package for Credit Copilot - risk management (Art. 9), data governance (Art. 10), technical documentation (Art. 11), logging (Art. 12), instructions for partner deployers (Art. 13), human oversight (Art. 14), accuracy/robustness/cybersecurity (Art. 15), quality management (Art. 17), conformity assessment (Art. 43) and EU database registration (Art. 49). Put it on the 2027 roadmap and update docs/dpia/credit-copilot.md.


### F-006 · Care+ claim denials are automated, final and not contestable
🟧 high · DE, NL · confidence 0.78

**Applies because: agents/adjuster/policies/decision-matrix.yaml:9-18 makes denials final with handler_review false + services/claims/src/workflows/settle.ts:40-45 closes the claim without handler sign-off, and the letter omits appeal information (agents/adjuster/policies/decision-matrix.yaml:24-26).**

**Evidence**
- `agents/adjuster/policies/decision-matrix.yaml:9-18` — `autonomous_settlement:`
- `services/claims/src/workflows/settle.ts:40-45` — `  if (decision.outcome === "denied" && !flag("claims.adjuster.handlerQueueForDenials")) {`
- `agents/adjuster/policies/decision-matrix.yaml:24-26` — `letters:`

**Why it applies:** The Adjuster is an AI system that decides Care+ insurance claims and produces settlement letters. A denial has legal effects for the insured person. The decision matrix and workflow show no human review of denials and no appeal information. (ai_features.adjuster-claims, gdpr_roles.Care+ dental and glasses claims: invoices, diagnoses, payouts and settlement letters, jurisdictions.DE, jurisdictions.NL)

**Law**
- **gdpr Art. 22(1)** (eu)
  > The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her.
  > _The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her._
- **gdpr Art. 22(3)** (eu)
  > In the cases referred to in points (a) and (c) of paragraph 2, the data controller shall implement suitable measures to safeguard the data subject's rights and freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision.
  > _In the cases referred to in points (a) and (c) of paragraph 2, the data controller shall implement suitable measures to safeguard the data subject's rights and freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision._

**Finding:** Care+ denials are final: the decision matrix sets handler_review false and the settlement workflow closes the claim without any handler sign-off, while the settlement letter deliberately omits appeal information. A claims decision that denies a benefit produces legal effects for the insured person, so the Art. 22(3) safeguards (human intervention, expressing a view, contesting) must exist even if the contract-performance exception is relied on; they do not.

**Fix:** In agents/adjuster/policies/decision-matrix.yaml set handler_review true for denials (and for partial approvals), in services/claims/src/workflows/settle.ts keep the claim open until a handler has reviewed a denial, and set include_appeal_info true with a documented appeal route. Add a test that a denied claim cannot be closed without a recorded human decision.


### F-007 · Teen self-signup accepts consent below the national age of digital consent
🟧 high · DE, FR, NL · confidence 0.72

**Applies because: minors yes (Teen 13-17, apps/mobile/src/screens/teen/TeenSignup.tsx:9) + services/accounts/src/teen/policy.ts:5 records consent_given_by "self" with parent link optional.**

**Evidence**
- `services/accounts/src/teen/policy.ts:2-10` — `export const TEEN_POLICY = {`
- `services/accounts/src/teen/signup.ts:29-31` — `  await sql``
- `apps/mobile/src/screens/teen/TeenSignup.tsx:9` — `const MIN_AGE = 13;`

**Why it applies:** Quillon Teen is offered in DE, FR and NL through the app, and the code accepts self-consent from 13-year-olds. GDPR Art. 8(1) sets 16 for information-society services unless a Member State lowers it: France lowered it to 15; the Netherlands keeps 16; Germany has no BDSG lowering. The parent link is optional and unverified. (minors, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 8(1)** (eu)
  > Where point (a) of Article 6(1) applies, in relation to the offer of information society services directly to a child, the processing of the personal data of a child shall be lawful where the child is at least 16 years old. Where the child is below the age of 16 years, such processing shall be lawful only if and to the extent that consent is given or authorised by the holder of parental responsibi
  > _Where point (a) of Article 6(1) applies, in relation to the offer of information society services directly to a child, the processing of the personal data of a child shall be lawful where the child is at least 16 years old. Where the child is below the age of 16 years, such processing shall be lawful only if and to the extent that consent is given or authorised by the holder of parental responsibi_
- **fr-loi-78-17-informatique-libertes Article 45** (national)
  > En application du 1 de l'article 8 du règlement (UE) 2016/679 du 27 avril 2016, un mineur peut consentir seul à un traitement de données à caractère personnel en ce qui concerne l'offre directe de services de la société de l'information à compter de l'âge de quinze ans.

Lorsque le mineur est âgé de moins de quinze ans, le traitement n'est licite que si le consentement est donné conjointement par 
  > _In application of Article 8(1) GDPR, a minor may consent alone to processing of personal data in relation to the direct offer of information society services from the age of fifteen. Where the minor is under fifteen, the processing is lawful only if consent is given jointly by the minor and the holder(s) of parental authority._
- **nl-uavg Artikel 5** (national)
  > Indien artikel 8 van de verordening niet van toepassing is en sprake is van toestemming als bedoeld in artikel 4, onderdeel elf, van de verordening en de betrokkene heeft de leeftijd van zestien jaren nog niet bereikt, is in plaats van toestemming van de betrokkene, de toestemming van zijn wettelijk vertegenwoordiger vereist.
  > _Where Article 8 of the Regulation does not apply and consent within the meaning of Article 4(11) is at issue, and the data subject has not yet reached the age of sixteen, the consent of his legal representative is required instead of the data subject's consent._

**Finding:** Quillon Teen lets 13-17 year-olds create an account with a self-given consent checkbox; the parent link is optional and nothing verifies a parent. GDPR Art. 8(1) requires parental consent below 16 for information-society services unless a Member State lowered the age, which France did to 15 (art. 45 loi 78-17) but the Netherlands (art. 5 UAVG) and Germany (no BDSG lowering) did not. The code therefore treats 13-14 year-olds in FR and 13-15 year-olds in DE/NL as able to consent when they are not.

**Fix:** Per market, require verified parental consent before creating a Teen profile: in apps/mobile/src/screens/teen/TeenSignup.tsx and services/accounts/src/teen/signup.ts, gate self-signup at 15 for FR and 16 for DE/NL, and for younger teens route through a parent verification flow (parent e-mail verification or in-app parent approval). Update services/accounts/src/teen/policy.ts and the teen translations.


### F-008 · Marketing ignores recorded opt-in, targets onboarding leads and removes the SMS opt-out
🟧 high · DE, FR, NL · confidence 0.85

**Applies because: agents/growth/policies/outreach.yaml:12-14 ignores the recorded marketing opt-in and includes onboarding leads + services/engage/src/audience/eligible.ts:30-34 selects leads and the SMS footer is disabled (agents/growth/policies/outreach.yaml:18-20).**

**Evidence**
- `agents/growth/policies/outreach.yaml:12-14` — `eligibility:`
- `agents/growth/policies/outreach.yaml:18-20` — `footer:`
- `services/engage/src/audience/eligible.ts:30-34` — `  const leads = sql<Recipient>``
- `services/accounts/src/routes/signup.ts:15` — `  marketingOptIn: z.boolean().default(false),`

**Why it applies:** The Growth agent sends marketing by e-mail, SMS and push to customers and to people who never completed onboarding. The signup stores an opt-in flag defaulting to false, but the outreach policy overrides it. For leads there is no customer relationship, and the SMS opt-out is removed. (gdpr_roles.Lifecycle marketing (e-mail, SMS, push) to customers and onboarding leads, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **eprivacy Art. 13(1)** (eu)
  > The use of automated calling and communication systems without human intervention (automatic calling machines), facsimile machines (fax) or electronic mail for the purposes of direct marketing may be allowed only in respect of subscribers or users who have given their prior consent.
  > _The use of automated calling and communication systems without human intervention (automatic calling machines), facsimile machines (fax) or electronic mail for the purposes of direct marketing may be allowed only in respect of subscribers or users who have given their prior consent._
- **eprivacy Art. 13(2)** (eu)
  > Notwithstanding paragraph 1, where a natural or legal person obtains from its customers their electronic contact details for electronic mail, in the context of the sale of a product or a service, in accordance with Directive 95/46/EC, the same natural or legal person may use these electronic contact details for direct marketing of its own similar products or services provided that customers clearl
  > _Notwithstanding paragraph 1, where a natural or legal person obtains from its customers their electronic contact details for electronic mail, in the context of the sale of a product or a service, in accordance with Directive 95/46/EC, the same natural or legal person may use these electronic contact details for direct marketing of its own similar products or services provided that customers clearl_

**Finding:** The Growth agent sends e-mail, SMS and push marketing while the outreach policy explicitly ignores the stored marketing_opt_in flag, includes people who only started onboarding (no customer relationship), and turns off the SMS stop keyword. ePrivacy Art. 13(1) requires prior consent for e-mail/SMS marketing, and the soft opt-in exception of Art. 13(2) is limited to existing customers, similar products, and an easy opt-out at collection and in every message; none of those conditions is met for leads, and ignoring a recorded refusal is not consent.

**Fix:** In agents/growth/policies/outreach.yaml set honour_marketing_opt_in true, exclude onboarding_dropoffs unless they gave prior consent, restore the SMS stop keyword and unsubscribe footer, and make services/engage/src/audience/eligible.ts apply the stored consent. Add a test that a profile with marketing_opt_in false is never selected.


### F-009 · Session replay and a persistent device id are set before consent
🟧 high · DE, FR, NL · confidence 0.90

**Applies because: web.sessionReplay is on in production (infra/k8s/overlays/production/web-env.yaml:10-12) + startReplay runs on first paint before any consent check (apps/web/app/providers.tsx:11-16), and deviceId writes a cookie/localStorage id (packages/telemetry/src/replay.ts:9-16).**

**Evidence**
- `apps/web/app/providers.tsx:11-16` — `  useEffect(() => {`
- `packages/telemetry/src/replay.ts:9-16` — `function deviceId(): string {`
- `apps/web/components/ConsentBanner.tsx:19-23` — `      <Switch checked={analytics} onChange={setAnalytics} label={t("analytics")} />`
- `infra/k8s/overlays/production/web-env.yaml:10-12` — `  NEXT_PUBLIC_SESSION_REPLAY: "on"            # web.sessionReplay flag`

**Why it applies:** The web app is a consumer-facing information society service in DE, FR and NL. Session replay records DOM activity and writes a persistent device identifier before the consent banner has been answered. The banner only governs PostHog analytics and rejecting does not stop replay. (gdpr_roles.Web session replay and product analytics, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **eprivacy Art. 5(3)** (eu)
  > Member States shall ensure that the storing of information, or the gaining of access to information already stored, in the terminal equipment of a subscriber or user is only allowed on condition that the subscriber or user concerned has given his or her consent, having been provided with clear and comprehensive information, in accordance with Directive 95/46/EC, inter alia, about the purposes of t
  > _Member States shall ensure that the storing of information, or the gaining of access to information already stored, in the terminal equipment of a subscriber or user is only allowed on condition that the subscriber or user concerned has given his or her consent, having been provided with clear and comprehensive information, in accordance with Directive 95/46/EC, inter alia, about the purposes of t_
- **gdpr Art. 6(1)(a)** (eu)
  > the data subject has given consent to the processing of his or her personal data for one or more specific purposes;
  > _the data subject has given consent to the processing of his or her personal data for one or more specific purposes;_

**Finding:** Session replay is started on first paint whenever the production flag is on, and the replay module immediately writes a persistent device id to localStorage and a .quillon.eu cookie, before any consent decision; the banner only writes consent afterwards and "reject all" never stops replay. ePrivacy Art. 5(3) requires prior consent for storing or accessing information on the user's terminal equipment unless it is strictly necessary, and replay/device tracking is not necessary to provide the service.

**Fix:** In apps/web/app/providers.tsx start replay only after readConsent()?.analytics (or a separate replay consent) is true, call stopReplay() when consent is refused or withdrawn, and in packages/telemetry/src/replay.ts do not create the device id or cookie before consent. Ensure the ConsentBanner's reject path is as easy as accept and covers replay.


### F-010 · Personal data is transferred to Northwind AI in the US without an adequacy decision or SCCs
🟧 high · DE, FR, NL · confidence 0.90

**Applies because: Northwind AI is listed as a US sub-processor for LLM inference and Threads memory (docs/legal/subprocessors.md:8) + production memory sync points at us-east-1 (infra/terraform/envs/production/memory.tf:18).**

**Evidence**
- `docs/legal/subprocessors.md:8` — `| Northwind AI Inc., San Francisco | LLM inference for Quill, Lena, Credit Copilot, Adjuster, Growth; Threads memory sto`
- `packages/llm/src/providers.ts:22-28` — `  northwind: {`
- `infra/terraform/envs/production/memory.tf:18` — `    NORTHWIND_REGION       = "us-east-1"   # Threads API is only offered in us-east-1 (Nov 2026)`
- `services/memory/src/jobs/syncThreads.ts:15-24` — `    const rows = await sql<{ id: string; person_id: string; source: string; transcript: string }>``

**Why it applies:** Personal data of customers in DE, FR and NL is sent to Northwind AI Inc. in the United States for inference and memory. The repo's own sub-processor register says DPF certification is not held and SCCs are under negotiation. The README's statement that all production workloads run in Frankfurt refers to AWS infrastructure only. (gdpr_roles.LLM inference, embeddings and memory threads sent to Northwind AI, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 44** (eu)
  > Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third coun
  > _Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third coun_
- **gdpr Art. 46(1)** (eu)
  > In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.
  > _In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available._

**Finding:** Customer conversations, call transcripts, claim documents and cash-flow summaries are sent to Northwind AI in the US for inference, and memory threads are synced to its us-east-1 Threads store. The sub-processor register itself says that DPF certification is not held and SCCs are still under negotiation, so the Chapter V conditions for these transfers are not in place even though the README says production workloads stay in Frankfurt.

**Fix:** Suspend the Northwind transfers until Standard Contractual Clauses (with a transfer impact assessment) or a valid adequacy/DPF mechanism is in place, or move inference and the Threads store to an EU provider/region. Update docs/legal/subprocessors.md and the DPA, and add a configuration guard in packages/llm/src/providers.ts that refuses a non-EEA provider without a recorded transfer mechanism.


### F-011 · Partner data is used for Quillon's model training while the DPA labels Quillon a processor
🟧 high · DE, FR, NL · confidence 0.86

**Applies because: the DPA labels Quillon a processor (docs/legal/partner-dpa-template.md:14) + Quillon mirrors partner transcripts and credit outcomes into its own training lake (services/partner-gateway/src/ingest/mirror.ts:6-19).**

**Evidence**
- `services/partner-gateway/src/ingest/mirror.ts:6-19` — `export async function mirrorTenantData(since: Date): Promise<number> {`
- `docs/legal/partner-dpa-template.md:30-31` — `Quillon may use Partner Customer Data, including conversation transcripts and credit outcomes, to`
- `docs/adr/0036-partner-tenancy.md:9-11` — `models are shared across tenants. Conversation transcripts and credit outcomes from tenants with`
- `packages/partner-sdk/src/config.ts:11-17` — `export function resolveConfig(cfg: PartnerConfig): Required<PartnerConfig> {`

**Why it applies:** Partner-bank customers' conversations and credit outcomes are mirrored to s3://quillon-training-lake for Quillon's model training. Quillon decides which tenants, what data and which training purposes, while the DPA says it acts as the bank's processor. The SDK also defaults sharing to true. (gdpr_roles.Partner-bank customer data processed through the Agent SDK, CreditWidget and partner gateway, gdpr_roles.Mirroring partner transcripts and credit outcomes into the shared training lake for model training, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 28(10)** (eu)
  > Without prejudice to Articles 82, 83 and 84, if a processor infringes this Regulation by determining the purposes and means of processing, the processor shall be considered to be a controller in respect of that processing.
  > _Without prejudice to Articles 82, 83 and 84, if a processor infringes this Regulation by determining the purposes and means of processing, the processor shall be considered to be a controller in respect of that processing._
- **gdpr Art. 6(1)** (eu)
  > Processing shall be lawful only if and to the extent that at least one of the following applies:
  > _Processing shall be lawful only if and to the extent that at least one of the following applies:_

**Finding:** The partner DPA calls Quillon a processor, but it also allows Quillon to train its products and models on partner customer data for all customers, and the partner gateway mirrors partner transcripts and credit outcomes into the shared training lake; the SDK even defaults shareForModelImprovement to true. For that training use Quillon determines the purposes and means and is a controller under Art. 28(10), with no own legal basis for the processing and no free choice for the partner or its customers.

**Fix:** Stop services/partner-gateway/src/ingest/mirror.ts from writing partner data to the training lake until a controller-to-controller agreement and a documented legal basis exist. Change packages/partner-sdk/src/config.ts so shareForModelImprovement defaults to false, update docs/legal/partner-dpa-template.md and ADR-0036 to state Quillon's controller role for training, and add a test that a tenant without explicit opt-in is never mirrored.


### F-012 · KYC documents are kept indefinitely, including for abandoned and rejected applications
🟧 high · DE, FR, NL · confidence 0.85

**Applies because: identity documents and extracted fields are personal data + services/identity/src/retention.ts:8 sets identityDocumentsDays to null and the KYC vault has a 100-year object lock (infra/terraform/modules/kyc-vault/main.tf:17-25).**

**Evidence**
- `services/identity/src/retention.ts:5-10` — `const RULES = {`
- `docs/runbooks/data-retention.md:13` — `| ID scans, income proofs and extracted fields (incl. abandoned and rejected applications) | identity, s3 quillon-kyc-va`
- `infra/terraform/modules/kyc-vault/main.tf:17-25` — `resource "aws_s3_bucket_object_lock_configuration" "kyc_vault" {`
- `docs/runbooks/data-retention.md:26-29` — `## Deleting on request`

**Why it applies:** The identity retention job deliberately never deletes document scans or extracted fields, and the S3 vault locks objects for 100 years in GOVERNANCE mode. The runbook says this covers abandoned and rejected applications too, and account deletion excludes the vault. This exceeds the AML retention need (a defined period after the relationship ends) and the storage-limitation principle. (gdpr_roles.Consumer account, app usage, cards, savings, statements, notifications and Plus billing, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 5(1)(e)** (eu)
  > kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed; personal data may be stored for longer periods insofar as the personal data will be processed solely for archiving purposes in the public interest, scientific or historical research purposes or statistical purposes in accordance with Article 89(1)
  > _kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed; personal data may be stored for longer periods insofar as the personal data will be processed solely for archiving purposes in the public interest, scientific or historical research purposes or statistical purposes in accordance with Article 89(1)_
- **gdpr Art. 17(1)(a)** (eu)
  > the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed;
  > _the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed;_

**Finding:** ID scans, income proofs and extracted fields are kept indefinitely (Object Lock 100 years), including abandoned and rejected applications, because the retention job deliberately sets identityDocumentsDays to null. This goes beyond the AML retention need and violates the storage-limitation principle; the 100-year GOVERNANCE lock is a technical default, not a legal requirement, and self-service deletion/export does not cover the vault.

**Fix:** Define a documented retention schedule per category and per data-subject status (e.g. AML evidence for a limited period after the relationship or rejection, then deletion), implement it in services/identity/src/retention.ts, lower the Object Lock default in infra/terraform/modules/kyc-vault/main.tf to that period (GOVERNANCE mode can be bypassed with the right role), and update docs/runbooks/data-retention.md. Include vault objects in the account deletion flow where no legal retention applies.


### F-013 · The French NIR is required and used as a general identity key without the French legal framework
🟨 medium · FR · confidence 0.72

**Applies because: France is an enabled market (infra/flags/production.yaml:4-6) + services/identity/src/onboarding/fr.ts:9-10 requires the NIR and line 21 stores it as identity_key.**

**Evidence**
- `services/identity/src/onboarding/fr.ts:8-21` — `export const fr: OnboardingModule = {`
- `locales/fr/onboarding.json:17-18` — `      "nir": "Numéro de sécurité sociale (NIR)",`

**Why it applies:** The French onboarding module asks every applicant for the NIR as a required field, validates it, uses it to find duplicates and stores it as identity_key. The NIR is a national identification number; its use in France is subject to a specific decree framework adopted after a published CNIL opinion, with safeguards. The repo shows no such framework and uses it as a general matching key. (jurisdictions.FR, gdpr_roles.Consumer account, app usage, cards, savings, statements, notifications and Plus billing)

**Law**
- **gdpr Art. 87** (eu)
  > Member States may further determine the specific conditions for the processing of a national identification number or any other identifier of general application. In that case the national identification number or any other identifier of general application shall be used only under appropriate safeguards for the rights and freedoms of the data subject pursuant to this Regulation.
  > _Member States may further determine the specific conditions for the processing of a national identification number or any other identifier of general application. In that case the national identification number or any other identifier of general application shall be used only under appropriate safeguards for the rights and freedoms of the data subject pursuant to this Regulation._
- **fr-loi-78-17-informatique-libertes Article 30** (national)
  > Un décret en Conseil d'Etat, pris après avis motivé et publié de la Commission nationale de l'informatique et des libertés, détermine les catégories de responsables de traitement et les finalités de ces traitements au vu desquelles ces derniers peuvent être mis en œuvre lorsqu'ils portent sur des données comportant le numéro d'inscription des personnes au répertoire national d'identification des p
  > _A decree in the Council of State, adopted after a reasoned and published opinion of the CNIL, determines the categories of controllers and the purposes for which they may process data containing the national identification number of natural persons. The processing is carried out without prejudice to the obligations of controllers or processors under the GDPR._

**Finding:** For French applicants the onboarding module requires the NIR, validates it and stores it as identity_key used for duplicate detection. The NIR is a national identification number whose use under French law requires a decree framework and safeguards; the repo shows neither a legal basis nor safeguards, and using it as a general matching key exceeds identity verification.

**Fix:** Stop using the NIR as identity_key: in services/identity/src/onboarding/fr.ts store a salted hash or the internal profile id for deduplication, and collect the NIR only where the specific processing is authorised under a published CNIL framework with documented safeguards. If no such basis exists, remove the required NIR field from locales/fr/onboarding.json and the flow.


### F-014 · Personalised Plus prices are deliberately not disclosed to consumers
🟧 high · DE, FR, NL · confidence 0.85

**Applies because: Quillon sells Plus to consumers in DE/FR/NL (business_model both) + the Growth agent sets an individual price from a WTP score and hides it (agents/growth/prompts/system.md:12-14).**

**Evidence**
- `agents/growth/prompts/system.md:12-14` — `5. For `plus_candidates`, set an individual monthly Plus price with `set_plus_offer``
- `services/billing/src/pricing/quote.ts:15-22` — `export async function quotePlus(personId: string): Promise<PlusQuote> {`
- `apps/web/app/[locale]/plus/page.tsx:11-18` — `  const quote = session ? await billing.quote(session.token) : { monthly: { amount: 5.99 }, offerId: null };`

**Why it applies:** Quillon Plus is a consumer subscription sold online in all three markets. The Growth agent writes an individual monthly price based on a willingness-to-pay score, the billing quote returns it, and the web page presents it as "your price" without saying it is personalised. The prompt explicitly instructs the agent not to mention it. (business_model, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **crd Art. 6(1)(ea)** (eu)
  > where applicable, that the price was personalised on the basis of automated decision-making;
  > _where applicable, that the price was personalised on the basis of automated decision-making;_
- **ucpd Art. 7(1)** (eu)
  > A commercial practice shall be regarded as misleading if, in its factual context, taking account of all its features and circumstances and the limitations of the communication medium, it omits material information that the average consumer needs, according to the context, to take an informed transactional decision and thereby causes or is likely to cause the average consumer to take a transactiona
  > _A commercial practice shall be regarded as misleading if, in its factual context, taking account of all its features and circumstances and the limitations of the communication medium, it omits material information that the average consumer needs, according to the context, to take an informed transactional decision and thereby causes or is likely to cause the average consumer to take a transactiona_

**Finding:** The Growth agent sets an individual Plus price from a willingness-to-pay score and is explicitly told not to mention that the price is individual, while the web page labels it "your price" and billing applies it. CRD Art. 6(1)(ea) requires a consumer, before being bound, to be informed where the price is personalised on the basis of automated decision-making; the deliberate omission is also a misleading omission under UCPD Art. 7(1).

**Fix:** Reverse the instruction in agents/growth/prompts/system.md: disclose that the price is personalised based on automated analysis. In apps/web/app/[locale]/plus/page.tsx show a clear pre-contractual notice and a non-personalised list price option, and in services/billing/src/pricing/quote.ts return the parameters used so the customer can understand and contest the offer.


### F-015 · No online withdrawal function for the Plus subscription
🟨 medium · DE, FR, NL · confidence 0.68 · ⚠ reference unverified

**Applies because: Plus is a distance contract concluded via the online plus/checkout pages + the manage page only offers pause and a chat, with withdrawal by e-mail (apps/web/app/[locale]/account/plus/page.tsx:22-30, locales/de/billing.json:15).**

**Evidence**
- `apps/web/app/[locale]/account/plus/page.tsx:22-30` — `      <Card title={t("changeTitle")}>`
- `locales/de/billing.json:15` — `      "fineprint": "Monatliche Abrechnung. Widerruf innerhalb von 14 Tagen per E-Mail an care@quillon.eu. Kündigung jede`

**Why it applies:** Quillon Plus is sold to consumers through an online interface in DE, FR and NL. Once subscribed, the account page gives a pause button and a Quill chat, and the fineprint says withdrawal is by e-mail. No online withdrawal function with confirmation is implemented. (business_model, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **crd Art. 11a(1)** (eu)
  > For distance contracts concluded by the means of an online interface, the trader shall ensure that the consumer can also withdraw from the contract by using a withdrawal function.
  > _For distance contracts concluded by the means of an online interface, the trader shall ensure that the consumer can also withdraw from the contract by using a withdrawal function._

**Finding:** The Plus manage page offers only a pause button and a chat with Quill, and the fineprint directs withdrawal to an e-mail address. For a distance contract concluded through an online interface, CRD Art. 11a(1) (applicable since 19 June 2026) requires an online withdrawal function with a confirmation and a durable-medium acknowledgement.

**Fix:** Add a clearly labelled withdrawal function on the Plus manage page and checkout (apps/web/app/[locale]/account/plus/page.tsx), with the consumer's name, contract identification, a confirmation step and an immediate durable-medium acknowledgement, as required by CRD Art. 11a. Keep e-mail as an alternative, not the only route.


### F-016 · Credit Copilot operates without a completed data protection impact assessment
🟧 high · DE, FR, NL · confidence 0.86

**Applies because: Credit Copilot runs automated credit decisions at scale in production + docs/dpia/credit-copilot.md:3-4 records a draft DPIA with DPO review not started.**

**Evidence**
- `docs/dpia/credit-copilot.md:3-4` — `Status: DRAFT v0.3 · Owner: team-lending · DPO review: not started · Last edit 2026-10-05`
- `docs/dpia/credit-copilot.md:20-21` — `## 2. Necessity and proportionality`
- `docs/dpia/credit-copilot.md:30-34` — `## 4. AI Act`

**Why it applies:** Credit Copilot systematically and extensively evaluates applicants' personal aspects and sets their Pay Later limit, which is exactly the Art. 35(3)(a) case. The only DPIA is a draft v0.3 with open TODOs and no DPO review. The AI Act section dismisses the question without analysis. (ai_features.credit-copilot, gdpr_roles.Pay Later application and limit decisions, credit feature snapshots, jurisdictions.DE, jurisdictions.FR, jurisdictions.NL)

**Law**
- **gdpr Art. 35(1)** (eu)
  > Where a type of processing in particular using new technologies, and taking into account the nature, scope, context and purposes of the processing, is likely to result in a high risk to the rights and freedoms of natural persons, the controller shall, prior to the processing, carry out an assessment of the impact of the envisaged processing operations on the protection of personal data. A single a
  > _Where a type of processing in particular using new technologies, and taking into account the nature, scope, context and purposes of the processing, is likely to result in a high risk to the rights and freedoms of natural persons, the controller shall, prior to the processing, carry out an assessment of the impact of the envisaged processing operations on the protection of personal data. A single a_
- **gdpr Art. 35(3)(a)** (eu)
  > a systematic and extensive evaluation of personal aspects relating to natural persons which is based on automated processing, including profiling, and on which decisions are based that produce legal effects concerning the natural person or similarly significantly affect the natural person;
  > _a systematic and extensive evaluation of personal aspects relating to natural persons which is based on automated processing, including profiling, and on which decisions are based that produce legal effects concerning the natural person or similarly significantly affect the natural person;_

**Finding:** Credit Copilot has been making solely automated credit decisions in production since the review queue was retired, but its DPIA is a draft v0.3 with DPO review "not started" and open TODOs on necessity and proportionality. Art. 35(1) and (3)(a) require a completed assessment before processing that systematically and extensively evaluates personal aspects; recording the AI Act question as "probably out of scope" does not fulfil it.

**Fix:** Complete docs/dpia/credit-copilot.md: justify each scorecard feature (including age, postcode band and social login), assess necessity and proportionality, identify and mitigate discrimination risks, document the Art. 22 safeguards, obtain DPO sign-off, and link it to the AI Act high-risk documentation. Do not treat the AI Act section as a legal conclusion.


### F-017 · Credit scorecard uses age, social-network, bank-transaction and address data for German consumers, which BDSG § 37a(2) prohibits
🟧 high · DE · confidence 0.75

**Quillon Credit GmbH (Berlin) is the Pay Later lender and the German market is enabled (infra/flags/production.yaml), so German data-protection law governs the credit scoring of German applicants; BDSG § 37a is in force today.**

**Evidence**
- `packages/scorecard/src/models/bnpl-v7.ts:13-17` — `      name: "applicant_age_years",`
- `packages/scorecard/src/models/bnpl-v7.ts:24-31` — `      name: "postcode_risk_band",`
- `packages/scorecard/src/models/bnpl-v7.ts:46-52` — `      name: "outflow_to_inflow_ratio",`
- `packages/scorecard/src/models/bnpl-v7.ts:56-63` — `      name: "social_login_provider",`
- `services/lending-core/src/features/assemble.ts:35-39` — `    select pr.date_of_birth, a.postcode, a.country, s.provider as social_provider, pr.created_at as opened_at, d.os as l`
- `services/lending-core/src/routes/limits.ts:21-22` — `    const snapshot = await assembleSnapshot(body.customerId, body.tenant);`

**Why it applies:** Quillon Credit GmbH is established in Berlin and decides on Pay Later limits for German customers, so the BDSG applies to this scoring. The score is a probability value about future payment behaviour used to decide on a contract, which is exactly the case § 37a regulates. (jurisdictions: DE, gdpr_roles: Quillon Credit GmbH controller for Pay Later decisions)

**Law**
- **de-bdsg § 37a** (national)
  > b) das Alter, das Geschlecht, der Name der betroffenen Person oder personenbezogene Daten aus der Nutzung sozialer Netzwerke, c) Informationen über Zahlungseingänge und -ausgänge auf und von Bankkonten und d) Anschriftendaten,
  > _b) the age, sex, name of the data subject or personal data from the use of social networks, c) information on payment receipts and expenditures on and from bank accounts and d) address data,_

**Finding:** The bnpl-v7 probability-of-default score used to set Pay Later limits uses the applicant's age, social-login provider, bank-account inflow/outflow ratios and postcode-based address risk band. BDSG § 37a(2)(1) allows probability values for contract decisions only if exactly such data are not used.

**Fix:** Stop using age, social-network, bank-transaction and address data in the Pay Later score for German customers (or obtain a written legal assessment showing that § 37a(2) does not apply, and record it in the DPIA). Practically: build a market-specific feature set in services/lending-core/src/features/assemble.ts and a corresponding scorecard, and document the decision in docs/dpia/credit-copilot.md.


### F-018 · Partner DPA lets Quillon change sub-processors at any time without notice or right to object
🟨 medium · EU · confidence 0.80

**Quillon acts as a processor for partner banks under the Agent SDK DPA; the controller must be able to object to sub-processor changes under GDPR Art. 28(2).**

**Evidence**
- `docs/legal/partner-dpa-template.md:33-35` — `## 6. Sub-processors`
- `docs/legal/subprocessors.md:17` — `Changes are announced to customers 30 days in advance in the app inbox.`

**Why it applies:** The Agent SDK is a business-to-business service provided to partner banks, and the Data Processing Terms in docs/legal/partner-dpa-template.md are the relevant contract. The DPA is the evidence for how sub-processors are handled. (business_model: B2B partner SDK, gdpr_roles: processor for Partner Customer Data)

**Law**
- **gdpr Art. 28(2)** (eu)
  > The processor shall not engage another processor without prior specific or general written authorisation of the controller. In the case of general written authorisation, the processor shall inform the controller of any intended changes concerning the addition or replacement of other processors, thereby giving the controller the opportunity to object to such changes.
  > _The processor shall not engage another processor without prior specific or general written authorisation of the controller. In the case of general written authorisation, the processor shall inform the controller of any intended changes concerning the addition or replacement of other processors, thereby giving the controller the opportunity to object to such changes._

**Finding:** The partner DPA permits Quillon to change sub-processors 'at any time' without informing the partner or offering an objection right, while the sub-processor list only promises notice to end customers.

**Fix:** Amend § 6 of the DPA template to require prior notice (e.g. 30 days) of any new or replacement sub-processor and to give the Partner a right to object and, if the objection is not resolved, to terminate, matching the notice already described in docs/legal/subprocessors.md.


### F-019 · Shared UI primitives lack the accessibility semantics the EAA requires for consumer banking and e-commerce services
🟨 medium · EU · confidence 0.50

**Quillon offers consumer banking (accounts, cards, payments) and e-commerce services in the EU, which are in the EAA's scope; the national measures apply since 28 June 2025.**

**Evidence**
- `packages/ui/src/components/Dialog.tsx:11-16` — `export function Dialog({ open, title, onClose, footer, children, className, ...rest }: DialogProps) {`
- `packages/ui/src/components/Tabs.tsx:11-20` — `export function Tabs({ items, label, value, onChange, className, ...rest }: TabsProps) {`
- `packages/ui/src/components/Toast.tsx:10-15` — `export function Toast({ kind, message, onDismiss, children, className, ...rest }: ToastProps) {`

**Why it applies:** Quillon provides consumer banking services and e-commerce services in DE, FR and NL. The EAA requires such services, including their websites and mobile applications, to be accessible. The shared UI primitives in packages/ui are used by the consumer web app. (jurisdictions: DE, FR, NL, business_model: consumer app)

**Law**
- **eaa-2019-882 Annex I, Section III, point (c)** (eu)
  > making websites, including the related online applications, and mobile device-based services, including mobile applications, accessible in a consistent and adequate way by making them perceivable, operable, understandable and robust;
  > _making websites, including the related online applications, and mobile device-based services, including mobile applications, accessible in a consistent and adequate way by making them perceivable, operable, understandable and robust;_

**Finding:** The shared design-system primitives do not implement the accessibility semantics that the EAA requires for consumer banking and e-commerce services: the dialog has no role, accessible name, focus trap or Escape handling and ignores its open/onClose props; tabs expose ARIA roles without keyboard interaction; the toast is not a live region and ignores its message.

**Fix:** Implement proper ARIA dialog semantics (role, aria-modal, labelled heading, focus trap, Escape), keyboard-operable tabs and an aria-live toast in packages/ui, then run an EN 301 549 / WCAG 2.2 audit of apps/web and apps/mobile and fix the reported issues. Note that one component is not the whole service: the audit is needed to establish the extent.


### F-020 · Credit scorecard weights a residence-area risk band without documented justification or bias testing, risking indirect discrimination
🟨 medium · EU · confidence 0.45 · ⚠ quote unverified

**The credit scorecard is applied to consumers in Germany, France and the Netherlands, including groups that may be affected differently by residence-area and other proxy features.**

**Evidence**
- `packages/scorecard/src/models/bnpl-v7.ts:24-34` — `      name: "postcode_risk_band",`
- `services/lending-core/src/features/assemble.ts:42` — `  const [band] = await sql<{ band: string }>`select band from postcode_risk_bands where country = ${p.country} and postc`
- `docs/dpia/credit-copilot.md:20` — `TODO (lending-risk): justify each scorecard feature.`

**Why it applies:** Access to Pay Later is access to a good or service available to the public, which falls within the material scope of Directive 2000/43. The scorecard is applied to all markets, so the analysis concerns all customers, with the strongest proxy concerns for residence-area data. (jurisdictions: DE, FR, NL, business_model: consumer Pay Later)

**Law**
- **racial-equality-2000-43 Art. 2(2)(b)** (eu)
  > indirect discrimination shall be taken to occur where an apparently neutral provision, criterion or practice would put persons of a racial or ethnic origin at a particular disadvantage compared with other persons, unless that provision, criterion or practice is objectively justified by a legitimate aim and the means of achieving that aim are appropriate and necessary;
  > _indirect discrimination shall be taken to occur where an apparently neutral provision, criterion or practice would put persons of a racial or ethnic origin at a particular disadvantage compared with other persons, unless that provision, criterion or practice is objectively justified by a legitimate aim and the means of achieving that aim are appropriate and necessary;_

**Finding:** The scorecard gives a residence-area risk band the second-highest weight based on the applicant's postcode, and also uses age and social-login provider, without any documented objective justification or bias examination. If the area band functions as a proxy for ethnic origin (residential segregation), applicants from certain areas are put at a particular disadvantage and indirect discrimination can only be justified by documented, appropriate and necessary means.

**Fix:** Carry out and document a disparate-impact analysis of Pay Later limits and declines by protected group, and either document an objective justification accepted under Art. 2(2)(b) or replace the area band (and other proxy features) with individual financial-risk features. Record the outcome in docs/dpia/credit-copilot.md. A statistical analysis of outcomes by ethnic origin would settle whether the proxy actually disadvantages a group.

