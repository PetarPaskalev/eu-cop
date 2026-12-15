# EU Cop demo script (≈3 min)

> Every screen shows "Not legal advice". Draft laws carry a DRAFT badge.

**Setup (before recording):**
1. Run `npm run serve` in `engine/` and the web app in `web/`.
2. Run the HireFlow base audit and the variant audits once, so the cache is warm and results exist.
3. For an offline take, use `EUCOP_FAKE_GATEWAY` with `EUCOP_FAKE_DELAY_MS=20000`.

## 1. The problem (0:00–0:20)
Voice-over: "Is this AI hiring app legal in the Netherlands and Bulgaria? The answer is spread across 126 files and 47 laws in four languages."
Show: the HireFlow repo tree, then the corpus list (EU + NL/BG/DE/FR/BE, original languages, drafts badged).

## 2. One context (0:20–0:40)
Show: start an audit on `demo/hireflow`. The context meter fills right away: **~70k tokens of code + ~1.43M of law in one SubQ Savant context.** (The meter shows the engine's estimate; SubQ itself counts the law at 1.33M tokens.)
Voice-over: "No retrieval. EU Cop reads all the code and all the law at once."

## 3. Stage 1: who is this product for? (0:40–1:10)
Show: the applicability profile, with every row backed by evidence chips:
- NL and BG: `locales/bg.json`, the `+359` validator, the Dutch privacy page;
- **B2B + B2C**: employer VAT signup and a paid candidate plan;
- **conflict**: the terms say "business use only", but consumers can sign up;
- minors: the student signup from 14;
- AI features: the Match Score is high-risk (Annex III, provider); the chatbot is a transparency case.
Voice-over: "Nobody told EU Cop the countries or the business model. It worked them out from the code."

## 4. Stage 2: a finding you can check (1:10–1:40)
Open the "student signup at 14" finding. Walk the chain: **code line → why it applies (NL users + consent signup) → GDPR Art. 8 + UAVG art. 5 (Dutch, quoted) → finding → fix.**
Then open "Premium charges job seekers": Waadi art. 3 (NL) and ЗНЗ чл. 28 (BG), quoted in Dutch and Bulgarian.
Point at the green "citation verified" ticks: every quote was matched against the law text.

## 5. The flip (1:40–2:15): the highlight
Show the patch `no-bg-locale`: the Bulgarian locale and BG signals are removed.
Show the re-audit: BG drops out of the profile, and the ЕГН and 6-month-retention findings disappear.
Open **Flip explain**. Savant had the law plus both versions of the repo in one context. Read its narrative.
Voice-over: "One change, and the whole legal picture changed. EU Cop explains why, citing the law."
Optional second flip: `emotion-flag-on` → a **critical** AI Act Art. 5 prohibited-practice finding appears.

## 6. Talk to it (2:15–2:35)
Chat: "We don't serve Bulgaria. What changes?" The agent answers with citations and proposes an **Approve** card (`jurisdictions.BG → false`). Press Approve: only stage 2 re-runs on the cached context.

## 7. Proof it's good (2:35–2:55)
Eval page: whole-context auditor vs RAG baseline (same model, same prompts, only retrieval differs). Show F1, profile accuracy, flip consistency and citation validity. The judge is **SubQ Snap**, a different SubQ model, so Savant isn't grading itself. Show the annotation queue and the human-judge agreement.

## 8. In your CI (2:55–3:00)
Show a PR on HireFlow: the EU Cop review comment, a code-scanning alert, the job summary. End on "Not legal advice. Built on SubQ Savant + Snap."
