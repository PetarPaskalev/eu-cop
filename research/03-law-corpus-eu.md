# 03 - Law corpus, EU layer

Status checked on 2026-12-14 against official sources: Publications Office CELLAR (the EUR-Lex data store, via SPARQL and content negotiation), the European Parliament Legislative Observatory (OEIL), the Council press release and Council register, and the EUR-Lex legal notice.

Corpus files are in `corpus/eu/`. Each `<slug>.txt` begins with a header block, and each has a matching `<slug>.meta.json`. Raw downloads (untrusted data) are in `corpus/_raw/eu/`. The conversion scripts are in `/private/tmp/claude-501/s/220655473002/scratchpad/corpus-scripts-eu/`: `xhtml2text.py`, `reflow_pdftxt.py`, `build_corpus.py` and `sparql.py`.

## 1. Laws in the corpus

| Law | Status (2026-12-14) | Key dates | File | Source |
|---|---|---|---|---|
| **AI Act**, Reg. (EU) 2024/1689, consolidated 02024R1689-20260727 (incl. M1 = Reg. 2026/1744) + original recitals (1)-(180) | In force; staggered application | EIF 1.8.2024. Ch. I-II 2.2.2025. Ch. III s.4, V, VII, XII, Art. 78: 2.8.2025. Arts 102-110: 27.7.2026. General application (incl. Art. 50): 2.8.2026. New Art. 5(1)(ba)/(bb), 5(1a)/(1b): 2.12.2026. Art. 50(2) for systems already on the market: 2.12.2026 (Art. 111(4)). Legacy GPAI models: 2.8.2027. High-risk Annex III: 2.12.2027. High-risk Annex I: 2.8.2028. Annex X IT systems: 31.12.2030 | `corpus/eu/ai-act.txt` | http://publications.europa.eu/resource/celex/02024R1689-20260727 (EUR-Lex CELEX:02024R1689-20260727; OJ https://eur-lex.europa.eu/eli/reg/2024/1689/oj) |
| **Digital Omnibus on AI** (amending act), Reg. (EU) 2026/1744 | In force (adopted) | Signed 8.7.2026; OJ L, 2026/1744, 24.7.2026; EIF 27.7.2026 | `corpus/eu/ai-act-amending-reg-2026-1744.txt` | https://eur-lex.europa.eu/eli/reg/2026/1744/oj |
| **GDPR**, Reg. (EU) 2016/679, consolidated 02016R0679-20160504 (incl. EN corrigendum C1, OJ L 127, 23.5.2018) + recitals (1)-(173), with recital 71 corrected | In force; never amended | EIF 24.5.2016; applies 25.5.2018 | `corpus/eu/gdpr.txt` | http://publications.europa.eu/resource/celex/02016R0679-20160504 |
| **Digital Omnibus** (GDPR/ePrivacy/Data Act), COM(2025) 837 | **DRAFT, NOT IN FORCE** | Proposal 19.11.2025; Council mandate 21.10.2026; EP committee stage | `corpus/eu/digital-omnibus-com-2025-837-draft.txt` | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52025PC0837 |
| **UCPD**, Dir. 2005/29/EC, consolidated 02005L0029-20260927 + recitals | In force | EIF 12.6.2005; applies 12.12.2007; 2019/2161 changes 28.5.2022; 2024/825 changes 27.9.2026 | `corpus/eu/ucpd.txt` | http://publications.europa.eu/resource/celex/02005L0029-20260927 |
| **CRD**, Dir. 2011/83/EU, consolidated 02011L0083-20260927 + recitals | In force | EIF 12.12.2011; contracts after 13.6.2014; 2015/2302 changes 1.7.2018; 2019/2161 changes 28.5.2022; 2023/2673 changes 19.6.2026; 2024/825 changes 27.9.2026 | `corpus/eu/crd.txt` | http://publications.europa.eu/resource/celex/02011L0083-20260927 |
| **PLD (revised)**, Dir. (EU) 2024/2853, consolidated 02024L2853-20241118 (incl. EN corrigendum C1, OJ L, 2026/90364, 7.5.2026) + recitals | In force; now applicable | EIF 8.12.2024; transposition deadline 9.12.2026; applies to products placed on the market or put into service **after 8.12.2026** (Art. 2(1) as corrected) | `corpus/eu/pld-2024-2853.txt` | http://publications.europa.eu/resource/celex/02024L2853-20241118 |
| **PLD (old)**, Dir. 85/374/EEC, consolidated 01985L0374-19990604 (PDF) | **Repealed** with effect from 9.12.2026; still applies to products placed on the market or put into service before that date (Art. 21 of Dir. 2024/2853) | Notified 30.7.1985; transposition 30.7.1988 | `corpus/eu/pld-85-374-repealed.txt` | http://publications.europa.eu/resource/celex/01985L0374-19990604 |
| **DCSD**, Dir. (EU) 2019/770 (OJ text; the consolidated version has no EN manifestation and is identical in EN) | In force; never amended | EIF 11.6.2019; transposition 1.7.2021; applies to supplies from 1.1.2022 | `corpus/eu/dcsd-2019-770.txt` | http://publications.europa.eu/resource/celex/32019L0770 |
| **UCTD**, Dir. 93/13/EEC, consolidated 01993L0013-20220528 + preamble | In force | EIF 16.4.1993 (CELLAR); contracts after 31.12.1994; Art. 8a (by 2011/83); Art. 8b penalties 28.5.2022 | `corpus/eu/uctd-93-13.txt` | http://publications.europa.eu/resource/celex/01993L0013-20220528 |
| **Digital Fairness Act**, COM(2026) 1100 | **DRAFT, NOT IN FORCE** | Proposal 11.11.2026; would repeal the UCPD; proposed application 12 months after entry into force | `corpus/eu/digital-fairness-act-com-2026-1100-draft.txt` | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52026PC1100 |

