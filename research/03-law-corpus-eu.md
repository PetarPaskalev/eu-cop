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
