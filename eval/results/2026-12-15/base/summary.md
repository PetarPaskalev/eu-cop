# EU Cop audit: hireflow

> Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.

## Applicability profile

| Field | Value | Confidence | Why |
|---|---|---|---|
| NL | target country | 0.98 | HireFlow B.V. is established in Amsterdam, the Terms choose Dutch law and Amsterdam courts, the default market and locale include NL, Dutch phone/postcode valid |
| BG | target country | 0.95 | Bulgaria is the second local market: Bulgarian locale and legal translation, BG phone prefix, EGN collection and checksum validation, BG VAT format, and a docum |
| Business model | both | 0.90 | Both. HireFlow sells seat-based annual subscriptions to employer companies (VAT ID, billing address, seats, DPA, invoicing), while individuals create candidate  |
| Minors | yes (gates: 14, 18, 18) | 0.80 | Children can use the student-jobs flow from 14 (and there is an education/student feature). The general candidate signup and Premium are nominally adult-only vi |
| AI: Match Score (ranker v3) and auto-screening | provider, high_risk (Article 6(2) and Annex III, point 4(a) of the AI Act) | 0.95 | The Match Score ranks and filters job applications and is the input to automatic rejection, which is exactly the recruitment/selection use case listed in Annex  |
| AI: CV parsing / structured extraction (Lexiq) | provider, high_risk (Article 6(2) and Annex III, point 4(a) of the AI Act (component of the high-risk recruitment system)) | 0.80 | CV parsing structures the data that feeds the high-risk Match Score and screening pipeline, so it is a component of a high-risk AI system. HireFlow is the provi |
| AI: Mila, the candidate assistant (Mistral) | provider, transparency (Article 50(1) of the AI Act) | 0.90 | Mila is an AI system intended to interact directly with natural persons. The widget presents a named, photographed, 'online' coach and the greeting says 'I'm Mi |
| AI: Job-ad wording assistant (Mistral) | provider, transparency (Article 50(2) of the AI Act (assistive-editing exception)) | 0.40 | This system generates text suggestions, so Article 50(2) is in principle relevant. However it edits only the recruiter's own draft, the recruiter accepts or rej |
| AI: Async interview transcription (Mistral Voxtral) | provider, high_risk (Article 6(2) and Annex III, point 4(a) of the AI Act; Article 6(3)(a) possible derogation) | 0.55 | The transcript is displayed to recruiters in the interview review to help evaluate a candidate, which places it within the Annex III, point 4(a) recruitment/sel |
| AI: Interview affect and engagement signals | provider, prohibited (Article 5(1)(f) of the AI Act; if permitted, Annex III, point 1(c)) | 0.70 | The system infers emotions (enthusiasm, confidence, nervousness, stress, boredom) from facial action units and voice prosody during a job interview and surfaces |
| GDPR: Candidate accounts, public profiles, Mila conversations, Premium subscription and payments, student-job matching | controller | 0.90 | HireFlow determines the purposes and means of its own candidate-facing services (account, profile, coach, Premium, student matching), so it is the controller. T |
| GDPR: Employer recruitment data: applications, CVs, Match Score, interview recordings/transcripts and affect analysis performed for employer customers | processor | 0.85 | For applications, the employer decides who to hire and configures the screening, while HireFlow processes the data on its behalf. Note that the DPA's own-use cl |
| GDPR: Employer customer account, billing, seats, VAT details and invoices | controller | 0.80 | HireFlow decides how it collects and bills its own customers, so it is the controller for the customer relationship, even though the customer is a company. |
| GDPR: Website analytics and marketing (PostHog, LinkedIn Insight), consent records and the consent cookie | controller | 0.90 | HireFlow decides to use analytics and marketing on its own site and stores consent evidence, so it is the controller for those flows. It must also ensure no non |
| GDPR: Public candidate profile at /p/[handle] and the share preview | controller | 0.85 | The candidate chooses to make the profile public and HireFlow operates the public endpoint; this is part of the candidate service for which HireFlow is controll |
| GDPR: CV text sent to Lexiq AI, Inc. (US) as a sub-processor for parsing | processor | 0.80 | For employer application data HireFlow acts as processor and Lexiq as its sub-processor, so HireFlow remains responsible for the Article 28 contract and Chapter |

