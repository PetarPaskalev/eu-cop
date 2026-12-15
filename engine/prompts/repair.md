# Task: repair citations

Today is {{today}}. The findings below failed EU Cop's mechanical citation check. For each problem:
- **Evidence:** re-read the file in `<REPO>`, then fix `line_start`/`line_end` and copy the `snippet` exactly from those lines.
- **Quotes:** find the article in `<LAW>` that actually contains the rule and copy the quote verbatim, in the original language. If the article label was wrong, correct it.
- **Unsupported findings:** if a finding cannot be supported by any text in `<LAW>` or any code in `<REPO>`, return it with an empty `provisions` array.

Keep the same ids, titles and substance. Return only the findings listed here.

<FAILED_FINDINGS>
{{findings_json}}
</FAILED_FINDINGS>

<PROBLEMS>
{{problems}}
</PROBLEMS>

{{diff_block}}