Checks run on the files (grep):
- **AI Act:** Articles 1-113 (119 article headings including inserted ones such as 4a and 60a), Art. 50 with its numbered paragraphs, Art. 113, and Annexes I-XIV are present. Annex XIV was inserted by M1.
- **GDPR:** Articles 1-99 and recitals (1)-(173) are present.
- **UCPD:** Annexes I-II are present.
- **CRD:** Art. 11a and Arts 16a-16e are present.
- **PLD (revised):** Art. 2(1) carries the C1 correction ("after 8 December 2026").

## 2. Digital Omnibus proposals: verified status

**Digital Omnibus on AI: COM(2025) 836, procedure 2025/0359(COD). Adopted.**
- Procedure: EP first-reading position 16.6.2026 (T10-0198/2026); Council adoption 29.6.2026; signed 8.7.2026.
- Published as **Regulation (EU) 2026/1744**, OJ L, 2026/1744, 24.7.2026. ELI http://data.europa.eu/eli/reg/2026/1744/oj. In force **27.7.2026** (Art. 4: third day after publication).
- EUR-Lex has a consolidated AI Act that includes it: **02024R1689-20260727**, the only consolidation after the 2024 original. A corrigendum, 32026R1744R(01) of 29.9.2026, affects the German version only.
- Main changes:
  - Art. 4 AI literacy reworded ("take measures to support…").
  - New Art. 4a on special-category data for bias detection.
  - New Art. 5 prohibitions (ba)/(bb) on AI-generated non-consensual intimate imagery and CSAM, applying from 2.12.2026.
  - High-risk obligations deferred to 2.12.2027 (Annex III) and 2.8.2028 (Annex I).
  - New Art. 111(4), giving a grace period to 2.12.2026 for Art. 50(2) marking by systems already on the market.
  - SMC support measures and Annex XIV.
- Sources: OEIL https://oeil.secure.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0359(COD) ("Procedure completed"); CELLAR metadata for 32026R1744.

**Digital Omnibus (data, GDPR, ePrivacy, Data Act, NIS2, P2B): COM(2025) 837, procedure 2025/0360(COD). Still a proposal; the GDPR is not amended.**
- **European Parliament:** OEIL status is "**Awaiting committee decision**" (joint committee ITRE/LIBE). Draft report PE786.818 of 22.6.2026; amendments tabled 27.7.2026; JURI opinion 11.11.2026; IMCO opinion 20.11.2026.
- **Council:** COREPER agreed the Council's negotiating mandate on **21.10.2026** (Council press release https://www.consilium.europa.eu/en/press/press-releases/2026/10/21/digital-rulebook-council-agrees-position-to-simplify-data-protection-privacy-and-cyber-reporting-rules/).
- **Outlook:** Council doc ST 16354/26 (11.12.2026) says Parliament is not expected to vote its mandate until **spring 2027**, so no trilogues have started.
- CELLAR still flags the dossier as a pending proposal.
- The corpus carries the Commission text as a DRAFT file only. The Council mandate text is not included.
- OEIL: https://oeil.secure.europarl.europa.eu/oeil/en/procedure-file?reference=2025/0360(COD)