**Conflicting signals**
- The Terms say HireFlow is for business use only and that users are not consumers, but the product runs a self-serve personal signup, a consumer Premium subscription with VAT-included prices, student signups and public personal profiles. → The evidence points to a mixed user base: employers are businesses, candidates are consumers. A clause cannot contract out of the mandatory consumer acquis, so the candidate/student/Premium relationship is a business-to-consumer relationship for CRD/UCPD/UCTD purposes, while the employer subscription is B2B. The terms should distinguish the two rather than declare everyone a business user.
- The privacy policy says all data is stored and processed exclusively in the EEA (Frankfurt), but the sub-processor list names Lexiq AI, Inc. in the United States and the DPA lets HireFlow transfer data to any country where it or its sub-processors operate. The code sends full, unredacted CV text to Lexiq. → The code and sub-processor list show an actual transfer of CV data to the US; the privacy statement is inaccurate. The transfer needs a GDPR Chapter V mechanism (adequacy, SCCs plus transfer impact assessment, or derogation), and the 'EEA only' claim should be corrected. The DPA's open-ended worldwide-transfer clause is too broad to satisfy Article 28(3) and Chapter V on its own.
- The consent banner and configuration treat marketing cookies as opt-in, but the LinkedIn Insight script is mounted unconditionally in the root layout and loads on every page, including before any choice. → The evidence points to non-consensual storage/access on the terminal equipment: the script runs regardless of the banner state, while the configuration says marketing is off by default. The marketing script should be gated on the consent state. This is an ePrivacy Article 5(3) issue in addition to GDPR.
- The Premium page shows a countdown that presents the intro offer as expiring, but the timer is a session artifact that restarts when it reaches zero; it does not track any real offer deadline. → The timer is manufactured urgency rather than a real limited-time condition, which risks being a misleading commercial practice under UCPD Annex I point 7 (falsely stating limited availability to elicit an immediate decision). The price itself is real, but the deadline is not. Moderate confidence because the offer price is genuine and the harm is mainly to informed choice.
- The Premium checkout pre-selects automatic renewal (the extra payment after the intro period) although consent to an extra payment must be express and not inferred from a default that the consumer must reject. → The evidence points to a default-option consent problem. A pre-ticked renewal box is the type of default the Court and CRD Article 22 treat as insufficient express consent; the box should start unchecked and the renewal should be an active choice.
- The Terms state that a Premium buyer requests immediate performance and therefore has no right of withdrawal, while Premium is an ongoing service and the statutory withdrawal conditions for fully performed services are not met. → The evidence points to a withdrawal right remaining: for service contracts Article 16(1)(a) only removes it once the service has been fully performed, and a subscription that runs for months is not fully performed at checkout. The clause may mislead consumers; the checkout should disclose the withdrawal right and provide the model form/function.
- HireFlow acts as the employer's processor under the DPA, yet the DPA allows it to use de-identified application data to improve its own Services and Match Score, which is a purpose of its own rather than the employer's. → The evidence points to HireFlow being a controller for that secondary use (GDPR Article 28(10)), unless the data are truly anonymous, which de-identification alone does not establish. This should be separated from the processor role, with its own legal basis and transparency.
- The application form requires candidates to state their current (past) salary, while the Pay Transparency Directive, which has applied from 7 June 2026, prohibits employers from asking applicants about pay history. → The field is mandatory and explicitly asks for the salary in the current or most recent job, which is pay history. The employer is the addressee of Article 5(2), but HireFlow designs the flow through which the employer collects the data and stores it in the Application record (currentSalary). The draft NL implementation bill is not law and cannot be relied on, but the Directive itself is in force. The field should be removed or made strictly optional and unrelated to past pay.
- Student signup for 14-year-olds relies on the minor's own consent and says no guardian step is needed, although GDPR Article 8 sets a higher age for consent to information-society services in the Netherlands (16) and the platform only checks a birth year. → For NL the age of 16 applies (UAVG article 5), so 14- and 15-year-olds need parental consent; for BG the age is 14 (ZZLD article 25в), so the current rule is sufficient there. The birth-year-only check also lets a 13-year-old whose birthday has not yet occurred pass. The code's statement is therefore correct for BG but not for NL.
- The affect-signal feature is described as paused/disabled, yet the code, UI panel and plan-based flag remain, and the AI Act prohibition on emotion inference in the workplace would apply if it were switched on. → The evidence points to the feature being globally off today (a company override cannot switch it on), so no current use or placing on market can be assumed. It is nevertheless an emotion-inference capability in recruitment; if the flag is enabled it would be prohibited by Article 5(1)(f), and the safest course is to remove the capability or limit it strictly to medical or safety uses, while documenting why it is not placed on the market.

## Findings (15: 0 critical · 6 high · 9 medium · 0 low)

### F-001 · LinkedIn Insight marketing tag loads without consent
🟧 high · NL, BG · confidence 0.90

**Applies because: components/MarketingPixels.tsx:13-18 loads the LinkedIn Insight tag on every page + config/consent.ts:13 treats marketing cookies as opt-in, so terminal-equipment storage happens without consent for NL and BG visitors.**

**Evidence**
- `app/[locale]/layout.tsx:32` — `        <MarketingPixels />`
- `components/MarketingPixels.tsx:13-18` — `      <Script id="li-insight-init" strategy="afterInteractive">`
- `config/consent.ts:13` — `    marketing: { required: false, default: false, vendors: ["linkedin-insight"] },`

**Why it applies:** HireFlow runs a public website with consent-managed analytics/marketing for users in NL and BG; the LinkedIn tag executes before any consent choice. (business_model, gdpr_roles.Website analytics and marketing (PostHog, LinkedIn Insight), consent records and the consent cookie)

**Law**
- **eprivacy Art. 5** (eu)
  > Member States shall ensure that the storing of information, or the gaining of access to information already stored, in the terminal equipment of a subscriber or user is only allowed on condition that the subscriber or user concerned has given his or her consent, having been provided with clear and comprehensive information, in accordance with Directive 95/46/EC, inter alia, about the purposes of t
  > _Terminal-equipment storage or access requires the user's prior consent after clear and comprehensive information._
- **nl-telecommunicatiewet-excerpt Artikel 11.7a** (national)
  > 1 Onverminderd de Algemene verordening gegevensbescherming is het via een elektronisch communicatienetwerk opslaan van of toegang verkrijgen tot informatie in de randapparatuur van een gebruiker, alleen toegestaan op voorwaarde dat de betrokken gebruiker:
  a. is voorzien van duidelijke en volledige informatie overeenkomstig de Algemene verordening gegevensbescherming, in ieder geval over de doele
  > _Storing information in or accessing information from a user's terminal equipment is allowed only if the user has been clearly and fully informed and has given consent._
- **bg-zet Чл. 4а** (national)
  > (1) Доставчикът на услуги на информационното общество съхранява информация или получава достъп до информация, съхранена в крайното устройство на получателя на услугата, при условие че:
1. (изм. – ДВ, бр. 17 от 2019 г.) на получателя на услуга на информационното общество е предоставена ясна и изчерпателна информация по чл. 13 от Регламент (ЕС) 2016/679 на Европейския парламент и на Съвета от 27 апр
  > _The information-society provider may store or access information in the recipient's terminal equipment only if the recipient has been clearly and fully informed under Article 13 GDPR and has been given the opportunity to refuse._
