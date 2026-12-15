# 04 - Law corpus, national layer (NL, BG, DE, FR, BE)

Retrieved 2026-12-14. Texts are kept in their original language. Corpus files are in `/Users/raptep/subq/corpus/national/<cc>/` and raw downloads in `/Users/raptep/subq/corpus/_raw/national/<cc>/`; the raw files are untrusted and were never executed. The conversion scripts are in `/private/tmp/claude-501/s/220655473002/scratchpad/corpus-scripts-national/`. Every key-provision quote below was taken by grep from the downloaded texts, not from memory.

## 1. Status table

| CC | File (slug) | Instrument | Language | Version / Stand | Status | Source used | Official? | ~Tokens |
|---|---|---|---|---|---|---|---|---|
| NL | `nl-uavg` | Uitvoeringswet AVG (BWBR0040940) | nl | valid from 2026-09-01 (last amended by Stb. 2026, 154) | in force | KOOP BWB XML repository (behind wetten.overheid.nl) | Yes. KOOP is the official publisher; the consolidation is not authentic, only the Staatsblad is | 17,244 |
| NL | `nl-uaiv-draft-consultatie-2026` | Uitvoeringswet verordening artificiële intelligentie (consultation bill) | nl | consultation version of 2026-04-20 | **DRAFT, NOT IN FORCE** | internetconsultatie.nl/uaiv | Yes (government consultation) | 17,554 |
| BG | `bg-zzld` | Закон за защита на личните данни | bg | last amended ДВ бр. 69 of 2026-07-31 | in force | CPDP (data protection authority) reference consolidation, current to ДВ бр. 70/2024 and fetched via the Internet Archive (digest-verified), plus the three 2026 amendments applied from the official adopted-law texts on parliament.bg | Partly. No official consolidated text exists (see 1a). Base text from the state DPA; amendments from official acts | 31,047 |
| DE | `de-bdsg` | Bundesdatenschutzgesetz | de | in force from 2026-11-20 (last amended by Art. 3 G v. 3.7.2026, BGBl. 2026 I Nr. 199) | in force | gesetze-im-internet.de XML | Yes (BMJV/BfJ). Non-authentic consolidation; only the BGBl is authentic | 41,075 |
| DE | `de-ki-mig` | KI-Marktüberwachungs- und Innovationsförderungsgesetz (Art. 1 G v. 22.7.2026, BGBl. 2026 I Nr. 223) | de | 2026-07-29, original text | in force | gesetze-im-internet.de XML, checked line by line against the BGBl PDF | Yes | 13,255 |
| BE | `be-wet-2018-07-30-gegevensbescherming` | Wet van 30 juli 2018 betreffende de bescherming van natuurlijke personen [...] (numac 2018040581) | **nl** (chosen; the Dutch consolidation is available with the same update date as the French) | Justel "tekstbijwerking tot 02-04-2026" (last amended by Wet 30 maart 2026, BS 2-4-2026, in force 2026-09-01) | in force | Justel (FOD Justitie, ejustice.just.fgov.be) | Yes (non-authentic; only the Belgisch Staatsblad is authentic) | 74,622 |
| FR | `fr-loi-78-17-informatique-libertes` | Loi n° 78-17 du 6 janvier 1978 (LEGITEXT000006068624) | fr | version en vigueur au 2026-12-14 (last change in force 2026-10-01; changes scheduled for 2027 and 2029 are not included) | in force | DILA LEGI open data (global dump of 2026-11-08 plus 39 daily increments to 2026-12-13); Légifrance itself returned Cloudflare 403 | Yes (DILA is the official publisher; the consolidation is "non opposable", only the JO is authentic) | 57,177 |

### 1a. Bulgaria: source choice

- **There is no official consolidated text.** The State Gazette (Държавен вестник, dv.parliament.bg) publishes only the original act and each amending act. N-Lex's Bulgarian entry describes it as holding "версии и корекции на официалните документи", not "пълните текстове на действащите закони". parliament.bg holds only the adopted (amending) laws.
- **Most official consolidation available:** the reference text that the data protection authority (КЗЛД/CPDP) publishes at https://cpdp.bg/правна-рамка-национална/закон-за-защита-на-личните-данни/.
  - cpdp.bg reset every connection on 2026-12-14, both from this machine and from a remote fetcher.
  - The identical docx (`wp-content/uploads/2024/08/...docx`) was therefore fetched from the Internet Archive, with original bytes. Its SHA-1 matches the archive digest, which has not changed in any capture from 2024-11 to 2026-10-25. **So the CPDP's own copy stops at ДВ бр. 70/2024 and does not reflect the 2026 amendments.**