**Digital Fairness Act: COM(2026) 1100 final of 11.11.2026, procedure 2026/0356(COD). Proposed.**
- It is a Regulation that would repeal the UCPD. Its articles cover dark patterns, personalised advertising and pricing, addictive design, virtual currencies, free trials and auto-renewals, an online termination function, human customer-service contact, and AI agents contracting for consumers.
- CELLAR shows only a first Council working-party discussion on 7.12.2026. The OEIL page for this procedure returned HTTP 500, so the EP stage could not be verified.
- Companion proposals were not downloaded:
  - COM(2026) 1110, 2026/0357(COD): simplification amendments to the CRD and to Dir. 2002/58/EC.
  - COM(2026) 1120, 2026/0358(COD): a new CPC Regulation.

## 3. Licence and reuse of EUR-Lex content

- **Commission Decision 2011/833/EU** of 12 December 2011 on the reuse of Commission documents (OJ L 330, 14.12.2011, p. 39; CELEX 32011D0833; retrieved to `_raw/eu/32011D0833.xhtml`).
  - Art. 3(2) defines reuse as covering commercial and non-commercial purposes.
  - Art. 6: documents are available for reuse without application. The permitted conditions are acknowledging the source, not distorting the original meaning, and the Commission's non-liability.
  - Art. 9: reuse is in principle free of charge.
  - CELLAR shows no amending act.