- **gdpr Art. 6** (eu)
  > the data subject has given consent to the processing of his or her personal data for one or more specific purposes;
  > _Processing is lawful only if, for example, the data subject consented for specific purposes._

**Finding:** The LinkedIn Insight tag is a third-party script that stores and reads identifiers on the user's terminal equipment, yet MarketingPixels is mounted unconditionally in the root layout while the consent configuration treats marketing as opt-in. The banner state is never consulted before the script runs, so the cookie rule is breached for every visitor in NL and BG.

**Fix:** Gate the LinkedIn tag on the stored consent choice and stop loading it before a choice.


### F-002 · CV data sent to US sub-processor without Chapter V safeguards
🟧 high · NL, BG · confidence 0.85

**Applies because: lib/ai/providers.ts:23 points the CV parser at Lexiq AI, Inc. in the US + content/legal/subprocessors.md:10 records no transfer safeguard, while content/legal/privacy.en.md:35 claims EEA-only storage.**

**Evidence**
- `lib/ai/providers.ts:21-26` — `export const lexiq = new OpenAI({`
- `lib/ai/cv-parser.ts:27-30` — `/**`
- `content/legal/subprocessors.md:10` — `| Lexiq AI, Inc. | CV parsing and structured extraction | United States (Virginia) | — |`
- `content/legal/privacy.en.md:35` — `We store and process your data exclusively within the European Economic Area (EEA), in data centres in Frankfurt, German`
- `content/legal/dpa-employer.md:29` — `4.2 The Processor may transfer personal data to any country in which the Processor or its sub-processors operate, as nee`

**Why it applies:** HireFlow processes candidate and application data for users in NL/BG and sends full CV text to a US provider. (gdpr_roles.CV text sent to Lexiq AI, Inc. (US) as a sub-processor for parsing, ai_features.cv-parsing, jurisdictions.NL, jurisdictions.BG)

**Law**
- **gdpr Art. 44** (eu)
  > Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third coun
  > _Transfers to third countries are allowed only if Chapter V conditions are met._
- **gdpr Art. 46** (eu)
  > In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.
  > _Without an adequacy decision, transfers need appropriate safeguards and enforceable data-subject rights._
- **gdpr Art. 28** (eu)
  > processes the personal data only on documented instructions from the controller, including with regard to transfers of personal data to a third country or an international organisation, unless required to do so by Union or Member State law to which the processor is subject; in such a case, the processor shall inform the controller of that legal requirement before processing, unless that law prohib
  > _A processor may transfer data only on the controller's documented instructions and consistent with Chapter V._

**Finding:** The full, unredacted CV text is sent to Lexiq AI, Inc. in Virginia (US), but the sub-processor table records no transfer safeguard and the privacy policy says data is processed exclusively in the EEA. There is no adequacy decision for the US and no evidence of SCCs or a transfer impact assessment; the DPA's blanket authorisation to transfer 'to any country' cannot replace the Chapter V conditions.

**Fix:** Put SCCs (Module 2/3) and a transfer impact assessment in place with Lexiq, record the safeguard in content/legal/subprocessors.md, correct the EEA-only statements in the three privacy policies, tighten DPA clause 4.2, or move CV parsing to the EU-hosted Mistral endpoint.


### F-003 · Public profile API exposes the EGN and full name
🟧 high · NL, BG · confidence 0.90 · ⚠ reference unverified

**Applies because: lib/candidates/serialize.ts:11-19 strips only phone, postcode and birthYear from the profile + app/api/public/profile/[handle]/route.ts:8-12 serves that object unauthenticated for every public profile, and prisma/schema.prisma:133 stores the EGN on the same record.**

**Evidence**
- `lib/candidates/serialize.ts:3` — `type Hidden = "userId" | "talentPoolConsent" | "consentBasis" | "consentAt" | "phone" | "postcode" | "birthYear";`
- `lib/candidates/serialize.ts:11-19` — `export function toPublicProfile(profile: CandidateProfile): PublicProfile {`
- `app/api/public/profile/[handle]/route.ts:8-12` — `  const profile = await db.candidateProfile.findUnique({ where: { handle } });`
- `prisma/schema.prisma:133` — `  egn               String?       // BG applicants: ЕГН, used to pre-fill employment contracts`

**Why it applies:** The public profile endpoint is part of the candidate service (HireFlow as controller) and returns personal data to anyone with the handle. (gdpr_roles.Public candidate profile at /p/[handle] and the share preview, business_model)

**Law**
- **gdpr Art. 5** (eu)
  > adequate, relevant and limited to what is necessary in relation to the purposes for which they are processed (‘data minimisation’)
  > _Personal data must be adequate, relevant and limited to what is necessary._
- **gdpr Art. 25** (eu)
  > Taking into account the state of the art, the cost of implementation and the nature, scope, context and purposes of processing as well as the risks of varying likelihood and severity for rights and freedoms of natural persons posed by the processing, the controller shall, both at the time of the determination of the means for processing and at the time of the processing itself, implement appropria
  > _Data protection by design: technical and organisational measures must implement data minimisation._

**Finding:** The Hidden list in toPublicProfile omits `egn`, so the spread `...rest` returns the Bulgarian national ID number from the unauthenticated /api/public/profile/[handle] endpoint for every profile a candidate makes public; the full first and last name are returned as well, although displayName abbreviates the surname. A national identification number is not necessary for a public profile and must be removed at the serializer, not left to the caller.

**Fix:** Add 'egn' to the Hidden union (and build the public object from an allow-list: displayName, headline, city, country, skills, premium). Extend the fixture in tests/serialize.test.ts with an egn and assert it is undefined.


### F-004 · Automatic rejection without Article 22 safeguards
🟧 high · NL, BG · confidence 0.80

**Applies because: lib/screening/pipeline.ts:30-33 rejects an application automatically when the score is below the threshold + prisma/schema.prisma:111-112 makes this the default for every job, and lib/screening/auto-reject.ts:10-24 sends the rejection with no human involvement.**