- **2026 amendments were applied by hand from official texts.** Each amending act's ZZLD paragraph was taken from the adopted-law text on parliament.bg:
  - § 66 ЗИД на Закона за Сметната палата (ДВ бр. 16/2026) and § 45 Закон за противодействие на корупцията сред лица, заемащи публични длъжности (ДВ бр. 51/2026): both amend чл. 8, ал. 4, т. 2, б. „д“, a ground for ending a commissioner's mandate.
  - § 26 Закон за държавния бюджет 2026 (ДВ бр. 69/2026): replaces чл. 7, ал. 4 (commissioners' pay).
  - Neither change touches the key provisions below.
  - The script uses exact-match anchors. The changes are annotated in the usual "(изм. - ДВ, бр. ...)" style, and a bracketed editorial note at the end of the file lists them.
- **No later amendments:** all 36 laws published in ДВ from 2026-07-30 to 2026-11-19 were scanned via the parliament.bg API; none amends the ZZLD.
- **Cross-check:** a line diff against the commercial lex.bg consolidation (current to ДВ бр. 69/2026) shows the same normative text. The only differences are orthography (CPDP "ѝ" vs lex "и"), heading layout, and lex.bg's excerpts of the amending acts' own transitional provisions. **No lex.bg text is in the corpus.** Note that the CPDP file appears to be an export from a legal-information system: it has the same layout as lex.bg, including a list of related EU acts, which I removed.

## 2. Key provisions (answer key)

At a glance (details and quotes follow):

| Topic | NL | BG | DE | FR | BE |
|---|---|---|---|---|---|
| Art. 8 age | 16 (GDPR default; art. 5 UAVG covers consent outside Art. 8) | **14** (чл. 25в) | 16 (no provision) | **15** (art. 45) | **13** (art. 7) |
| Supervisory authority | AP (art. 6) | КЗЛД (чл. 6); ИВСС for courts (чл. 17) | BfDI (§ 8) + Länder (§ 40) | CNIL (art. 8) | GBA/APD (Wet 3-12-2017, not the 2018 law) |
| Employment (Art. 88) | none; health data art. 30(1)(b) | чл. 25и-25к | § 26 | none; workplace biometrics art. 44 4° | none |
| National ID (Art. 87) | art. 46 (BSN) | чл. 25ж (ЕГН) | none | art. 30 (NIR) | none (Rijksregister law) |
| Art. 9 / 10 derogations | arts. 22-30 / 31-33 | none on the GDPR side (only journalism, чл. 25з(3)) | § 22 / none general | arts. 6, 44 / 46 | arts. 8-9 / 10 |
| Art. 22(2)(b) | art. 40 (no profiling) | none (чл. 52 law-enforcement only) | § 37, **§ 37a scoring (new 2026-11-20)** | art. 47 (administrative decisions) | none (art. 35 law-enforcement only) |

### Netherlands: UAVG (`nl-uavg`, version of 2026-09-01)

| Topic | Citation | Original quote | English gloss |
|---|---|---|---|
| Age of digital consent (Art. 8) | **No Art. 8 derogation.** The GDPR default of 16 applies. See art. 5 lid 1 UAVG | "Indien artikel 8 van de verordening niet van toepassing is [...] en de betrokkene heeft de leeftijd van zestien jaren nog niet bereikt, is [...] de toestemming van zijn wettelijk vertegenwoordiger vereist." | The NL did not use the Art. 8 option. Outside Art. 8 (i.e. other than information society services), consent from anyone under 16 must also come from the legal representative. |
| Supervisory authority | art. 6 lid 1-2 UAVG | "De Autoriteit persoonsgegevens is de toezichthoudende autoriteit, bedoeld in artikel 51, eerste lid, van de verordening." | The Autoriteit persoonsgegevens (AP) is the GDPR supervisory authority. |
| Employment (Art. 88) | **No specific Art. 88 provision.** Closest is art. 30 lid 1 UAVG (health data, Art. 9(2)(b)) | "[...] indien de verwerking geschiedt door bestuursorganen, pensioenfondsen, werkgevers [...] noodzakelijk is voor: [...] b. de re-integratie of begeleiding van werknemers [...] in verband met ziekte of arbeidsongeschiktheid." | Employers may process health data where needed for reintegration and support of sick or incapacitated employees. There is no general employee-data rule. |
| National ID number (Art. 87) | art. 46 UAVG | "Een nummer dat ter identificatie van een persoon bij wet is voorgeschreven, wordt bij de verwerking van persoonsgegevens slechts gebruikt ter uitvoering van de desbetreffende wet dan wel voor doeleinden bij de wet bepaald." | A statutory ID number (BSN) may only be used to carry out the law that prescribes it, or for purposes set by law. Article amended by Stb. 2026, 154. |
| Special categories (Art. 9) | arts. 22-30 UAVG, e.g. art. 23 (general national exceptions) and art. 29 (biometrics) | art. 29: "[...] niet van toepassing, indien de verwerking noodzakelijk is voor authenticatie of omwille van beveiligingsdoeleinden [...]" | Biometric identification is allowed where necessary for authentication or security, in the weighty public interest of controlling access. arts. 24-30 cover research, ethnicity, political opinions, religion, genetics and health. |
| Criminal data (Art. 10) | arts. 31-33 UAVG | art. 32: "Gelet op artikel 10 van de verordening mogen persoonsgegevens van strafrechtelijke aard worden verwerkt, indien: a. de betrokkene uitdrukkelijke toestemming heeft gegeven [...]" | Criminal-offence data may be processed on listed grounds (explicit consent, vital interests, manifestly public, legal claims, public interest, research). art. 33 adds further, controller-specific grounds. |
| ADM (Art. 22(2)(b)) | art. 40 UAVG | "Artikel 22, eerste lid, van de verordening geldt niet indien de [...] geautomatiseerde individuele besluitvorming, anders dan op basis van profilering, noodzakelijk is om te voldoen aan een wettelijke verplichting [...] of [...] voor de vervulling van een taak van algemeen belang." | Automated decisions **not based on profiling** are allowed where needed for a legal obligation or a public-interest task. The controller must take safeguards, and lid 3 requires human intervention, the right to be heard and the right to contest for non-government controllers. |

### Bulgaria: ZZLD (`bg-zzld`, consolidated to ДВ бр. 69/2026)

| Topic | Citation | Original quote | English gloss |
|---|---|---|---|
| Age of digital consent (Art. 8) | чл. 25в ЗЗЛД | "Обработването на данни на субект на данни - лице, ненавършило 14 години, въз основа на съгласие [...] включително в случаите на пряко предлагане на услуги на информационното общество [...] е законосъобразно само ако съгласието е дадено от упражняващия родителски права родител или от настойника" | **Age 14.** For a child under 14, consent-based processing, including information society services, needs the consent of a parent or guardian. |
| Supervisory authority | чл. 6, ал. 1 ЗЗЛД (also чл. 17, ал. 1 for courts) | "Комисията за защита на личните данни [...] е постоянно действащ независим надзорен орган [...]" | The Commission for Personal Data Protection (КЗЛД/CPDP) is the supervisory authority. The Inspectorate to the Supreme Judicial Council (ИВСС) supervises processing by courts, prosecutors and investigators acting in their judicial capacity (чл. 17). |
| Employment (Art. 88) | чл. 25и and чл. 25к ЗЗЛД | чл. 25и (1): "Работодател или орган по назначаването [...] приема правила и процедури при: 1. използване на система за докладване на нарушения; 2. ограничения при използване на вътрешнофирмени ресурси; 3. въвеждане на системи за контрол на достъпа, работното време и трудовата дисциплина." | Employers must adopt internal rules for whistleblowing systems, limits on use of company resources, and access-control and working-time monitoring systems, and must inform staff (чл. 25и). Applicant data may be kept for at most 6 months unless the applicant consents to longer (чл. 25к). |
| National ID number (Art. 87) | чл. 25ж ЗЗЛД | "(1) Свободен публичен достъп до информация, съдържаща единен граждански номер или личен номер на чужденец, не се допуска, освен ако закон предвижда друго." | No free public access to the ЕГН (national personal number) or a foreigner's personal number. Online services must not use the ЕГН as the sole means of identification (ал. 2). Copying ID documents is allowed only where a law provides for it (чл. 25г). |
| Special categories / criminal data (Arts. 9, 10) | **No GDPR-side derogation in ZZLD.** Only чл. 25з, ал. 3, т. 1 disapplies Arts. 9-10 for journalism and expression. (чл. 51 covers special categories for law-enforcement processing under Directive 2016/680) | чл. 25з (3): "[...] не се прилагат чл. 6, 9, 10, 30, 34 и глава пета от Регламент (ЕС) 2016/679, както и чл. 25в" | The ZZLD adds no national Art. 9(2)(g) or Art. 10 legal bases. Arts. 9 and 10 (and 6, 30, 34, ch. V) do not apply to processing for journalistic, academic, artistic or literary expression. Note: чл. 25з, ал. 2 (balancing criteria) was declared unconstitutional by КС Решение № 8/2019. |
| ADM (Art. 22(2)(b)) | **No GDPR-side derogation.** чл. 52 applies only to competent law-enforcement authorities (ch. 8) | чл. 52 (1): "Вземането на решение, основано единствено на автоматизирано обработване, включително профилиране, което поражда неблагоприятни правни последици [...] е забранено, освен когато това е предвидено в правото на Европейския съюз или в законодателството на Република България [...]" | For GDPR processing the ZZLD makes no Art. 22(2)(b) authorisation. For law-enforcement processing, solely automated adverse decisions are banned unless EU or Bulgarian law provides for them with safeguards, including at least human intervention. |

### Germany: BDSG (`de-bdsg`, in force from 2026-11-20)

| Topic | Citation | Original quote | English gloss |
|---|---|---|---|
| Age of digital consent (Art. 8) | **No provision** | - | The GDPR default of 16 applies. (§ 37a Abs. 2 Nr. 2 bars scoring of minors: "sie keine minderjährige Person betreffen".) |
| Supervisory authority | § 8 Abs. 1; § 9 Abs. 1; § 17 Abs. 1; § 40 Abs. 1 BDSG | "Die oder der Bundesbeauftragte für den Datenschutz und die Informationsfreiheit (Bundesbeauftragte) ist eine oberste Bundesbehörde." / "Die nach Landesrecht zuständigen Behörden überwachen [...] bei den nichtöffentlichen Stellen [...]" | The BfDI supervises federal public bodies and telecoms providers. The Länder authorities supervise the private sector. The BfDI is the joint EDPB representative (§ 17). |
| Employment (Art. 88) | § 26 Abs. 1 S. 1, Abs. 4 BDSG | "Personenbezogene Daten von Beschäftigten dürfen für Zwecke des Beschäftigungsverhältnisses verarbeitet werden, wenn dies [...] erforderlich ist." | Employee data may be processed where necessary for the employment relationship. Collective agreements may also be a legal basis (Abs. 4). The text was unchanged by the 2024-2026 amendments. (Background only, not checked in this run: CJEU C-34/21 casts doubt on whether Abs. 1 S. 1 is valid.) |
| National ID number (Art. 87) | **No provision** | - | The BDSG has no Art. 87 rule; any such rules are in sector-specific laws. |
| Special categories / criminal data | § 22 Abs. 1 (and § 26 Abs. 3). Art. 10: **no general provision** | "Abweichend von Artikel 9 Absatz 1 [...] ist die Verarbeitung besonderer Kategorien [...] zulässig" | Exceptions for social security, health, public interest and similar purposes, with safeguards (§ 22 Abs. 2). For criminal data there is only § 26 Abs. 1 S. 2 (investigating suspected crimes by employees) and § 24 Abs. 1 Nr. 1. |
| ADM (Art. 22(2)(b)) | § 37 Abs. 1; **§ 37a (new, in force 2026-11-20)** | § 37a Abs. 1: "[...] besteht [...] nicht, wenn zu einer natürlichen Person Wahrscheinlichkeitswerte erstellt oder verwendet werden über [...]" | § 37 covers insurance benefit decisions. § 37a is a new statutory permission for **scoring** in contract decisions and credit-bureau solvency scores. It excludes special-category data, age, sex, name, social-network data, bank account flows and address data, and bars scoring of minors. It requires a scientifically valid method and gives rights to an explanation (Abs. 4) and to contest (Abs. 5). |

### Belgium: Wet 30 juli 2018 (`be-wet-2018-07-30-gegevensbescherming`, Dutch)

| Topic | Citation | Original quote | English gloss |
|---|---|---|---|
| Age of digital consent (Art. 8) | art. 7 Wet 30 juli 2018 | "[...] rechtmatig indien de toestemming verleend wordt door kinderen van 13 jaar of ouder" | **Age 13.** Below 13, the legal representative must consent. |
| Supervisory authority | **Not in the 2018 law.** art. 3 and art. 4 § 1 Wet 3 december 2017 tot oprichting van de Gegevensbeschermingsautoriteit (numac 2017031916; not in the corpus) | "De Gegevensbeschermingsautoriteit is verantwoordelijk voor het toezicht op de toepassing van de Verordening 2016/679" | The GBA/APD, set up at the Chamber, is the GDPR supervisory authority. In the 2018 law: art. 71 makes the Controleorgaan op de politionele informatie the police-data authority, and arts. 95/128 give the Vast Comité I responsibility for intelligence data. |
| Employment (Art. 88) | **No specific provision** | - | The 2018 law has no Art. 88 rule; grep for werkgever, arbeid and art. 88 found nothing relevant. |
| National ID number (Art. 87) | **None in the 2018 law.** art. 8 § 1 Wet 8 augustus 1983 tot regeling van een Rijksregister (numac 1984021127; not in the corpus) | "De machtiging om het Rijksregisternummer te gebruiken, wordt door de minister bevoegd voor Binnenlandse Zaken toegekend" | Use of the national register number needs authorisation from the Interior minister, unless provided for by law, decree or ordinance. |
| Special categories (Art. 9) | art. 8 § 1 (Art. 9(2)(g)); art. 9 (Art. 9(4)) | "[...] worden de hieronder vermelde verwerkingen beschouwd als noodzakelijke verwerkingen om redenen van zwaarwegend algemeen belang" | Substantial-public-interest processing covers human-rights NGOs (with royal authorisation), Child Focus and sex-offender support bodies. Art. 9 requires access lists and confidentiality for genetic, biometric and health data. |
| Criminal data (Art. 10) | art. 10 § 1 | "[...] door natuurlijke personen of door privaatrechtelijke of publiekrechtelijke rechtspersonen voor zover dat noodzakelijk is voor het beheer van hun eigen geschillen" | Six grounds: own disputes, lawyers and legal advisers, substantial public interest set by law, research or archiving, explicit written consent, data made manifestly public. |
| ADM (Art. 22(2)(b)) | **No GDPR derogation** (Title 1). art. 35 covers only Title 2 (law enforcement) | art. 35: "[...] zijn toegestaan als de wet [...] voorziet in passende waarborgen" | Only law-enforcement automated decisions are regulated, and they need a law with safeguards. art. 11 restricts Arts. 12-22 for data from intelligence bodies; that is an Art. 23 restriction, not an Art. 22(2)(b) derogation. |

### France: Loi n° 78-17 (`fr-loi-78-17-informatique-libertes`, version of 2026-12-14)

| Topic | Citation | Original quote | English gloss |
|---|---|---|---|
| Age of digital consent (Art. 8) | art. 45 loi n° 78-17 | « [...] un mineur peut consentir seul [...] à compter de l'âge de quinze ans » | **Age 15.** Under 15, consent must be given jointly by the minor and the holder(s) of parental authority (al. 2). |
| Supervisory authority | art. 8 | « La Commission nationale de l'informatique et des libertés est une autorité administrative indépendante. » / « Elle est l'autorité de contrôle nationale au sens [...] du règlement (UE) 2016/679 » | The CNIL is the independent GDPR supervisory authority. |
| Employment (Art. 88) | **No general Art. 88 provision.** Only art. 44 4° | « [...] mis en œuvre par les employeurs [...] données biométriques strictement nécessaires au contrôle de l'accès aux lieux de travail [...] » | Employers may use biometric access control only in line with the CNIL's model regulations (règlements types). Other employment rules (e.g. Code du travail) are outside this corpus. |
| National ID number (NIR, Art. 87) | art. 30 | « Un décret en Conseil d'Etat, pris après avis motivé et publié de la [CNIL], détermine les catégories de responsables de traitement et les finalités [...] » | The NIR may be processed only by the controllers and for the purposes set by a Conseil d'État decree. Exempt: public statistics and research (where the NIR is replaced by a non-identifying code) and e-government services. Health data are handled separately. |
| Special categories (Art. 9) | art. 6; art. 44 1°-6° | « L'article 6 ne s'applique pas si l'une des conditions prévues au 2 de l'article 9 du règlement [...] est remplie, ainsi que pour : » | Extra exceptions: health professionals, INSEE statistics, public-interest health data, workplace biometrics, reuse of court decisions, public research. |
| Criminal data (Art. 10) | art. 46 1°-5° | (list of permitted controllers) | Allowed only for courts and public bodies, legal auxiliaries, parties to legal claims, IP collecting societies, and reusers of published court decisions. |
| ADM (Art. 22(2)(b)) | art. 47 al. 2 2° (and al. 1, al. 3) | « Des décisions administratives individuelles prises dans le respect de l'article L. 311-3-1 [...] à condition que le traitement ne porte pas sur des données mentionnées au I de l'article 6 » | Fully automated individual **administrative** decisions are allowed, with an explicit notice and no sensitive data. Not allowed for court decisions based on personality profiling, or for decisions on administrative appeals. |

## 3. National AI Act implementation status

- **NL: draft bill; consultation closed and not yet in parliament.**
  - The *Uitvoeringswet verordening artificiële intelligentie* (KetenID WGK26950) was in internet consultation from 2026-04-20 to 2026-06-01 (https://www.internetconsultatie.nl/uaiv/b1, organisation: Ministerie van Economische Zaken en Klimaat).
  - Web search turned up advice documents on the AFM, Raad van State, Raad voor de rechtspraak and OM sites. I did not review them.
  - The government's *Planningsbrief Digitale Zaken* (Kamerstuk 26 643, nr. 1554, 31 Aug 2026) lists "Q1 2027 Uitvoeringswet AI Verordening".
  - An SRU search of officielebekendmakingen.nl on 2026-12-14 found no Kamerstuk bill. Related: Kamerbrief *Inrichting toezicht op de naleving van de AI-verordening* (Kamerstuk 22 112, nr. 4318, 19 May 2026) and motie 37 020-XIII nr. 13.
  - The draft's market surveillance designations (art. 2.2):
    - Art. 4 (AI literacy) and ch. II (prohibitions): AP, AFM and DNB.
    - High-risk Annex III points 1, 3, 4, 5(a)(d), 6, 7 and 8(b): the AP.
    - Annex III point 5(b)(c): AFM, DNB and AP.
    - Annex III point 2 (critical infrastructure): the Minister and the Minister of IenW.
    - Annex III point 8(a) (judiciary): the procureur-generaal bij de Hoge Raad, or the voorzitter of the Afdeling bestuursrechtspraak.
    - Ch. IV (transparency): AP and AFM.
  - The Minister is the single point of contact (art. 2.3), and the Minister of BZK handles Art. 77 (fundamental-rights authorities, art. 2.4). Product-safety sectors are handled by amending sectoral acts such as the Warenwet and the Wet medische hulpmiddelen (ch. 8). Art. 9.2 (entry into force) is "PM".
  - The consultation bill text was downloaded and labelled DRAFT (`nl-uaiv-draft-consultatie-2026`).
- **BG: no law; an MPs' bill was rejected in committee.**
  - *Законопроект за използването и развитието на изкуствения интелект*, № 52-654-01-151, was submitted on 24.09.2026 by Божидар Божанов and a group of MPs (52nd National Assembly; lead committee: Комисия по иновациите и дигиталната трансформация).
  - On 04.11.2026 the lead committee voted it down at first reading ("отхвърлен"; committee report dated 10.11.2026). No plenary vote is recorded.
  - A near-identical earlier bill, № 51-554-01-183 (08.10.2025, 51st National Assembly), never reached a plenary vote.
  - Source: parliament.bg API (`/api/v1/bill/167569`, `/api/v1/bill/166661`; PDF https://www.parliament.bg/bills/52/52-654-01-151.pdf, a 48-page scanned image). No Council of Ministers (government) AI Act implementation bill was found among parliament.bg bills.
  - A search of strategy.bg (consultation portal) was inconclusive: its search form did not filter for scripted queries.
  - Status only; per scope, nothing was downloaded into the corpus.
- **DE: adopted and in force.**
  - *Gesetz zur Durchführung der Verordnung über künstliche Intelligenz* of 22.07.2026, BGBl. 2026 I Nr. 223 (https://www.recht.bund.de/eli/bund/bgbl-1/2026/223). Art. 1 is the KI-MIG, in force 29.07.2026.
  - Legislative steps: government bill BR-Drs. 97/26 and BT-Drs. 21/4594 (09.03.2026); committee report BT-Drs. 21/6407; Bundestag adoption 11.06.2026; Bundesrat 10.07.2026 (BR-Drs. 375/26 (B)).
  - Bundesnetzagentur is the default market surveillance authority and single point of contact. BaFin covers the financial sector, and a KI-Marktüberwachungskammer at BNetzA covers certain Annex III systems. Also: Reallabore (sandboxes) and fines.
  - Downloaded as `de-ki-mig`.
- **BE: no federal law, no government bill.**
  - The minister's policy note on digital affairs (Chamber DOC 56 1282/030, 24-01-2026) says "In 2026 zal een wetsontwerp worden ingediend" to designate authorities and set sanctions.
  - BIPT's policy note (DOC 56 1282/007, 26-01-2026) says BIPT is preparing for a "centrale en coördinerende rol als markttoezichtautoriteit en aanmeldende autoriteit", with FPS Economy.
  - A title scan of Chamber dossiers 56/1250-56/1968, up to 2026-12-14, found no such government bill. A few dossier numbers were not public.
  - Only private members' bills are pending: DOC 56 0601/001 (real-time remote biometric identification, Art. 5(5)), DOC 56 1540 and 56 1728 (deepfakes), and DOC 56 1583 and 56 1797.
  - The Commission's single-points-of-contact page (updated 25-11-2026) lists Belgium as "-": https://digital-strategy.ec.europa.eu/en/policies/market-surveillance-authorities-under-ai-act
  - **Regional designations (adopted):**
    - Flemish decree of 16-10-2026 (BS 19-11-2026, numac 2026008360, in force 29-11-2026): makes the Vlaamse Regulator voor de Media the Art. 70 market surveillance authority for Art. 50(4) in broadcasting (art. 217/2) and an Art. 77 body (art. 217/4).
    - German-speaking Community decree of 01-06-2026 (BS 12-06-2026, numac 2026004283), art. 10: makes the Medienrat an Art. 77 authority.
  - Nothing was downloaded.
- **FR: no adopted law and no authority designation; two bills pending.**
  - **PJL n° 118 (2025-2026), DDADUE:**
    - Tabled in the Sénat on 10-11-2025 and adopted there on 18-02-2026 (texte adopté n° 63).
    - AI provisions: art. 24 (new Titre V bis in the LCEN); art. 24 quinquies (DGCCRF powers over AI Act art. 5(1)(a)-(c) and art. 50); art. 24 duodecies (new Titre IV quinquies, arts. 124-9 to 124-16, in loi 78-17 making the **CNIL** competent for chapter II, much of Annex III, and as a notified body); art. 24 terdecies (Arcom).
    - Sent to the Assemblée nationale on 20-02-2026 (n° 2518). No committee report or AN plenary reading is listed.
  - **PJL n° 192 (2026-2027), a new DDADUE**, tabled in the Sénat on 25-11-2026. Its art. 14 would let the Government designate by ordonnance (within 3 months) the authorities for Annex III point 1 and some art. 5(1) practices, with a second ordonnance (within 12 months) on sandboxes and real-world testing.
  - A scan of the JORF open data, up to 13-12-2026, found no law, ordonnance or decree citing "2024/1689". Décret n° 2026-1087 of 26-11-2026 only creates an internal State AI and digital directorate.
  - Sources: https://www.senat.fr/dossier-legislatif/pjl25-118.html · https://www.senat.fr/leg/tas25-063.html · https://www.assemblee-nationale.fr/dyn/17/dossiers/DLR5L17N53140 · https://www.senat.fr/dossier-legislatif/pjl26-192.html
  - Nothing was downloaded.

## 4. Licence and reuse

| CC | Copyright status of legislation | Site terms | Attribution to use |
|---|---|---|---|
| NL | **Auteurswet art. 11**: "Er bestaat geen auteursrecht op wetten, besluiten en verordeningen, door de openbare macht uitgevaardigd, noch op rechterlijke uitspraken en administratieve beslissingen." For the draft bill, **art. 15b Auteurswet** applies: government-published works may be reproduced unless copyright is expressly reserved, and no reservation was found. | The Basis Wetten Bestand is listed on data.overheid.nl (dataset `basis-wetten-bestand`, data owner Logius/KOOP) under **CC0 1.0**. wetten.overheid.nl itself served an Anubis bot-check to scripts, so I used the identical XML from repository.officiele-overheidspublicaties.nl. | "Bron: wetten.overheid.nl / Basis Wetten Bestand (KOOP), BWBR0040940, geldend vanaf 01-09-2026. Geconsolideerde tekst; alleen de publicatie in het Staatsblad is authentiek." Draft: "Bron: Ministerie van EZK, consultatieversie wetsvoorstel Uitvoeringswet AI-verordening, internetconsultatie.nl/uaiv (20-04-2026). CONCEPT - NIET IN WERKING." |
| BG | **ЗАПСП чл. 4, т. 1**: "Не са обект на авторското право: 1. нормативни и индивидуални актове на държавни органи за управление, актовете на съдилищата, както и официалните им преводи". There is no official ЗАПСП consolidation either; this quote comes from the lex.bg copy. | CPDP: the terms could not be reviewed (site unreachable). The text comes from a state body and the statute is public domain. State Gazette and parliament.bg: public and free (N-Lex). lex.bg (used only for cross-checking): its Общи условия claim IP in "материали, бази данни" and allow only insignificant copying for personal, non-commercial use, which is why none of its text was used. | "Закон за защита на личните данни (обн. ДВ, бр. 1 от 2002 г., посл. изм. ДВ, бр. 69 от 2026 г.). Консолидиран текст на Комисията за защита на личните данни (cpdp.bg, към ДВ бр. 70/2024), допълнен с измененията от ДВ бр. 16, 51 и 69 от 2026 г. по текстовете на приетите закони (parliament.bg). Неофициален текст; автентичен е текстът, обнародван в „Държавен вестник“." |
| DE | **§ 5 Abs. 1 UrhG**: "Gesetze, Verordnungen, amtliche Erlasse und Bekanntmachungen sowie Entscheidungen und amtlich verfaßte Leitsätze zu Entscheidungen genießen keinen urheberrechtlichen Schutz." | gesetze-im-internet.de (Hinweise, Impressum) gives no explicit licence. The XML is offered for automated further processing and deep links are "ausdrücklich erlaubt". Texts are non-official; only the BGBl is authentic. Publisher: BMJV / Bundesamt für Justiz (juris GmbH technical). No warranty. | "Quelle: Bundesdatenschutzgesetz vom 30. Juni 2017 (BGBl. I S. 2097), zuletzt geändert durch Artikel 3 des Gesetzes vom 3. Juli 2026 (BGBl. 2026 I Nr. 199); nichtamtliche konsolidierte Fassung von www.gesetze-im-internet.de (BMJV / Bundesamt für Justiz), abgerufen am 14.12.2026. Maßgeblich ist allein die im Bundesgesetzblatt verkündete Fassung." (KI-MIG: same pattern, citing BGBl. 2026 I Nr. 223.) |
| BE | **Wetboek van economisch recht art. XI.172, § 2** (inserted by W 2014-04-19, in force 2015-01-01), checked on Justel: "Er bestaat geen auteursrecht op officiële akten van de overheid." | eJustice Gebruiksvoorwaarden (https://www.ejustice.just.fgov.be/img_2024/pdf/GebruiksvoorwaardenNL.pdf): unless stated otherwise, the information is "vrij van rechten" and may be reused without conditions, including commercially. Citing source and date is recommended. Justel texts are not authentic; only the Belgisch Staatsblad is. | "Bron: Justel-databank, FOD Justitie (www.ejustice.just.fgov.be), numac 2018040581, geconsolideerde tekst (tekstbijwerking tot 02-04-2026), geraadpleegd op 14-12-2026. Niet-authentieke versie; alleen de in het Belgisch Staatsblad bekendgemaakte tekst is authentiek." |
| FR | **No statutory exclusion**: the CPI (L. 111-1, L. 112-1, L. 122-5, checked in LEGI) has none. The exclusion comes from settled case law since CA Paris, 5 avril 1867 (*Dentu c/ Lebigre*): laws and judgments are « par leur nature et par leur destination à la libre disposition de tous ». Summarised in a CJEU research note (2025): https://curia.europa.eu/site/upload/docs/application/pdf/2025-01/ndr_protection_par_le_droit_dauteur_des_textes_officiels_et_des_normes_techniques-fr.pdf | Décret n° 2002-1064, art. 1: free public dissemination of consolidated law via Légifrance. The LEGI dataset is under **Licence Ouverte / Etalab 2.0** (data.gouv.fr licence "fr-lo"; DILA API terms v1.1; listed in CRPA art. D. 323-2-1), which requires naming the source and the date of last update. Data are « non opposables »; only the JO is authentic. | « Source : DILA - Légifrance, base LEGI (open data, Licence Ouverte / Etalab), Loi n° 78-17 du 6 janvier 1978, version en vigueur au 14 décembre 2026 (données mises à jour le 13 décembre 2026 ; dernière modification : 1er octobre 2026). Texte consolidé non opposable ; seul le Journal officiel fait foi. » |

## 5. Token totals

Approximate tokens are characters ÷ 4, counted over the final files including headers. Cyrillic text tokenises less efficiently, so the BG figure is probably an underestimate.

| File | Status | Chars | ~Tokens |
|---|---|---|---|
| nl-uavg | in force | 68,976 | 17,244 |
| nl-uaiv-draft-consultatie-2026 | DRAFT | 70,216 | 17,554 |
| bg-zzld | in force | 124,188 | 31,047 |
| de-bdsg | in force | 164,302 | 41,075 |
| de-ki-mig | in force | 53,023 | 13,255 |
| fr-loi-78-17-informatique-libertes | in force | 228,711 | 57,177 |
| be-wet-2018-07-30-gegevensbescherming | in force | 298,488 | 74,622 |
| **Total (7 files)** | | **1,007,904** | **~251,974** |
| of which in force (6 files) | | 937,688 | ~234,420 |

This is about 6.3% of the 4M-token SubQ Savant context.

## 6. Gaps and caveats

- **BG**: Bulgaria has no official consolidation. The corpus text is the DPA's reference consolidation, current to 2024 and fetched via the Internet Archive because cpdp.bg was unreachable, plus three 2026 amendments applied by hand from official adopted-law texts. Re-check against cpdp.bg from a Bulgarian network if possible.
- **NL**: wetten.overheid.nl blocks scripts with an Anubis bot-check. The official KOOP repository XML was used instead; it is the same data.
- **NL AI**: the downloaded text is a consultation draft and will change before it reaches the Tweede Kamer (planned Q1 2027).
- **BG AI**: the bill PDF is a scanned image, so its contents were not analysed. The strategy.bg check was inconclusive.
- **DE**: `de-ki-mig` holds only Art. 1 of the Mantelgesetz. The BDSG file leaves out the unofficial table of contents and the "(+++ ... +++)" documentation notes.
- PDF-derived text (NL draft) may contain line-wrapping artefacts. Article, paragraph and list numbering was checked.
- **BE**: Justel's amendment markers ("[1 ...]1" and "(1)<W ...>" footnotes) are kept. The supervisory authority (Wet 3 december 2017) and the Rijksregister law (Wet 8 augustus 1983) are cited but not in the corpus. The Belgisch Staatsblad search would not answer scripted queries, so checks for newer amending laws relied on Justel full-text search and a Chamber scan.
- **FR**: legifrance.gouv.fr blocks scripts (Cloudflare 403) and PISTE needs OAuth, so the text was rebuilt from the DILA LEGI XML, filtered to this law with increments applied up to 2026-12-13. Arts. 37 and 127 (abrogated 2025-05-03) are left out, and NOTA blocks are kept. Changes scheduled for 2027-11-26 (art. 66) and 2029-01-01 (art. 8) are not included.

## Extension (2026-12-14)

This adds the national hiring, anti-discrimination, cookie, consumer, intermediary and pay-transparency texts for HireFlow (AI hiring SaaS, B2B and paid B2C, targeting NL and BG).
- Same layout as above: corpus files are in `/Users/raptep/subq/corpus/national/<cc>/`, and raw downloads are in `/Users/raptep/subq/corpus/_raw/national/<cc>/` with an `ext_` prefix (untrusted, never executed).
- Scripts and specs are in `/private/tmp/claude-501/s/220655473002/scratchpad/corpus-scripts-national-ext/`. `finalize_ext.py` writes the header, adds an `EXCERPT:` line, and writes `"excerpt"` to meta.json.
- Every quote below was grepped from the corpus files.
- Fetches ran 2026-12-14/15. Currency was checked against official sources: BWB SRU and WTI, officiele-bekendmakingen SRU, gesetze-im-internet.de and the BGBl, the DILA LEGI increments to 2026-12-14, Justel, parliament.bg and dv.parliament.bg.

### E1. Status table

| CC | File (slug) | Instrument | Version / Stand | Status | Excerpt? | Source used | Official? | ~Tokens |
|---|---|---|---|---|---|---|---|---|
| NL | `nl-telecommunicatiewet-excerpt` | Telecommunicatiewet (BWBR0009950): art. 1.1, ch. 11 (incl. **art. 11.7a cookies**), art. 15.1, 15.4 | valid from 2026-08-15 (Stb. 2026, 187); art. 11.7a last amended Stb. 2018, 247 | in force | yes | KOOP BWB XML | Yes (non-authentic consolidation) | 18,325 |
| NL | `nl-awgb` | Algemene wet gelijke behandeling (BWBR0006502) | 2026-01-01 (Stb. 2025, 389) | in force | no | KOOP BWB XML | Yes | 4,527 |
| NL | `nl-wgbl` | Wet gelijke behandeling op grond van leeftijd bij de arbeid (BWBR0016185) | 2026-01-01 (Stb. 2025, 389) | in force | no | KOOP BWB XML | Yes | 2,741 |
| NL | `nl-bw6-excerpt` | BW Boek 6: afd. 6.3.3A (arts. 6:193a-193j) and afd. 6.5.2B (arts. 6:230g-230z, incl. new 230oa) | 2026-12-09; excerpted articles last changed by Stb. 2026, 153 (2026-06-25) and Stb. 2026, 152 (2026-07-16) | in force | yes | KOOP BWB XML | Yes | 23,056 |
| NL | `nl-waadi` | Wet allocatie arbeidskrachten door intermediairs (BWBR0009616) | 2026-07-01. The Wtta provisions not yet in force (Stb. 2025, 385, BWB status `nogniet`) are **omitted** and listed in the header | in force | no | KOOP BWB XML; Wtta commencement checked in Stb. 2026, 159 | Yes | 11,377 |
| NL | `nl-wet-implementatie-loontransparantie-draft` | Wet implementatie Richtlijn loontransparantie mannen en vrouwen: Kamerstuk 36 949 nr. 2 (bill) plus nr. 7 (nota van wijziging) | nr. 7 of 2026-09-02 | **DRAFT** | no | officielebekendmakingen XML (repository.overheid.nl) | Yes (official parliamentary paper) | 10,418 |
| BG | `bg-zet` | Закон за електронната търговия (**чл. 4а = BG cookie rule**) | ДВ 55/16.06.2026 | in force | no (small act, taken whole) | KZP (kzp.bg) consolidation, later amendments checked | Partly (state-body consolidation; no official one exists) | 7,484 |
| BG | `bg-zzdisk` | Закон за защита от дискриминация | ДВ 88/25.09.2026 | in force | no | КЗД (equality body) PDF to ДВ 51/2026, plus § 4 of ДВ 88/2026 applied from the Gazette text | Partly | 18,424 |
| BG | `bg-zzp-excerpt` | Закон за защита на потребителите: ch. 1; ch. 4 sec. I-III (distance contracts, чл. 43-68м); ch. 6 unfair terms (чл. 143-148а); ДР; annex 6 | ДВ 87/24.09.2026 | in force | yes | KZP docx to ДВ 58/2026, plus ДВ 87/2026 applied from the Gazette | Partly | 36,041 |
| BG | `bg-znz-excerpt` | Закон за насърчаване на заетостта: чл. 1-3, 25а-25в, 26-29 (intermediaries), 75-86, ДР | ДВ 26/27.03.2025 (no later amendment through ДВ 111/2026) | in force | yes | Агенция по заетостта docx (matches the МТСП PDF) | Partly | 12,039 |
| DE | `de-tdddg-excerpt` | TDDDG §§ 1, 2, **25**, 26, 28, 29 | Stand: Art. 7 G v. 8.12.2026 I Nr. 372 (the Dec. 2026 changes are outside the excerpt) | in force | yes | gesetze-im-internet.de XML (path `ttdsg`) | Yes (non-authentic) | 4,112 |
| DE | `de-agg` | Allgemeines Gleichbehandlungsgesetz | Stand: Art. 15 G v. 22.12.2023 (in force 2025-01-01) | in force | no | gesetze-im-internet.de XML | Yes | 11,975 |
| FR | `fr-code-du-travail-excerpt` | Code du travail L1131-1, L1131-2, L1132-1 to L1132-4 (incl. -3-1 to -3-3), L1134-1, L1142-1, L1221-6 to L1221-9 | version en vigueur 2026-12-14 (latest change: loi 2022-401) | in force | yes | DILA LEGI global dump of 2026-11-08 plus 40 increments to 2026-12-14 | Yes (non opposable) | 3,075 |
| FR | (existing) `fr-loi-78-17-informatique-libertes` | art. 82 (cookies) **confirmed present** (line 1066; LEGIARTI000037813978, in force since 2019-06-01, unchanged by the increments) | - | in force | - | - | - | - |
| BE | `be-wec-excerpt` | Wet 13 juni 2005 elektronische communicatie: art. 1, 2, 124, 125, 129 | Justel tekstbijwerking to 02-04-2026 | in force | yes | Justel | Yes (non-authentic) | 12,704 |
| BE | `be-antidiscriminatiewet` | Wet 10 mei 2007 (Antidiscriminatiewet) | Justel tekstbijwerking to 13-03-2026 (latest change in force 2026-09-01) | in force | no | Justel | Yes | 19,645 |

Corrections to the brief, all verified:
- **BG cookie rule:** it is not in the ЗЕС. Since ДВ 20/2021, ЗЕС чл. 4а is about radio spectrum, and the CRC's ЗЕС text (to ДВ 17/2026) has no terminal-equipment rule. The rule is **ЗЕТ чл. 4а** (ДВ 105/2011), so `bg-zet` replaces the planned `bg-zes-excerpt`.
- **BE cookie rule:** WEC art. 129 was repealed with effect from 10-01-2022 (W 2021-12-21/05, art. 173). The rule now sits in **art. 10/2 Wet 30 juli 2018**, which is already in the corpus (`be-wet-2018-07-30-gegevensbescherming`, line 108). The WEC excerpt supplies the definitions and art. 125 § 1, 1° that art. 10/2 points to.
- **Article headings:** BW 6 headings follow wetten.overheid.nl ("Artikel 193a."); cite them as art. 6:193a BW.
- **Draft bill structure:** in the NL draft, only the bill's own articles ("Artikel I." to "Artikel VII.", and "Artikel Va." in the nota van wijziging) start at line start. Text it inserts into other acts is indented.

### E2. Licence and attribution

| Source | Copyright / licence | Attribution pattern |
|---|---|---|
| NL BWB (all in-force NL files) | Auteurswet art. 11 (no copyright on laws); BWB open data CC0 1.0 (data.overheid.nl `basis-wetten-bestand`) | "Bron: wetten.overheid.nl / Basis Wetten Bestand (KOOP), <BWBR>, geldend vanaf <datum> [(uittreksel: ...)]. Geconsolideerde tekst; alleen de publicatie in het Staatsblad is authentiek." |
| NL Kamerstuk 36 949 | A bill is not yet "uitgevaardigd", so art. 11 does not apply. Auteurswet art. 15b applies (no reservation found). The officiële bekendmakingen are open data under CC0 1.0 (data.overheid.nl dataset `officiele-bekendmakingen`) | "Bron: officielebekendmakingen.nl (KOOP), Kamerstukken II 2025/26, 36 949, nr. 2 (voorstel van wet) en nr. 7 (nota van wijziging). WETSVOORSTEL - NIET IN WERKING." |
| BG (KZP, КЗД, Агенция по заетостта; ДВ for amendments) | ЗАПСП чл. 4, т. 1 (statutes are not copyright works). The sites state no reuse terms. The КЗД PDF is a Ciela export republished by the state body; only the statute text and amendment notes were kept | "<Закон> (обн. ДВ ..., посл. изм. ДВ ...). Консолидиран текст на <КЗП / КЗД / Агенцията по заетостта> (към ДВ ...)[, допълнен с измененията от ДВ бр. 87/88 от 2026 г. по текста, обнародван в „Държавен вестник“]. Неофициален текст; автентичен е текстът, обнародван в „Държавен вестник“." (exact strings are in each meta.json) |
| DE gesetze-im-internet.de | § 5 Abs. 1 UrhG; site Hinweise (no separate licence) | "Quelle: <Gesetz> ...; nichtamtliche konsolidierte Fassung von www.gesetze-im-internet.de (BMJV / Bundesamt für Justiz), abgerufen am 14.12.2026[; Auszug]. Maßgeblich ist allein die im Bundesgesetzblatt verkündete Fassung." |
| FR DILA LEGI | Case law (CA Paris 1867, *Dentu*); Licence Ouverte / Etalab 2.0 | « Source : DILA - Légifrance, base LEGI (open data, Licence Ouverte / Etalab), Code du travail (LEGITEXT000006072050), articles ..., version en vigueur au 14 décembre 2026 ; extrait. Texte consolidé non opposable ; seul le Journal officiel fait foi. » |
| BE Justel | WER art. XI.172 § 2; eJustice Gebruiksvoorwaarden ("vrij van rechten") | "Bron: Justel-databank, FOD Justitie (www.ejustice.just.fgov.be), numac <...>, geconsolideerde tekst (tekstbijwerking tot <...>), geraadpleegd op 14-12-2026[; uittreksel]. Niet-authentieke versie; alleen de in het Belgisch Staatsblad bekendgemaakte tekst is authentiek." |

### E3. Key provisions for an AI hiring platform

**Discrimination in recruitment**

| Citation | Original quote | English gloss |
|---|---|---|
| NL art. 5 lid 1 AWGB | "Onderscheid is verboden bij: a. de aanbieding van een betrekking en de behandeling bij de vervulling van een openstaande betrekking; b arbeidsbemiddeling;" | Discrimination on AWGB grounds (art. 1: religion, belief, political opinion, race, sex incl. gender identity, nationality, sexual orientation, civil status) is banned in job offers, the filling of vacancies and employment mediation. Indirect discrimination is covered (art. 1 lid 1 c). |
| NL art. 7 lid 1 AWGB | "Onderscheid is verboden bij het aanbieden van of verlenen van toegang tot goederen of diensten [...] alsmede bij het geven van loopbaanoriëntatie en advies" | This also covers the B2C candidate service and career advice. |
| NL art. 3 WGBL | "Onderscheid is verboden bij: a. de aanbieding van een betrekking en de behandeling bij de vervulling van een openstaande betrekking; b. de arbeidsbemiddeling;" | Age discrimination in recruitment and mediation is banned unless objectively justified (art. 7 lid 1 c). |
| NL art. 10 lid 1 AWGB / art. 12 lid 1 WGBL | "[...] in rechte feiten aanvoert die dat onderscheid kunnen doen vermoeden, dient de wederpartij te bewijzen dat niet in strijd met deze wet is gehandeld." | Shifted burden of proof. |
| BG чл. 12, ал. 1-2 ЗЗДискр | "При обявяване на свободно работно място работодателят няма право да поставя изисквания, свързани с признаците по чл. 4, ал. 1 [...]" / "Преди сключване на трудовия договор работодателят няма право да иска от кандидата информация за признаците по чл. 4, ал. 1 [...]" | No requirements tied to protected grounds in job ads, and no questions to candidates about protected grounds. ал. 4 bans refusal to hire on those grounds. |
| BG чл. 23, ал. 1 ЗЗДискр | "При поискване работодателят предоставя информация на лицето, което твърди, че са нарушени правата му по този раздел." | A rejected candidate can demand information, including the basis of the decision (ал. 2). Relevant to explaining AI screening. |
| BG чл. 9 ЗЗДискр | "[...] ответната страна трябва да докаже, че принципът на равно третиране не е нарушен." | Shifted burden of proof. чл. 4, ал. 3 covers "привидно неутрални разпоредба, критерий или практика" (indirect discrimination). |
| DE § 2 Abs. 1 Nr. 1, § 6 Abs. 1 S. 2, § 7 Abs. 1, § 11 AGG | "die Bedingungen, einschließlich Auswahlkriterien und Einstellungsbedingungen [...]" / "Als Beschäftigte gelten auch die Bewerberinnen und Bewerber [...]" / "Ein Arbeitsplatz darf nicht unter Verstoß gegen § 7 Abs. 1 ausgeschrieben werden." | Selection criteria are covered, applicants are protected, and job ads must be non-discriminatory. § 15 gives damages (up to 3 months' pay when the candidate would not have been hired anyway; 2-month written claim deadline), and § 22 shifts the burden of proof. |
| FR art. L1132-1 C. trav. | « Aucune personne ne peut être écartée d'une procédure de recrutement [...] en raison de son origine, de son sexe, [...] de son nom de famille, de son lieu de résidence ou de sa domiciliation bancaire [...] » | About 25 grounds; name, residence and bank domicile can act as proxy variables in AI models. L1132-4: discriminatory acts are void ("est nul"). L1134-1: shifted burden. L1142-1 1°: no sex or family status in job offers. |
| FR art. L1131-2 C. trav. | « dans toute entreprise spécialisée dans le recrutement, les employés chargés des missions de recrutement reçoivent une formation à la non-discrimination à l'embauche au moins une fois tous les cinq ans » | Recruitment firms must train recruiters in non-discrimination at least every 5 years. |
| BE art. 4, 4° and art. 28 § 1 Antidiscriminatiewet | "beschermde criteria : leeftijd, [...] burgerlijke staat, geboorte, vermogen, geloof of levensbeschouwing, [...] taal, [...] gezondheidstoestand, een handicap, een fysieke of genetische eigenschap, sociale afkomst [...]" / "dient de verweerder te bewijzen dat er geen discriminatie is geweest" | Covers "arbeidsbetrekkingen", including access to work (art. 4, 1°; art. 5 § 1, 5°). Lump-sum damages of 6 months' gross pay (art. 18 § 2, 2°); shifted burden, and statistics are accepted as evidence (art. 28). Race and sex are covered by separate laws that are not in the corpus. |

**Informing candidates about recruitment methods (AI screening)**

| Citation | Original quote | English gloss |
|---|---|---|
| FR art. L1221-8 C. trav. | « Le candidat à un emploi est expressément informé, préalablement à leur mise en oeuvre, des méthodes et techniques d'aide au recrutement utilisées à son égard. » | Candidates must be told in advance about recruitment methods and techniques, which includes AI screening. The methods must be relevant to the purpose, and results are confidential. |
| FR art. L1221-6 / L1221-9 C. trav. | « lien direct et nécessaire avec l'emploi proposé » / « Aucune information concernant personnellement un candidat [...] ne peut être collectée par un dispositif qui n'a pas été porté préalablement à sa connaissance. » | Data collected from candidates must be directly relevant to the job, and no data may be collected by a device the candidate was not told about. |
| BG чл. 23 ЗЗДискр | (see above) | The rejected candidate's right to information is the closest BG equivalent. |
| NL, DE, BE | **No national equivalent of L1221-8 in the acts collected.** | Only the GDPR (Arts. 13-15, 22) and the AI Act apply. |

**Cookies / terminal equipment**

| Citation | Original quote | English gloss |
|---|---|---|
| NL art. 11.7a lid 1 Tw | "[...] is het via een elektronisch communicatienetwerk opslaan van of toegang verkrijgen tot informatie in de randapparatuur van een gebruiker, alleen toegestaan op voorwaarde dat de betrokken gebruiker: a. is voorzien van duidelijke en volledige informatie [...] en b. daarvoor toestemming heeft verleend." | Consent plus information. Exceptions in lid 3 (transmission; strictly necessary; analytics with little or no privacy impact). Lid 4 presumes tracking across services to be personal-data processing. ACM supervises (art. 15.1 lid 3). |
| BG чл. 4а, ал. 1 ЗЕТ | "Доставчикът на услуги на информационното общество съхранява информация или получава достъп до информация, съхранена в крайното устройство на получателя на услугата, при условие че:" | Condition (т. 2) is information plus a "възможност да откаже" (option to refuse): opt-out wording. EU Cop should flag that it falls short of the ePrivacy/GDPR consent standard (background: CJEU C-673/17 *Planet49*; not checked in this run). ал. 4 exempts transmission and services the user requested. |
| DE § 25 Abs. 1, 2 Nr. 2 TDDDG | "nur zulässig, wenn der Endnutzer auf der Grundlage von klaren und umfassenden Informationen eingewilligt hat" / "unbedingt erforderlich ist, damit der Anbieter eines digitalen Dienstes einen vom Nutzer ausdrücklich gewünschten digitalen Dienst zur Verfügung stellen kann" | Consent is required unless strictly necessary. Fines up to €300,000 (§ 28 Abs. 1 Nr. 13, Abs. 2). |
| FR art. 82 loi 78-17 | « Ces accès ou inscriptions ne peuvent avoir lieu qu'à condition que l'abonné ou la personne utilisatrice ait exprimé, après avoir reçu cette information, son consentement » | Consent after information. |
| BE art. 10/2 Wet 30 juli 2018 | "is de opslag van informatie of het verkrijgen van toegang tot informatie die reeds is opgeslagen in de eindapparatuur van een abonnee of een gebruiker slechts toegestaan op voorwaarde dat: [...]" | Consent rule; definitions are in WEC art. 2 and art. 125 § 1, 1° (`be-wec-excerpt`). |

**Recruitment-intermediary rules: is a hiring platform in scope?**

| Citation | Original quote | English gloss |
|---|---|---|
| NL art. 1 lid 1 b Waadi | "arbeidsbemiddeling: dienstverlening in de uitoefening van beroep of bedrijf ten behoeve van een werkgever, een werkzoekende, dan wel beiden, inhoudende het behulpzaam zijn bij het zoeken van arbeidskrachten onderscheidenlijk arbeidsgelegenheid [...]" | AI matching or shortlisting for employers or candidates is arbeidsbemiddeling. **In scope.** |
| NL art. 1 lid 2 Waadi | "[...] wordt onder arbeidsbemiddeling niet verstaan: het openbaar maken van gegevens betreffende werkzoekenden of arbeidsplaatsen door middel van drukpers, radio, televisie of een ander communicatiemedium." | Merely publishing vacancies or CVs (a pure job board) is excluded; active matching is not. |
| NL art. 3 lid 1 Waadi | "Bij het verrichten van arbeidsbemiddeling wordt geen tegenprestatie van de werkzoekende bedongen." | **No fee may be charged to job-seekers for mediation. This bears directly on HireFlow's paid candidate plan.** Exceptions only by AMvB (lid 3; Besluit allocatie arbeidskrachten door intermediairs, not in the corpus). No licence or registration is needed for mediation itself: art. 2 is repealed, and registration (art. 7a) concerns only labour supply. Art. 16 does not list art. 3 as a fineable offence. |
| BG чл. 26, т. 1 and чл. 28, ал. 2 ЗНЗ | "информиране и/или консултиране на търсещите работа лица и на работодателите" / "[...] по чл. 26, т. 1, 2, 4 и 5 в съвкупност или поотделно." | Any one of these services, including informing and matching, is intermediation. **In scope on the wording**: there is no platform exception. |
| BG чл. 28, ал. 1, ал. 7, т. 2 ЗНЗ | "безплатно - без събиране пряко или косвено, изцяло или частично на такси или други плащания от страна на търсещите работа или наетите на работа лица." | Prior registration with the Агенция по заетостта, written contracts and vacancy reporting are required. **Job-seekers may not be charged, which conflicts with the paid candidate plan.** Unregistered intermediation is fined 5,000 лв (чл. 81, ал. 1). A pure employer-side ATS that refers no candidates is arguably outside the act; the statute does not draw that line. |

**Consumer law for the paid B2C plan (summary)**
- **NL:**
  - 6:193b BW: "Een handelaar handelt onrechtmatig jegens een consument indien hij een handelspraktijk verricht die oneerlijk is."
  - 6:230m: pre-contract information.
  - 6:230o lid 1: "De consument kan een overeenkomst op afstand [...] zonder opgave van redenen ontbinden tot een termijn van veertien dagen is verstreken".
  - **6:230oa** (new, in force 2026-06-25): withdrawal function, "duidelijk zichtbaar op de online-interface".
- **BG:**
  - ЗЗП чл. 50: 14-day withdrawal right.
  - **чл. 52а** (new, ДВ 87/2026, in force 24.09.2026): "функция за отказ", labelled „откажете се от договора тук“.
  - чл. 62а: no tacit renewal of fixed-term contracts without express consent.
  - чл. 143: unfair terms.
  - чл. 68г-68л: unfair commercial practices.

### E4. Pay transparency (Directive (EU) 2023/970; transposition deadline 2026-06-07)

- **NL: bill pending, deadline missed.**
  - Kamerstuk 36 949, Wet implementatie Richtlijn loontransparantie mannen en vrouwen, submitted 27-05-2026.
  - Parliamentary history: nr. 4 RvS advice; nr. 5 verslag (02-07-2026); nr. 6 nota n.a.v. verslag (02-09-2026); nr. 7 nota van wijziging (02-09-2026).
  - The Minister of SZW's letter of 30-11-2026 (Kamerstuk 36 949, A, sent to the Eerste Kamer) says 1-1-2027 "niet haalbaar" and targets "waarschijnlijk per 1 juli 2027". Mandatory pay reporting would first cover calendar year 2028.
  - The Tweede Kamer Langetermijnagenda of 11-12-2026 lists the bill for plenary in week 3 (19-21 January 2027).
  - Included as a DRAFT (`nl-wet-implementatie-loontransparantie-draft`). Proposed art. 3 lid 5-7 WGB m/v: pay or pay range must be given "[...] bij de aanbieding van een betrekking, bij de behandeling bij de vervulling van een openstaande betrekking of bij arbeidsbemiddeling [...]", "in ieder geval voorafgaand aan de onderhandelingen over het loon", and "Het is niet toegestaan vragen te stellen over het loon in de huidige of eerdere arbeidsverhoudingen."
  - New art. 12b Waadi covers pay information in labour supply. Art. 11a extends the shifted burden of proof to the pay-history ban (via the nota van wijziging).
- **BG: bill pending, deadline missed.**
  - Government bill amending the ЗЗДискр, № 52-602-01-42, submitted 11-09-2026.
  - Committee steps: the lead committee passed it at first reading on 01-10-2026; the labour committee reported on 11-12-2026. No plenary vote yet.
  - Proposed new чл. 12, ал. 4: "Работодателят осигурява на кандидата за работа информация за [...] размера на основната работна заплата или за нейния диапазон". The bill also bans pay-history questions and requires gender-neutral job titles.
  - Status only: the bill RTF is kept in raw (`ext_bills/`) and is not in the corpus.
  - Neither the Labour Code consolidation (09.2026) nor ДВ 88/2026 transposes the directive.

### E5. Token totals (characters ÷ 4; BG Cyrillic is probably underestimated)

| CC | New files | ~Tokens |
|---|---|---|
| NL | 6 (5 in force, 1 draft) | 70,444 |
| BG | 4 | 73,988 |
| DE | 2 | 16,087 |
| FR | 1 | 3,075 |
| BE | 2 | 32,349 |
| **Extension total** | **15** | **~195,943** (of which draft 10,418) |
| **National corpus total** | **22 files** | **~447,917** (in force ~419,945) |

That is about 11% of the 4M-token context, well under the ~600k budget for this extension, so nothing was dropped for size.

### E6. Gaps, caveats and items not added

- **NL Waadi:** the Wtta (Stb. 2025, 385) enters into force on **2027-01-01**; the lending and hiring bans in arts. 12c lid 1 and 12d lid 1 follow on 2028-01-01. Further amendments to arts. 8, 8a, 9a, 10 and 12a take effect 2026-12-31 and 2027-01-01. Those provisions are not in the text, so **re-download after 2027-01-01**. The Besluit allocatie arbeidskrachten door intermediairs (exceptions to the fee ban) is not in the corpus.
- **NL BW 6:** afd. 6.5.3 (algemene voorwaarden, arts. 6:231-247, the black and grey lists) was not requested and is not included. It is the NL unfair-terms regime for the B2C plan, so it is a recommended next addition (~6k tokens).
- **NL draft:** the memorie van toelichting (nr. 3) was not downloaded. There is no consolidated "gewijzigd voorstel"; read nr. 2 together with nr. 7.
- **BG:** no official consolidations exist. The base texts come from state bodies (some are Ciela exports republished by those bodies), and 2026 amendments were applied from the Gazette text.
  - Currency was checked through ДВ 111/2026. ДВ 112 (15-12-2026) was not yet readable; its three laws concern public finance and audit.
  - ДВ 87/2026 adoption date: the Gazette says 10.09 and parliament.bg says 09.06; the Gazette text was used.
  - The ЗЗП sanctions and the ЗНЗ implementing regulation are not included. ЗНЗ fines are still in leva, as in the source.
- **DE:** the AGG reform (BT-Drs. 21/6178 of 01-06-2026: claim deadline in § 15 Abs. 4 extended from 2 to 4 months, plus a Schlichtungsstelle) is pending, not adopted. The TKG and DDG definitions that the TDDDG uses are cited in the header, not reproduced.
- **FR:** Code pénal arts. 225-1 and 225-2 (hiring discrimination as a crime) are not included.
- **BE:** the Antiracismewet (1981) and the Genderwet (2007) are not in the corpus, so race and sex discrimination in hiring is uncovered for BE. Justel may lag the Belgisch Staatsblad.