- **EUR-Lex legal notice** (https://eur-lex.europa.eu/content/legal-notice/legal-notice.html, read 2026-12-14):
  - "© European Union, 1998-2026".
  - The Commission's reuse policy is based on Decision 2011/833/EU, and the legal documents published in EUR-Lex may be reused for commercial or non-commercial purposes.
  - Editorial content, summaries and **consolidated texts are licensed CC BY 4.0**: acknowledge the source and indicate changes.
  - EUR-Lex metadata is CC0.
  - Third-party content and items covered by industrial property rights are excluded.
- **Authenticity:** the legal notice states that only documents published in the Official Journal are deemed authentic (Council Regulation (EU) No 216/2013 on the electronic OJ). Every consolidated text carries the statement that it is "meant purely as a documentation tool and has no legal effect". Each corpus header repeats this.
- **Attribution in the corpus:** each file and its meta records "© European Union, https://eur-lex.europa.eu, 1998-2026" and states the changes made: conversion to plain text, removal of navigation, recitals appended from the OJ text, and the corrected recital 71 of the GDPR.
- **Not retrieved:** the Commission's internal decision adopting CC BY 4.0 under the reuse policy (C(2019) 1655). The CC BY 4.0 statement above comes from the EUR-Lex legal notice.

## 4. Changed since 2025

- **AI Act**
  - GPAI, governance and penalties rules have applied since 2.8.2025.
  - Reg. (EU) 2026/1744 amended the Act and has been in force since 27.7.2026 (details in section 2).
  - General application started on 2.8.2026.
  - The new prohibitions and the Art. 50(2) legacy deadline both apply from 2.12.2026, which is already past.
- **GDPR**
  - The text is unchanged.
  - New separate act: Reg. (EU) 2025/2518 on additional procedural rules for cross-border GDPR enforcement (OJ 12.12.2025; in force 1.1.2026; applies **2.4.2027**). It is not in the corpus.
  - The Digital Omnibus is still pending.
- **CRD**
  - Dir. (EU) 2023/2673 has applied since **19.6.2026**. It adds the Art. 11a online "withdraw from contract here" function and Arts 16a-16e on distance financial services.
  - Dir. (EU) 2024/825 has applied since **27.9.2026**. It adds information on guarantees, durability, reparability and software updates.
- **UCPD:** Dir. (EU) 2024/825 has applied since **27.9.2026**. It covers environmental claims, sustainability labels and durability, and adds new Annex I blacklist items.
- **PLD**
  - The new Dir. (EU) 2024/2853 covers products placed on the market or put into service after 8.12.2026. Software and AI count as products.
  - The May 2026 corrigendum moved the Art. 2(1) cut-off from 9 to 8 December.
  - Dir. 85/374/EEC is repealed from 9.12.2026 but still governs older products.
- **DCSD and UCTD:** no textual change. The corrigenda in 2025-2026 affect other language versions only.
- **New proposals:** the Digital Fairness Act package of 11.11.2026.

## 5. Size of the EU layer (approx_tokens = chars/4)

| File | Status | approx tokens |
|---|---|---|
| ai-act.txt | in_force | 155,683 |
| gdpr.txt | in_force | 87,651 |
| ai-act-amending-reg-2026-1744.txt | in_force | 37,445 |
| crd.txt | in_force | 37,204 |
| dcsd-2019-770.txt | in_force | 30,126 |
| pld-2024-2853.txt | in_force | 21,710 |
| ucpd.txt | in_force | 19,186 |
| uctd-93-13.txt | in_force | 6,986 |
| pld-85-374-repealed.txt | repealed (transitional) | 5,306 |
| digital-omnibus-com-2025-837-draft.txt | draft | 54,033 |
| digital-fairness-act-com-2026-1100-draft.txt | draft | 49,939 |
| **Total** | | **~505,300** (in force + repealed ~401,300; drafts ~104,000) |

## 6. Suggested additional EU acts (not downloaded)

CELLAR marks each of these as in force. The dates come from CELLAR metadata.

- **Digital Services Act**, Reg. (EU) 2022/2065: online platforms, dark patterns (Art. 25), recommender systems, ads transparency.
- **ePrivacy Directive** 2002/58/EC: Art. 5(3) on cookies and access to terminal equipment. It is the target of the Digital Omnibus and of COM(2026) 1110.
- **Data Act**, Reg. (EU) 2023/2854: applies from 12.9.2025; connected-product data access and cloud switching.
- **Cyber Resilience Act**, Reg. (EU) 2024/2847: reporting obligations from 11.9.2026; main obligations from 11.12.2027.
- **European Accessibility Act**, Dir. (EU) 2019/882: applies to e-commerce and other services since 28.6.2025.
- **Sale of Goods Directive** (EU) 2019/771: goods with digital elements.
- **Price Indication Directive** 98/6/EC: Art. 6a on price reductions.
- **Representative Actions Directive** (EU) 2020/1828: collective redress; its Annex I covers the AI Act and consumer acts.
- **GDPR procedural Regulation** (EU) 2025/2518: applies from 2.4.2027.

## 7. Not verified or not downloaded

- **eur-lex.europa.eu blocks scripted access.** It returns an AWS WAF bot challenge (HTTP 202 with an empty or JavaScript body) to curl and WebFetch. All texts were therefore taken from the Publications Office CELLAR endpoints, which serve the same official EUR-Lex documents. The legal notice and the Council press release were read in a browser.
- **No OEIL page for the Digital Fairness Act.** The page for 2026/0356(COD) returned HTTP 500, so the EP stage of the DFA is unverified.
- **85/374/EEC exists only as a consolidated PDF.** It was converted with Ghostscript and reflowed, so minor layout artefacts may remain.
- **Recitals of amending acts are not included.** This covers Dir. 2015/2302, 2019/2161, 2023/2673 and 2024/825. Their texts are in `_raw/eu` for the last three.
- **National transposition of the directives was not checked.** For the PLD the deadline was 9.12.2026.
- **Draft files contain the Commission's text only.** The explanatory memoranda, financial statements, the Council mandate and EP amendments are not included.

## Extension (2026-12-14)

Built on 2026-12-14 and 2026-12-15 with the same method as above: CELLAR content negotiation (`Accept: application/xhtml+xml`, `Accept-Language: eng`) and the CELLAR SPARQL endpoint. Status was checked through the CELLAR "amends", "corrects" and in-force metadata, a title search of all 2025-2026 Commission proposals and adopted acts, and the OEIL procedure files. The build script is `corpus-scripts-eu/build_corpus_ext.py`; the converter is `xhtml2text.py`, unchanged. Raw downloads are in `corpus/_raw/eu/`.

Where CELLAR has no English manifestation of the consolidated version (DSA, Data Act, EAA, Geo-blocking, Pay Transparency, 2000/78), the authentic OJ text is used. Each of these acts has never been amended, and any English corrigendum is reproduced as a separate part.

### Status table

| Act | File | Status (2026-12-14) | Key dates | Version used |
|---|---|---|---|---|
| **ePrivacy Directive** 2002/58/EC | `eprivacy.txt` | In force; no textual change since 2009 | EIF 31.7.2002; transposition 30.10.2003; 2009/136 changes (Art. 5(3) cookie consent) by 25.5.2011 | Consolidated 02002L0058-20091219 + recitals (1)-(49) |
| **Pay Transparency Directive** (EU) 2023/970 | `pay-transparency-2023-970.txt` | In force; **transposition deadline 7.6.2026 passed** | EIF 6.6.2023; transposition 7.6.2026; first pay-gap reports 7.6.2027 (250+ and 150-249 workers), 7.6.2031 (100-149) | OJ text (never amended) |
| **Employment Equality Framework Directive** 2000/78/EC | `equality-framework-2000-78.txt` | In force; never amended | EIF 2.12.2000; transposition 2.12.2003 (age/disability up to 2.12.2006) | OJ text |
| **Racial Equality Directive** 2000/43/EC | `racial-equality-2000-43.txt` | In force; **amended by Dir. (EU) 2024/1499** | EIF 19.7.2000; transposition 19.7.2003; Art. 13 deleted from 19.6.2026 | Consolidated 02000L0043-20260619 + recitals |
| **Gender Equality Directive (recast)** 2006/54/EC | `gender-equality-2006-54.txt` | In force; **amended by Dir. (EU) 2024/1500** | EIF 15.8.2006; transposition 15.8.2008; Art. 20 deleted from 19.6.2026 | Consolidated 02006L0054-20260619 + recitals |
| **Platform Work Directive** (EU) 2024/2831 | `platform-work-2024-2831.txt` | In force; **transposition deadline 2.12.2026 passed** | EIF 1.12.2024; transposition 2.12.2026; review 2.12.2029 | Consolidated 02024L2831-20241111 (incl. EN corrigendum C1) + recitals |
| **Digital Services Act** (EU) 2022/2065 | `dsa.txt` | In force; never amended | EIF 16.11.2022; some provisions 16.11.2022; general application 17.2.2024 | OJ text |
| **Data Act** (EU) 2023/2854 | `data-act.txt` | In force; never amended; Digital Omnibus pending | EIF 11.1.2024; applies 12.9.2025; Art. 3(1) for products placed after 12.9.2026; no switching charges from 12.1.2027; Ch. IV legacy contracts 12.9.2027 | OJ text + EN corrigendum R(01) |
| **European Accessibility Act** (EU) 2019/882 | `eaa-2019-882.txt` | In force; never amended | EIF 27.6.2019; transposition 28.6.2022; applies 28.6.2025; Art. 4(8) by 28.6.2027; transition to 28.6.2030 | OJ text |
| **Cyber Resilience Act** (EU) 2024/2847 | `cra-2024-2847.txt` | In force; **amended by EHDS Reg. (EU) 2025/327 Art. 104 (applies 26.3.2027, not yet consolidated)** | EIF 10.12.2024; Ch. IV (notified bodies) 11.6.2026; **Art. 14 reporting 11.9.2026**; EHDS changes 26.3.2027; general 11.12.2027; certificates valid to 11.6.2028 | Consolidated 02024R2847-20241120 (incl. EN corrigenda C1-C3) + recitals + Part C (EHDS Art. 104) |
| **E-Commerce Directive** 2000/31/EC | `ecommerce-2000-31.txt` | In force; **Arts 12-15 deleted by DSA from 17.2.2024** | EIF 17.7.2000; transposition 16.1.2002 | Consolidated 02000L0031-20240217 + recitals |
| **Price Indication Directive** 98/6/EC | `price-indication-98-6.txt` | In force | EIF 18.3.1998; applies 18.3.2000; Art. 6a (prior price for reductions) 28.5.2022 | Consolidated 01998L0006-20220528 + recitals |
| **Geo-blocking Regulation** (EU) 2018/302 | `geo-blocking-2018-302.txt` | In force; never amended | EIF 22.3.2018; applies 3.12.2018; Art. 6 for older agreements 23.3.2020 | OJ text + EN corrigendum R(01) |
| **NIS2 Directive** (EU) 2022/2555 | `nis2-2022-2555.txt` | In force; never amended; amendment proposal pending | EIF 16.1.2023; transposition 17.10.2024; applies 18.10.2024 (NIS1 repealed) | Consolidated 02022L2555-20221227 (incl. EN corrigendum C1) + recitals |

### Amended, repealed or pending in 2025-2026

- **Adopted, already in the consolidated texts**
  - Directive (EU) 2024/1499 deleted Chapter III (Art. 13) of Directive 2000/43/EC.
  - Directive (EU) 2024/1500 deleted Art. 20 of Directive 2006/54/EC.
  - Both apply from 19.6.2026. The equality-body rules now sit in those two directives, which are not in the corpus. Directive 2024/1499 also covers the grounds of Directive 2000/78/EC without amending its text.
- **Adopted, not yet consolidated:** EHDS Regulation (EU) 2025/327, Art. 104, amends CRA Arts 13(4) and 31(3) and inserts Art. 32(5a). It applies from 26.3.2027 and is reproduced as Part C of `cra-2024-2847.txt`.
- **Adopted, related to ePrivacy but no textual change:** Regulation (EU) 2026/1881 is a temporary CSAM derogation from ePrivacy Arts 5(1) and 6(1). It has been in force since 31.7.2026, runs to 3.4.2028, and is not included.
- **Pending proposals (none adopted)**
  - Digital Omnibus COM(2025) 837, which would amend ePrivacy, the Data Act and NIS2. Status is as in section 2.
  - NIS2 targeted amendment COM(2026) 13, procedure 2026/0012(COD). OEIL: "Awaiting committee decision" (ITRE draft report 24.9.2026).
  - Digital Networks Act COM(2026) 16, procedure 2026/0013(COD), which would amend ePrivacy. OEIL: "Awaiting committee decision".
  - COM(2026) 1110, procedure 2026/0357(COD), amending the CRD and ePrivacy. OEIL: "Preparatory phase in Parliament".
  - Public Procurement Act COM(2026) 590, procedure 2026/0265(COD), which would amend the EAA and the CRA. OEIL: "Awaiting committee decision".
  - New CPC Regulation COM(2026) 1120, procedure 2026/0358(COD), which would amend the Geo-blocking Regulation.
- **No amending or postponing proposal was found** for the Pay Transparency Directive, the Platform Work Directive, the DSA, Directive 2000/78/EC or the E-Commerce Directive.

### Licence

The licence is the same as in section 3: Commission Decision 2011/833/EU and the EUR-Lex legal notice. Commercial and non-commercial reuse is allowed with acknowledgement. Consolidated texts are CC BY 4.0, so acknowledge the source and indicate changes. Metadata is CC0, and only the OJ is authentic. Each file header and meta records the same LICENCE and ATTRIBUTION strings as the existing files.

### Relevance to HireFlow

- **ePrivacy:** Art. 5(3) requires cookie and tracker consent on the candidate and employer web apps. Art. 13 covers marketing emails.
- **Pay Transparency:** Art. 5 requires pay-range information for applicants, bans pay-history questions, and requires gender-neutral job ads. Employer customers need these features in HireFlow.
- **2000/78:** it prohibits direct and indirect discrimination on age, disability, religion and sexual orientation in recruitment (Art. 3(1)(a)). This matters for AI CV ranking.
- **2000/43:** it prohibits race and ethnic-origin discrimination in access to employment. This is a proxy-variable risk for AI ranking.
- **2006/54:** it prohibits sex discrimination in access to employment and in pay. This is a gender-bias risk for AI ranking.
- **Platform Work:** HireFlow is probably out of scope, because it does not organise work (Art. 2(1)(a)(iii)). Arts 7-11 are still a benchmark for automated decisions.
- **DSA:** it applies if HireFlow hosts job ads or candidate profiles: notice and action, dark patterns (Art. 25), recommender transparency (Art. 27).
- **Data Act:** Ch. VI covers cloud and SaaS switching, with no switching charges from 12.1.2027. Ch. IV covers unfair B2B data terms in employer contracts.
- **EAA:** the paid consumer plan sold online is an "e-commerce service" (Art. 2(2)(f)) with Annex I accessibility duties. Microenterprises are exempt.
- **CRA:** pure SaaS is mostly out of scope. It applies to any downloadable app or component and to remote data processing that is essential to it. Art. 14 reporting has applied since 11.9.2026.
- **E-Commerce:** it covers information duties (Art. 5), commercial communications (Arts 6-7), and the online order process (Arts 9-11).
- **Price Indication:** it covers goods only. Art. 6a on price reductions applies to subscription "discounts" only by analogy; the CRD and UCPD govern service pricing.
- **Geo-blocking:** no blocking or different terms for NL, BG or other EU customers of electronically supplied services (Art. 4(1)(b)), and no payment discrimination (Art. 5).
- **NIS2:** HireFlow is probably not an in-scope entity. It is affected indirectly through employer customers' supply-chain security requirements (Art. 21(2)(d)).

### Checks (grep and the engine's `buildArticleIndex`)

Every file has `Article N` headings on their own line, and the engine's indexer finds all of them. The counts are:

| File | Articles indexed | Notes |
|---|---|---|
| ePrivacy | 23 | 1-21, plus 14a and 15a |
| Pay Transparency | 37 | |
| 2000/78 | 21 | |
| 2000/43 | 18 | Art. 13 deleted |
| 2006/54 | 35 | Art. 20 deleted; Annexes I-II |
| Platform Work | 32 | |
| DSA | 93 | |
| Data Act | 50 | |
| EAA | 35 | Annexes I-VI |
| CRA | 71 | Annexes I-VIII |
| E-Commerce | 20 | Arts 12-15 deleted |
| Price Indication | 15 | Includes 6a |
| Geo-blocking | 11 | |
| NIS2 | 46 | Annexes I-III |

Things to know when reading these counts:
- `grep -c '^Article '` is higher than the article count for NIS2 (114) and 2006/54 (45), because their correlation tables contain rows such as `Article 1 | Article 1`. The engine's heading regex needs the heading to end the line, so it ignores those rows.
- The single E-Commerce annex is titled just `ANNEX` in the source, so it is not indexed as `annexi`.
- Recitals are present as follows:
  - ePrivacy (1)-(49)
  - 2000/43 (1)-(28)
  - 2006/54 (1)-(41)
  - Platform Work (1)-(73)
  - CRA (1)-(130)
  - E-Commerce (1)-(65)
  - Price Indication (1)-(14)
  - NIS2 (1)-(144)
  - In the OJ-text files, the recitals sit in place in the preamble.

### Tokens (approx_tokens = chars/4)

| File | approx tokens |
|---|---|
| dsa.txt | 104,347 |
| cra-2024-2847.txt | 86,636 |
| data-act.txt | 73,899 |
| nis2-2022-2555.txt | 68,427 |
| eaa-2019-882.txt | 41,997 |
| platform-work-2024-2831.txt | 28,081 |
| pay-transparency-2023-970.txt | 23,265 |
| eprivacy.txt | 17,427 |
| geo-blocking-2018-302.txt | 16,632 |
| ecommerce-2000-31.txt | 16,419 |
| gender-equality-2006-54.txt | 13,789 |
| equality-framework-2000-78.txt | 8,664 |
| racial-equality-2000-43.txt | 6,234 |
| price-indication-98-6.txt | 4,427 |
| **Extension total** | **~510,200** (all in force) |
| **EU layer total** (with section 5) | **~1,015,500** |

**Skipped:** none of the 12 requested acts; all fit within the ~700k budget. Not included:
- Equality-body Directives (EU) 2024/1499 and 2024/1500, whose effects are already in the consolidations.
- EHDS Regulation (EU) 2025/327 in full; only Art. 104 is included.
- Regulation (EU) 2026/1881.
- Implementing and delegated acts under the DSA, CRA and NIS2.
- Recitals of amending acts (e.g. Directive 2009/136/EC, recital 66 on cookies).