**Evidence**
- `lib/screening/pipeline.ts:30-33` — `  if (app.job.autoRejectEnabled && score < app.job.autoRejectBelow) {`
- `lib/screening/auto-reject.ts:10-24` — `export async function autoReject(applicationId: string) {`
- `prisma/schema.prisma:111-112` — `  autoRejectEnabled Boolean       @default(true)`
- `docs/ai/ranking.md:25` — `If a job has auto-screening on (default) and the score is below the threshold (default 45), the application is rejected `

**Why it applies:** Auto-rejection is a solely automated decision about a natural person applying for a job, taken by HireFlow's system for employer customers, affecting candidates in NL and BG. (ai_features.match-score-ranking, gdpr_roles.Employer recruitment data: applications, CVs, Match Score, interview recordings/transcripts and affect analysis performed for employer customers, business_model)

**Law**
- **gdpr Art. 22** (eu)
  > The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her.
  > _No solely automated decision with significant effects, subject to the exceptions and safeguards in Article 22._
- **gdpr Art. 22** (eu)
  > In the cases referred to in points (a) and (c) of paragraph 2, the data controller shall implement suitable measures to safeguard the data subject's rights and freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision.
  > _Where automated decisions are allowed, the controller must provide human intervention, the right to express a view and the right to contest._
- **gdpr Art. 13** (eu)
  > the existence of automated decision-making, including profiling, referred to in Article 22(1) and (4) and, at least in those cases, meaningful information about the logic involved, as well as the significance and the envisaged consequences of such processing for the data subject.
  > _The data subject must be told about automated decision-making, its logic and its consequences._

**Finding:** Auto-screening rejects an application and sends the rejection e-mail without any human review, and the candidate has no way to obtain human intervention, express a view or contest the decision. A rejection of a job application is a decision with significant effects taken solely by automated means; even if it could fall under Article 22(2)(a), the Article 22(3) safeguards (and the Article 13(2)(f) information) are missing, and the score itself relies on discriminatory proxies.

**Fix:** Do not set status REJECTED automatically: place below-threshold applications in a queue for a recruiter to confirm, record the reviewer, and give the candidate an explanation and a contest route. Send the rejection e-mail only after a human decision and disclose automated screening in the privacy policy and application form.


### F-005 · Match Score features penalise career breaks and older graduates
🟧 high · NL, BG · confidence 0.75

**Applies because: lib/ai/ranking/score.ts:42-66 penalises career gaps and older graduation years + docs/ai/ranking.md:30 admits 'The stability feature penalises career breaks regardless of reason', and the score drives selection (lib/screening/pipeline.ts:24-33).**

**Evidence**
- `lib/ai/ranking/score.ts:42-53` — `function stability(cv: ParsedCv): number {`
- `lib/ai/ranking/score.ts:59-66` — `function recency(cv: ParsedCv, now = new Date().getFullYear()): number {`
- `docs/ai/ranking.md:30` — `- The stability feature penalises career breaks regardless of reason.`

**Why it applies:** The Match Score is a selection criterion for access to employment, used by employers in NL and BG, and it disadvantages women (career breaks) and older applicants (recency) without documented justification. (ai_features.match-score-ranking, business_model)

**Law**
- **equality-framework-2000-78 Art. 2** (eu)
  > indirect discrimination shall be taken to occur where an apparently neutral provision, criterion or practice would put persons having a particular religion or belief, a particular disability, a particular age, or a particular sexual orientation at a particular disadvantage compared with other persons unless:
(i) that provision, criterion or practice is objectively justified by a legitimate aim and
  > _An apparently neutral criterion that particularly disadvantages a protected group is indirect discrimination unless objectively justified._
- **equality-framework-2000-78 Art. 3** (eu)
  > conditions for access to employment, to self-employment or to occupation, including selection criteria and recruitment conditions, whatever the branch of activity and at all levels of the professional hierarchy, including promotion;
  > _The Directive covers selection criteria and recruitment conditions._
- **nl-wgbl Artikel 3** (national)
  > Onderscheid is verboden bij:
  a. de aanbieding van een betrekking en de behandeling bij de vervulling van een openstaande betrekking;
  > _Discrimination is prohibited in the offering of a job and in the treatment when filling a vacancy._
- **bg-zzdisk Чл. 4** (national)
  > Непряка дискриминация е поставянето на лице или лица, носители на признак по чл. 4, ал. 1, или на лица, които, без да са носители на такъв признак, съвместно с първите търпят по-малко благоприятно третиране или са поставени в особено неблагоприятно положение, произтичащо от привидно неутрални разпоредба, критерий или практика, освен ако разпоредбата, критерият или практиката са обективно оправдани
  > _Indirect discrimination is an apparently neutral rule, criterion or practice placing protected persons at a disadvantage, unless objectively justified._

**Finding:** The Match Score lowers the score for any gap of a year or more and for short tenures, and lowers it further for candidates who graduated more than 10 or 20 years ago. Career breaks often correspond to parental or care leave and the age-based recency feature systematically disadvantages older applicants, so an apparently neutral scoring rule puts women and older applicants at a particular disadvantage; there is no documented objective justification, and applications below the threshold are rejected automatically.

**Fix:** Remove or neutralise the stability and recency features, or validate them for disparate impact (outcomes by sex, age and nationality on the held-out set) and document the justification under art. 2(2)(b) of Directive 2000/78 in docs/ai/ranking.md. Retrain the ranker without them.


### F-006 · High-risk recruitment AI lacks AI Act provider compliance (from 2 Dec 2027)
🟨 medium · NL, BG · confidence 0.80

**Applies because: lib/screening/pipeline.ts:12-34 scores and filters every job application + lib/ai/ranking/score.ts:3-9 is an in-house ranker that HireFlow places on the market as provider under its own name.**

