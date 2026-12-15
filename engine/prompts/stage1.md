# Task: Stage 1 – applicability profile

Today is {{today}}. Read the WHOLE repository in `<REPO>`, including code, configuration, locales, legal pages, marketing copy and tests. Infer who this product serves and which law therefore applies. The user does not tell you; you decide from evidence.

{{diff_block}}

Fill every field of the profile:

- **jurisdictions**: the EU/EEA countries whose users the product targets. Signals include:
  - locale and i18n files, currencies, VAT logic, phone/address/postcode formats and national ID fields;
  - hosting region, cookie/consent configuration, the governing-law clause in the terms, marketing copy and payment methods.
  Give each country a confidence and code evidence. List a country only if the evidence points to it; don't list every EU state.
- **business_model**: b2b, b2c or both. Signals include:
  - self-serve signup with a personal card, versus company fields, VAT IDs, invoicing and SSO;
  - DPA templates, pricing pages, and who the end user is.
  If the product sells to businesses but individuals are also its users or data subjects (e.g. candidates, patients, students), explain how that affects consumer law versus data-protection law.
- **minors**: can children use it? Record every age gate with its threshold and evidence. Also consider education, school or student features.
- **ai_features**: one entry per AI feature. For each, give:
  - the AI Act role of this product's operator (provider / deployer / importer / distributor);
  - the risk class (prohibited / high_risk / transparency / minimal), with `legal_basis` naming the article or Annex point in `<LAW>` that decides it;
  - the reasoning.
  Consider whether a feature flag or configuration enables or disables a practice.
- **gdpr_roles**: one entry per significant personal-data flow, with the role this product's operator plays (controller / processor / joint_controller).
- **conflicts**: wherever signals disagree (e.g. "business use only" in the terms but a consumer signup exists), describe the conflict, decide which way the evidence points and why, and cite both sides.
- **overrides**: always return an empty array.

Every conclusion needs evidence: `file`, `line_start`, `line_end` and a verbatim `snippet` from `<REPO>`. Use confidences honestly.
