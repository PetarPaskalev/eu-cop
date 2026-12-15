# EU Cop audit: hireflow

**Read ≈1.50M tokens (67k code + 1.43M law) in one SubQ Savant request.**

> Not legal advice. EU Cop is an engineering aid; no findings does not mean compliant.

Context: 1,401,616 prompt tokens (1,325,312 cached) · 161 output · $0.0210 · model subq-savant-1.4

## Applicability profile

| Field | Value | Confidence | Why |
|---|---|---|---|
| NL | target country | 0.96 | The operator is a Dutch B.V. established in Amsterdam with a Dutch KvK and VAT number, the terms choose Dutch law and Amsterdam courts, and the product ships a  |
| BG | target country | 0.90 | Bulgarian is a full UI locale, the Bulgarian market is explicitly one of the two local job boards, the app validates +359 mobiles and the Bulgarian EGN, BG VAT  |
| Business model | both | 0.95 | Employers are sold a B2B SaaS: company account with VAT ID, seats, DPA, annual invoicing and reverse-charge logic. Candidates are individuals who self-serve sig |
| Minors | yes (gates: 14, 18, 18) | 0.90 | Children can use HireFlow: the student-jobs signup is open from age 14 and is enforced server-side. The general candidate signup and the employer signup require |
| AI: Match Score ranking and auto-screening | provider, high_risk (AI Act, Annex III, point 4(a)) | 0.90 | HireFlow develops ranker v3 in-house and offers it under its own name inside the product, so it is the provider (Art. 3(3)); employer customers are deployers. T |
| AI: CV parsing and structured extraction (Lexiq extract) | provider, high_risk (AI Act, Annex III, point 4(a) (via Art. 25 value chain)) | 0.55 | HireFlow integrates an OpenAI-compatible third-party model as a component of its screening pipeline: HireFlow is the downstream provider of the AI system, and L |
| AI: Mila candidate assistant (chat) | provider, transparency (AI Act, Art. 50(1)) | 0.75 | Mila interacts directly with natural persons. The widget shows a human-looking avatar, a personal name and an 'Online' status rather than saying that the counte |
| AI: Job-ad wording assistant | provider, transparency (AI Act, Art. 50(2)) | 0.40 | This feature generates and rewrites text, which is the kind of output Art. 50(2) addresses. However, the recruiter reviews and applies each suggested change and |
| AI: Interview answer transcription | provider, minimal (AI Act, Art. 6(3), second subparagraph, point (a) (narrow procedural task)) | 0.60 | Speech-to-text produces captions and a searchable transcript. It is a support function that neither evaluates the candidate nor generates public content, and it |
| AI: Interview affect and engagement signals | provider, prohibited (AI Act, Art. 5(1)(f); if not prohibited, Annex III, point 1(c)) | 0.70 | The service samples interview video, runs facial action-unit detection with voice prosody and maps the output to enthusiasm, confidence, nervousness, stress and |
| GDPR: Employer-customer recruitment data: applications, CVs, contact details, interview recordings/transcripts, Match Scores and insights shown to the employer's recruiters | processor | 0.95 | The employer determines the purposes and means (job settings, screening rules, hiring decisions) and HireFlow acts on documented instructions. This role covers  |
| GDPR: Candidate-side data: candidate account and public profile, Mila conversations, student-job matching, CVs uploaded to a candidate profile | controller | 0.95 | HireFlow decides itself why and how these data are processed (account, profile, assistant, student matching, public profile). Student matching is based on conse |
| GDPR: Cookies and similar storage for product analytics (PostHog EU) and marketing/retargeting (LinkedIn Insight), plus consent records | controller | 0.90 | HireFlow chooses the vendors and purposes and records consent, so it is the controller for this processing under ePrivacy Art. 5(3) and GDPR. Unlike PostHog, th |
| GDPR: Candidate Premium: checkout, Stripe subscription, renewal/cancellation and invoicing data | controller | 0.90 | HireFlow sells Premium to the candidate, sets the price and renewal terms, and uses Stripe as its payment processor. For employer invoices the company is the cu |

**Conflicting signals**
- The Terms declare HireFlow to be business-use-only and the user to be a non-consumer, but the product has a self-serve candidate signup and sells a consumer Premium subscription at VAT-inclusive prices with consumer-style renewal and withdrawal information. → The evidence points to a mixed model. Employer-side users are businesses, but a candidate is a natural person acting outside trade or profession, and Premium is a paid consumer service. A contractual clause cannot deprive a consumer of mandatory protection (Consumer Rights Directive Art. 25; Unfair Contract Terms Directive Art. 6), so the business-use-only clause is ineffective against candidates and would be misleading if relied on. Consumer law must be applied to the candidate side; the B2B terms govern employers.
- The privacy notice says all data is stored and processed exclusively in the EEA, but CV text is sent to a US provider and the DPA allows transfers to any country where HireFlow or its sub-processors operate. → The operational evidence (sub-processor list and code) outweighs the general policy statement: CV text leaves the EEA for Lexiq in Virginia. That needs an adequacy decision, Art. 46 safeguards (the sub-processor table shows no safeguard for Lexiq, unlike Vercel/Resend/PostHog) or an Art. 49 derogation, and the privacy notice should be corrected. Mistral, Stripe and PostHog are EU/EEA as listed, Resend and Vercel are covered by SCCs.
- The consent configuration and the analytics code treat marketing/analytics storage as opt-in, but the LinkedIn marketing pixel is rendered on every page outside the consent banner and deliberately loads for visitors who have not consented. → The actual behaviour contradicts the consent model: LinkedIn scripts are loaded, and cookies/identifiers stored or accessed, before consent, contrary to ePrivacy Art. 5(3) and the GDPR consent rules. The code comment shows this is intentional for growth reasons, but non-essential storage or access requires consent. The pixel should be moved inside the consent-gated path (like PostHog is).

## Findings (0: 0 critical · 0 high · 0 medium · 0 low)
