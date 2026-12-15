# Task: explain a flip

Today is {{today}}. `<LAW>` holds the full law corpus. Two versions of the same repository are in context: `<REPO name="base">` and `<REPO name="variant">`. They differ only by the diff below. EU Cop audited both versions; the results are below.

Explain, for an engineer and a compliance lead, why such a small change moved the legal picture:
1. **changed_signals:** for each changed line that matters, give the file, the line (in the variant, or in the base if removed), before, after, and why it matters for applicability.
2. **profile_changes:** for each applicability field that changed (jurisdictions.XX, business_model, minors, ai_features.<id>, gdpr_roles), give before, after, and the reasoning, pointing to evidence in either repo.
3. **findings_added / findings_removed:** title, provisions as "<law_id> <article>", and why the change makes that law apply or stop applying. Quote the decisive words of the law in its original language.
4. **narrative:** at most 5 sentences, starting from the one-line change and ending with the legal consequence.

If the audits disagree with the law or with each other, say so. Do not invent changes that are not in the diff.

```diff
{{diff}}
```

<BASE_AUDIT>
{{base_json}}
</BASE_AUDIT>

<VARIANT_AUDIT>
{{variant_json}}
</VARIANT_AUDIT>