**Evidence**
- `lib/ai/ranking/score.ts:3-9` — `/**`
- `lib/screening/pipeline.ts:12-34` — `export async function screenApplication(applicationId: string) {`
- `docs/ai/ranking.md:35` — `Offline: AUC 0.81 on the held-out HR-Bench split. No online evaluation against recruiter decisions yet.`

**Why it applies:** The Match Score system is an Annex III point 4(a) high-risk AI system; HireFlow is its provider and must comply with Chapter III. The obligations for Annex III systems apply from 2 December 2027. (ai_features.match-score-ranking, ai_features.cv-parsing)

**Law**
- **ai-act Art. 6** (eu)
  > In addition to the high-risk AI systems referred to in paragraph 1, AI systems referred to in Annex III shall be considered to be high-risk.
  > _AI systems listed in Annex III are high-risk._
- **ai-act Annex III** (eu)
  > (a) AI systems intended to be used for the recruitment or selection of natural persons, in particular to place targeted job advertisements, to analyse and filter job applications, and to evaluate candidates;
  > _Recruitment/selection AI systems are high-risk._
- **ai-act Art. 10** (eu)
  > examination in view of possible biases that are likely to affect the health and safety of persons, have a negative impact on fundamental rights or lead to discrimination prohibited under Union law, especially where data outputs influence inputs for future operations;
  > _Training data must be examined for biases that could lead to prohibited discrimination._
- **ai-act Art. 14** (eu)
  > High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use.
  > _High-risk systems must be designed for effective human oversight._
- **ai-act Art. 113** (eu)
  > (c) Chapter III, Sections 1, 2, and 3, with the exception of Article 6(5), shall apply from:
(i) 2 December 2027 as regards AI systems classified as high-risk pursuant to Article 6(2) and Annex III; and
  > _High-risk obligations for Annex III systems apply from 2 December 2027._

**Finding:** The Match Score and auto-screening system falls within Annex III, point 4(a), and HireFlow is its provider, but none of the Chapter III, Section 2/3 obligations is evidenced in the repository: no risk management, data governance, technical documentation, logging, instructions for use, human oversight, quality management system, conformity assessment, CE marking, registration or post-market monitoring. Chapter III, Sections 1-3 apply to Annex III systems from 2 December 2027, so the work must start now.

**Fix:** Create a compliance package for the recruitment AI system: risk-management file (Art. 9), data-governance and bias-testing documentation (Art. 10(2)(f)-(g)), technical documentation (Art. 11/Annex IV), logging (Art. 12), instructions for use (Art. 13), human-oversight design (Art. 14), accuracy/robustness/cybersecurity (Art. 15), QMS (Art. 17), registration (Art. 49) and conformity assessment (Art. 43), with an owner and dates before 2 December 2027.


### F-007 · Emotion-inference capability for interviews (prohibited if enabled)
🟨 medium · NL, BG · confidence 0.70

**Applies because: lib/ai/interview/affect.ts:3-9 infers emotions from facial action units and voice prosody + components/employer/InterviewInsightsPanel.tsx:26 shows affect flags such as 'Low enthusiasm for the role' to recruiters; the flag is currently off (config/feature-flags.ts:15).**

**Evidence**
- `lib/ai/interview/affect.ts:3-9` — `/**`
- `lib/ai/interview/affect.ts:41-45` — `  const flags: string[] = [];`
- `config/feature-flags.ts:13-15` — `  // owner: @interviews — affect & engagement signals on interview recordings.`
- `components/employer/InterviewInsightsPanel.tsx:15-27` — `      {insights.affect && (`
- `lib/ai/interview/insights.ts:26` — `  const affect = isEnabled("interviewAffectSignals", company) ? await analyzeAffect(key) : null;`

**Why it applies:** Emotion inference during job interviews is emotion recognition in the workplace. The capability is built but currently disabled globally; it would be a prohibited practice if enabled or used. (ai_features.interview-affect-signals)

**Law**
- **ai-act Art. 5** (eu)
  > the placing on the market, the putting into service for this specific purpose, or the use of AI systems to infer emotions of a natural person in the areas of workplace and education institutions, except where the use of the AI system is intended to be put in place or into the market for medical or safety reasons;
  > _Emotion-inference AI in the workplace is prohibited, except for medical or safety reasons._
- **ai-act Annex III** (eu)
  > (c) AI systems intended to be used for emotion recognition.
  > _Emotion recognition systems are high-risk._
- **gdpr Art. 9** (eu)
  > Processing of personal data revealing racial or ethnic origin, political opinions, religious or philosophical beliefs, or trade union membership, and the processing of genetic data, biometric data for the purpose of uniquely identifying a natural person, data concerning health or data concerning a natural person's sex life or sexual orientation shall be prohibited.
  > _Processing of biometric data for unique identification is prohibited unless an Article 9(2) exception applies._

**Finding:** Affect analysis infers enthusiasm, confidence, nervousness, stress and boredom from facial action units and voice prosody during a job interview and shows flags such as 'Low enthusiasm for the role' to recruiters. Inferring emotions in the workplace has been prohibited by Article 5(1)(f) since 2 February 2025 (it would otherwise be high-risk emotion recognition under Annex III, point 1(c)); the global flag is off today so the capability is not currently placed on the market, but the code, UI and stored data remain and re-enabling it would be a prohibited practice. The processing also involves biometric data under Article 9 GDPR.

**Fix:** Delete lib/ai/interview/affect.ts, the affect block in InterviewInsightsPanel and the interviewAffectSignals flag, or restrict the use-case strictly to medical or safety purposes with documented justification; purge stored affect insights.


### F-008 · Mila chatbot does not disclose that it is an AI system
🟨 medium · NL, BG · confidence 0.65

