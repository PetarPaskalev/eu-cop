# Task: Stage 2 – compliance findings

Today is {{today}}. Stage 1 produced the applicability profile below. Where the profile contains `overrides`, they were set by the user and take precedence over the inferred values: treat them as true.

<PROFILE>
{{profile_json}}
</PROFILE>

{{diff_block}}
{{topic_block}}

Audit the WHOLE repository in `<REPO>` against the law in `<LAW>` that this profile makes applicable. For each compliance problem, produce one finding with the full reasoning chain:

1. **evidence**: the exact code locations (`file`, `line_start`, `line_end`, verbatim `snippet`). List the PRIMARY location first: the code that actually does the non-compliant thing. Configuration, documentation and other supporting evidence come after it.
2. **applicability**: which profile fields make the law apply (`profile_fields`, e.g. `jurisdictions.BG`, `business_model`, `minors`, `ai_features.<id>`, `gdpr_roles.<data_flow>`) and why.
3. **provisions**: every legal provision the finding rests on. Use one provision per entry: `law_id` is the `<law id>`, `article` is a single article or annex label as the law writes it, including the paragraph and point when the rule sits in one (e.g. `Art. 5(1)(f)`, `Art. 22(3)`, `Annex III point 4(a)`, `чл. 25в`), and `quote` is copied verbatim from that article, in its original language, with `quote_en` as an English rendering.
   - Where a national law in `<LAW>` sets a different rule for a country in the profile (e.g. the age of digital consent, employment-context processing, national ID numbers, automated decisions), cite the national provision for that country next to the EU provision.
   - Write `applies_because` as one line in this form: "Applies because: <profile evidence with file:line> + <second fact>".
   - Set `jurisdictions` to the countries the finding applies to.
4. **finding**: what is wrong, in two or three sentences. If an obligation is not yet applicable today, say from which date it applies (per the text in `<LAW>`) and set severity accordingly.
5. **fix**: a concrete change to this codebase.

Rules:
- Consumer-protection law (UCPD, CRD, unfair terms, digital content) only applies to business-to-consumer relationships in the profile.
- Never rely on a law whose `status="draft"`. You may mention a draft in the finding text as "proposed change".
- Severity:
  - critical: a prohibited practice or a violation causing serious harm now;
  - high: a clear violation of an obligation in force;
  - medium: a likely violation, or an obligation applying within 12 months;
  - low: hygiene, or a later deadline.
- Number the findings F-001, F-002, and so on.
- Do not report things that are compliant. Do not invent facts beyond the code.
