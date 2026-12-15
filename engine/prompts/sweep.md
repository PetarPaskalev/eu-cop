# Task: coverage sweep (stage 2b)

Today is {{today}}. You already produced the findings listed below for this repository, using the applicability profile below. Now do a **systematic second pass** to find what is still missing.

<PROFILE>
{{profile_json}}
</PROFILE>

<FINDINGS_SO_FAR>
{{findings_brief}}
</FINDINGS_SO_FAR>

Go through `<LAW>` law by law. For **every** law (EU and national) whose scope could cover this product, given the countries, customer types, users (consumers, candidates, employees, minors) and AI features in the profile, check the repository for problems that are not in the list above. Pay particular attention to laws that are easy to overlook because they are not "data protection":
- national employment and recruitment rules, e.g. rules on intermediaries and fees, candidate data and retention;
- anti-discrimination law, e.g. proxies for protected characteristics in ranking or filtering;
- consumer contract and subscription rules;
- cookie and terminal-equipment rules;
- pay transparency;
- processor and controller contracts;
- AI Act classification and its dates.

Return ONLY new findings: new problems, or the same code with a different legal basis that is materially different. Do not repeat or rephrase the findings above. Use the same evidence, citation and quoting rules. If nothing is missing, return an empty list. Number new findings S-001, S-002, …

{{diff_block}}