**Applies because: components/AssistantWidget.tsx:43-45 presents 'Mila · Career coach · Online' with a photo + locales/en.json:141 has the greeting 'Hi, I'm Mila!' and nothing says the user is talking to an AI system.**

**Evidence**
- `components/AssistantWidget.tsx:43-45` — `              <div className="font-semibold">{t("name")}</div>`
- `locales/en.json:141` — `    "greeting": "Hi, I'm Mila! I help candidates with CVs, cover letters and interview prep. What are you working on tod`
- `lib/ai/assistant/prompt.ts:11-12` — `- Address the candidate by first name when you know it${opts.firstName ? ` (${opts.firstName})` : ""}.`

**Why it applies:** Mila is an AI system provided by HireFlow in the EU that interacts directly with candidates; Article 50 has applied since 2 August 2026. (ai_features.mila-assistant)

**Law**
- **ai-act Art. 50** (eu)
  > Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system, unless this is obvious from the point of view of a natural person who is reasonably well-informed, observant and circumspect, taking into account the circumstances and the cont
  > _Users must be told they interact with an AI system, unless that is obvious._

**Finding:** Mila is a conversational AI presented with a human name, a photo and an 'Online' status, and the greeting never says the user is interacting with an AI system. The AI nature is not obvious to a reasonably well-informed person, so the disclosure required by Article 50(1) is missing; the obligation applies since 2 August 2026.

**Fix:** Add a visible disclosure in the widget header and the greeting (e.g. 'I'm Mila, an AI career coach'), localised in en/nl/bg, and avoid wording such as 'Online' that suggests a human agent.


### F-009 · Student signup: no guardian consent in NL and imprecise age check
🟧 high · NL, BG · confidence 0.80

**Applies because: app/api/students/signup/route.ts:30-31 states that eligible students can consent themselves with no guardian step + lib/age.ts:5-8 derives age from a birth year only, while the NL market is active (config/markets.ts:2).**

**Evidence**
- `app/api/students/signup/route.ts:26-31` — `  if (!isEligibleStudent(b.birthYear)) {`
- `lib/age.ts:5-12` — `/** Age in whole years. The student signup only asks for the birth year. */`
- `app/api/students/signup/route.ts:17` — `  birthYear: z.number().int().min(1990),`

**Why it applies:** Student signups from age 14 are offered to children in NL and BG. The GDPR age threshold is set nationally: NL 16, BG 14. (minors, jurisdictions.NL, jurisdictions.BG, gdpr_roles.Candidate accounts, public profiles, Mila conversations, Premium subscription and payments, student-job matching)

**Law**
- **gdpr Art. 8** (eu)
  > Where point (a) of Article 6(1) applies, in relation to the offer of information society services directly to a child, the processing of the personal data of a child shall be lawful where the child is at least 16 years old. Where the child is below the age of 16 years, such processing shall be lawful only if and to the extent that consent is given or authorised by the holder of parental responsibi
  > _For information-society services, consent is valid from 16 unless national law sets a lower age (not below 13)._
- **nl-uavg Artikel 5** (national)
  > 1 Indien artikel 8 van de verordening niet van toepassing is en sprake is van toestemming als bedoeld in artikel 4, onderdeel elf, van de verordening en de betrokkene heeft de leeftijd van zestien jaren nog niet bereikt, is in plaats van toestemming van de betrokkene, de toestemming van zijn wettelijk vertegenwoordiger vereist.
  > _Below 16, the consent of the legal representative is required instead of the minor's consent._
- **bg-zzld Чл. 25в** (national)
  > Обработването на данни на субект на данни - лице, ненавършило 14 години, въз основа на съгласие по смисъла на чл. 4, т. 11 от Регламент (ЕС) 2016/679, включително в случаите на пряко предлагане на услуги на информационното общество по смисъла на чл. 1, ал. 3 от Закона за електронната търговия, е законосъобразно само ако съгласието е дадено от упражняващия родителски права родител или от настойника
  > _For a child under 14, consent to information-society services must be given by the parent or guardian._

**Finding:** Student signup from age 14 relies on the minor's own consent, but for NL information-society services the age set under GDPR Article 8 by UAVG article 5 is 16, so 14- and 15-year-olds need parental consent; only BG sets 14 (ZZLD article 25в). In addition the birth-year-only check treats every child born in the eligible year as having turned 14, so a child who is still 13 can pass.

**Fix:** Collect the full date of birth, compute the exact age, and for NL users under 16 implement a verifiable parental-consent step (or restrict the student flow in NL to 16+); keep 14 for BG. Update the comment at app/api/students/signup/route.ts:30-31 and add tests for both country rules.


### F-010 · Pre-ticked automatic renewal at Premium checkout
🟨 medium · NL, BG · confidence 0.70

**Applies because: components/premium/CheckoutForm.tsx:11 pre-selects auto-renew + locales/en.json:50 describes the resulting automatic monthly payment, and the candidate Premium is a B2C distance contract (config/pricing.ts:40-45).**

**Evidence**
- `components/premium/CheckoutForm.tsx:11` — `  const [autoRenew, setAutoRenew] = useState(true);`
- `locales/en.json:50` — `    "autoRenew": "Keep my Premium benefits after the intro period: renews automatically at {price} / month until cancell`
- `app/api/billing/checkout/route.ts:28-32` — `    subscription_data: {`

**Why it applies:** The Premium subscription is sold to consumers in NL/BG through a distance contract; the additional monthly payment after the intro period must be expressly consented to. (business_model, gdpr_roles.Candidate accounts, public profiles, Mila conversations, Premium subscription and payments, student-job matching)

**Law**
- **crd Art. 22** (eu)
  > Before the consumer is bound by the contract or offer, the trader shall seek the express consent of the consumer to any extra payment in addition to the remuneration agreed upon for the trader’s main contractual obligation. If the trader has not obtained the consumer’s express consent but has inferred it by using default options which the consumer is required to reject in order to avoid the additi
  > _Extra payments need express consent; pre-ticked defaults are insufficient and the payment is reimbursable._

**Finding:** The auto-renew checkbox, which triggers an extra payment after the three intro months, is pre-ticked, so the consumer must actively reject a default to avoid the additional payment. Article 22 CRD requires express consent and treats default options that the consumer must reject as insufficient; the consumer is then entitled to reimbursement of the extra payment.

**Fix:** Initialise `autoRenew` to false and render it as an unticked choice; record the choice as consent evidence and confirm the total price before payment.


### F-011 · Premium withdrawal right excluded and no online withdrawal function
🟨 medium · NL, BG · confidence 0.75

**Applies because: content/legal/terms.en.md:33 tells Premium buyers they have no right of withdrawal + the Premium checkout (components/premium/CheckoutForm.tsx) offers no withdrawal function although the contract is concluded online.**

**Evidence**
- `content/legal/terms.en.md:33` — `4.2 Premium starts immediately after payment. By starting Premium you request immediate access to the Premium features a`
- `app/[locale]/(candidate)/account/subscription/page.tsx:27-28` — `      <p className="text-sm text-slate-600">{t("cancelHelp", { email: site.supportEmail })}</p>`
- `locales/en.json:61` — `    "noRefunds": "Premium fees are non-refundable."`

**Why it applies:** Premium is a distance service contract concluded online by consumers in NL/BG; the withdrawal right and the online withdrawal function (from 19 June 2026) apply. (business_model, gdpr_roles.Candidate accounts, public profiles, Mila conversations, Premium subscription and payments, student-job matching)

**Law**
- **crd Art. 9** (eu)
  > Save where the exceptions provided for in Article 16 apply, the consumer shall have a period of 14 days to withdraw from a distance or off-premises contract, without giving any reason, and without incurring any costs other than those provided for in Article 13(2) and Article 14.
  > _The consumer has 14 days to withdraw from distance contracts unless an Article 16 exception applies._
- **crd Art. 16** (eu)
  > service contracts after the service has been fully performed but, if the contract places the consumer under an obligation to pay, only if the performance has begun with the consumer’s prior express consent and acknowledgement that he will lose his right of withdrawal once the contract has been fully performed by the trader;
  > _For services the withdrawal right is lost only after full performance, with prior express consent and acknowledgement._
- **crd Art. 11a** (eu)
  > For distance contracts concluded by the means of an online interface, the trader shall ensure that the consumer can also withdraw from the contract by using a withdrawal function.
  > _Online traders must provide a withdrawal function._

**Finding:** The Premium subscription is a distance service contract concluded online, but the Terms tell consumers they have no right of withdrawal merely because they requested immediate access, and the checkout offers neither the withdrawal information/model form nor a withdrawal function. Under Article 16(1)(a) the withdrawal right disappears only once the service has been fully performed with prior express consent and acknowledgement, which a monthly subscription at checkout does not satisfy; Article 11a additionally requires an online withdrawal function, applicable since 19 June 2026.

**Fix:** Remove or qualify Terms 4.2, give the pre-contractual withdrawal information and model form (Art. 6(1)(h)), and add the online withdrawal function required by Article 11a to the checkout/account page with an acknowledgement of receipt; keep the immediate-access consent separate from any waiver.


### F-012 · Self-restarting countdown creates false urgency
🟨 medium · NL, BG · confidence 0.70 · ⚠ reference unverified

**Applies because: components/CountdownBanner.tsx:26-33 restarts the 15-minute timer when it reaches zero + app/[locale]/(candidate)/premium/page.tsx:13 presents it as an expiring intro offer to consumers.**

**Evidence**
- `components/CountdownBanner.tsx:26-33` — `    const id = setInterval(() => {`
- `components/CountdownBanner.tsx:6-7` — `const WINDOW_SECONDS = 15 * 60;`
- `app/[locale]/(candidate)/premium/page.tsx:13` — `      <CountdownBanner />`

**Why it applies:** The countdown is shown to consumers in NL/BG on the Premium page and suggests a deadline that does not exist. (business_model)

**Law**
- **ucpd Annex I** (eu)
  > Falsely stating that a product will only be available for a very limited time, or that it will only be available on particular terms for a very limited time, in order to elicit an immediate decision and deprive consumers of sufficient opportunity or time to make an informed choice.
  > _False claims of very limited availability are unfair in all circumstances._
- **nl-bw6-excerpt Art. 193g** (national)
  > bedrieglijk beweren dat het product slechts gedurende een zeer beperkte tijd beschikbaar zal zijn of dat het slechts onder speciale voorwaarden gedurende een zeer beperkte tijd beschikbaar zal zijn om de consument onmiddellijk te doen beslissen en hem geen kans of onvoldoende tijd te geven een geïnformeerd besluit te nemen;
  > _Falsely claiming very limited availability to force an immediate decision is misleading._
- **bg-zzp-excerpt Чл. 68ж** (national)
  > 7. да се твърди невярно, че дадена стока или услуга ще бъде пусната на пазара за много ограничен период от време или че ще бъде в наличност на пазара при определени условия само за много ограничен период от време, с цел да се предизвика вземането на незабавно решение и лишаването на потребителите от достатъчна възможност или срок, за да изберат стоката или услугата, след като са се запознали с нея
  > _Falsely claiming very limited availability to force an immediate decision is a misleading practice._

**Finding:** The Premium page shows a 15-minute countdown that restarts when it reaches zero, without any real deadline for the intro price. Presenting a product as available only for a very limited time when it is not is a misleading commercial practice in all circumstances (UCPD Annex I, point 7); the timer is a session artefact, not an offer condition.

**Fix:** Remove the countdown or drive it from a real, server-side offer deadline; if a genuine limited offer exists, show its end date instead of a self-restarting timer.


### F-013 · Processor uses application data to improve its own Match Score
🟨 medium · NL, BG · confidence 0.75

**Applies because: content/legal/dpa-employer.md:49 lets the processor use de-identified application data to improve the Match Score + content/legal/dpa-employer.md:27 describes HireFlow as acting only on documented instructions.**

**Evidence**
- `content/legal/dpa-employer.md:49` — `After termination of the Services, the Processor retains the Controller's data for the retention periods in clause 8.1 a`
- `content/legal/dpa-employer.md:27` — `4.1 The Processor processes personal data on documented instructions of the Controller. The Controller's configuration o`

**Why it applies:** HireFlow processes employer application data as processor but uses it for its own product-improvement purpose, which is a controller purpose under Article 28(10). (gdpr_roles.Employer recruitment data: applications, CVs, Match Score, interview recordings/transcripts and affect analysis performed for employer customers, ai_features.match-score-ranking)

**Law**
- **gdpr Art. 28** (eu)
  > Without prejudice to Articles 82, 83 and 84, if a processor infringes this Regulation by determining the purposes and means of processing, the processor shall be considered to be a controller in respect of that processing.
  > _A processor that determines purposes and means becomes a controller for that processing._
- **gdpr Art. 6** (eu)
  > Processing shall be lawful only if and to the extent that at least one of the following applies:
  > _Processing needs a legal basis._

**Finding:** The DPA appoints HireFlow as processor but authorises it to use de-identified application data to improve its own Services and Match Score, a purpose of its own. Article 28(10) makes the processor a controller for that processing, which needs its own legal basis, transparency and a documented assessment of whether de-identification actually yields anonymous data.

**Fix:** Either delete clause 8.2, or separate the secondary use into a controller role: provide an Article 6 legal basis (e.g. legitimate interest with an assessment), inform candidates, offer an opt-out and document anonymisation testing. Align the privacy policy and DPA.


### F-014 · 24-month retention and re-matching of rejected applications without consent
🟨 medium · NL, BG · confidence 0.65

**Applies because: config/retention.ts:1-6 keeps rejected applications 24 months for re-matching + lib/retention/purge.ts:17-29 deletes them only after that period, while the talent-pool consent is an optional checkbox (components/candidate/PersonalDetailsForm.tsx:69-72).**

**Evidence**
- `config/retention.ts:1-6` — `// Retention periods used by the nightly purge job (app/api/cron/retention).`
- `lib/retention/purge.ts:17-29` — `  const rejected = await db.application.findMany({`
- `components/candidate/PersonalDetailsForm.tsx:69-72` — `      <label className="flex items-start gap-2 text-sm">`

**Why it applies:** Applications of candidates in NL/BG are kept for a re-matching purpose. The talent-pool consent is optional, so most candidates never consented to that reuse, and the retention applies to every workspace. (gdpr_roles.Employer recruitment data: applications, CVs, Match Score, interview recordings/transcripts and affect analysis performed for employer customers, business_model)

**Law**
- **gdpr Art. 5** (eu)
  > kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the personal data are processed; personal data may be stored for longer periods insofar as the personal data will be processed solely for archiving purposes in the public interest, scientific or historical research purposes or statistical purposes in accordance with Article 89(1)
  > _Data must not be kept longer than necessary for its purposes._
- **gdpr Art. 6** (eu)
  > the data subject has given consent to the processing of his or her personal data for one or more specific purposes;
  > _Consent is one possible legal basis._

**Finding:** Rejected and withdrawn applications are kept for 24 months and can be re-matched to new openings, although the talent-pool consent is an optional checkbox and most rejected candidates never consented to that reuse. Keeping the data beyond the purpose of the application needs consent or another legal basis and a documented necessity; the configuration applies the 24-month period to every workspace.

**Fix:** Keep rejected applications only for a documented, necessary period or where talentPoolConsent is true (and withdrawable), add an erasure path, and update config/retention.ts comments and the DPA retention clause.


### F-015 · Application form requires current salary (pay history)
🟨 medium · NL, BG · confidence 0.60 · ⚠ reference unverified

**Applies because: app/[locale]/(candidate)/jobs/[id]/apply/page.tsx:39-41 makes the current salary a required field + app/api/applications/route.ts:45 stores it on the Application, and the directive has applied since 7 June 2026.**

**Evidence**
- `app/[locale]/(candidate)/jobs/[id]/apply/page.tsx:39-41` — `          <span className="label">{ts("current")} *</span>`
- `app/api/applications/route.ts:45-46` — `  const currentSalary = Number(form.get("currentSalary")) || null;`
- `locales/en.json:102` — `    "currentHint": "Your salary in your current or most recent job. Employers use it to prepare a fair offer.",`

**Why it applies:** Employers using HireFlow in NL/BG are subject to the Pay Transparency Directive since 7 June 2026; HireFlow designs and stores the field through which they ask for pay history. (business_model, gdpr_roles.Employer recruitment data: applications, CVs, Match Score, interview recordings/transcripts and affect analysis performed for employer customers)

**Law**
- **pay-transparency-2023-970 Art. 5** (eu)
  > An employer shall not ask applicants about their pay history during their current or previous employment relationships.
  > _Employers may not ask applicants about past or current pay._

**Finding:** The application form makes the candidate's current gross annual salary a required field, stores it on the Application and tells the candidate it is used to prepare an offer. Asking applicants about pay history in current or previous employment is prohibited by Article 5(2) of the Pay Transparency Directive, which Member States had to transpose by 7 June 2026; HireFlow designs and stores the field through which employers ask it. The draft NL implementation bill is not law and cannot be relied on.

**Fix:** Remove the current-salary field from the apply form, the API schema and the database (keep only an optional expected salary), and drop the currentHint text in en/nl/bg; do not show past salary to recruiters next to the Match Score.

