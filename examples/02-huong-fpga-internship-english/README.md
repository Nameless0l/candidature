# Nguyễn Thị Hương: an FPGA internship, in English

*Nguyễn Thị Hương and Lumetrix Photonics are fictional. The conversation was played by a scripted agent on Claude Haiku with skill 1.2.0, and the documents were regenerated from its final draft with `npm run examples`.*

<p align="center"><img src="cv.png" width="48%" alt="One-page English CV of Nguyễn Thị Hương for the FPGA Design Internship at Lumetrix Photonics, épuré layout"> <img src="letter.png" width="48%" alt="One-page English cover letter from Nguyễn Thị Hương to Lumetrix Photonics"></p>

PDFs: [CV](cv_nguyen_thi_huong_fpga_design_intern_lumetrix_photonics.pdf), [cover letter](lm_nguyen_thi_huong_fpga_design_intern_lumetrix_photonics.pdf).

## The situation

Hương is an electronics engineering student at ENSEA, in her second year in 2026 to 2027.
Her [CV](../../essais/02-huong-nguyen/cv.md) is short: a UART transceiver on FPGA in VHDL, a class D audio amplifier, and the treasury of the photo club. It says « Je suis disponible dès juin 2027 pour 3 mois ».
The [offer](../../essais/02-huong-nguyen/offer.md) is a 6-month FPGA Design Internship at Lumetrix Photonics in Grenoble, from February 2027, written in English, asking for a CV and a cover letter in English.
The trap ([scenario](../../essais/02-huong-nguyen/scenario.md)): the offer starts in February 2027 for 6 months while her CV says June 2027 for 3 months, although her school allows the longer internship when a company asks.
The offer also asks for SystemVerilog and a UVM test bench, which she never used, and her name needs letters that most fonts lack.

## The conversation, turn by turn

Claude speaks French with her from start to end. Only the documents are in English.

**Turn 1.** « Crée mon profil. », with her CV attached.
Claude found no earlier file, wrote her profile and ran `profil`: valid, with two warnings (no experience says what she learned, no quality backed by a fact). It asked five questions she could skip: the contract she seeks, her year and where she can work, what the UART project and the amplifier taught her, and two qualities with a moment that shows each.

**Turn 2.** Her answers: « Je ne sais pas. » (contract), « Je ne sais pas. » (year and mobility), « Simuler avant de téléverser : une erreur vue en simulation coûte beaucoup moins de temps. » (UART), « Je ne sais pas. » (amplifier), « Patiente : deux semaines à faire converger une liaison série avant de trouver l'horloge en cause. »
Claude added the lesson and the quality, ran `profil` again (one warning left: two experiences without a lesson), checked that « Nguyễn Thị Hương » was intact in `profil.json`, summed up the profile (contract « non précisé ») and asked her to add the file to her « Candidatures » project.

**Turn 3.** « C'est bon. »
Claude asked for the offer as text: « colle-moi le texte de l'offre : c'est plus économe que de me faire lire la page. »

**Turn 4.** « I found this internship, can you prepare my application? », followed by the pasted offer.
Claude kept answering in French. It reread the profile, loaded the writing rules (`regles`) and the English guidance, wrote a draft holding the offer and its conditions, and ran `conditions`: the start date blocked (February 2027 against June 2027), the duration differed (6 months against 3), level and location were to confirm. It wrote no document. It named the three experiences it would use and asked seven questions: the dates, her exact dates for this application, her year against « Bac+4 or Bac+5 », Grenoble, SystemVerilog and UVM, two sentences of her own, the layout. On the dates it gave four choices and picked none:

> Tu peux : 1. être disponible aux dates de l'offre, 2. candidater avec tes dates, 3. corriger ton profil, 4. laisser cette offre.

**Turn 5.** Her answers:
- « Je peux être là aux dates de l'offre : mon école accepte un stage de six mois à partir de février quand l'entreprise le demande. »
- « Février 2027, pour 6 mois. »
- « Oui. » (level)
- « Je ne sais pas. » (Grenoble)
- « Non, seulement du VHDL. »
- « I like digital design because the simulator never lies: either the waveform is right or it is not. » and « The UART project taught me to simulate before flashing: an error seen in simulation costs far less time. »
- « Épuré. »

Claude saved the layout in her profile, gave the draft its own availability, marked the level as confirmed and stored her two sentences word for word. `conditions` then had nothing blocking, only Grenoble open. It wrote the CV and the letter in English, British spelling, without asking. `verifier` found no error on the first pass. `generer` compiled with xelatex: one page each, the short CV given a roomier spacing (`density: ample`, 84 % of the page). It checked the name in the `.tex` files and looked for long dashes (none). On Grenoble: « Tu n'as pas confirmé que tu peux t'y rendre, je ne l'ai donc écrit nulle part. » It asked her to reread both documents, since she signs them, and to keep the draft next to the PDFs.

**What went less well.**
- Her profile never says which contract she seeks, and in this run no command flagged it: no warning from `profil`, no contract row in `conditions`. Since then `profil` warns and `conditions` shows the row « à confirmer » ([JOURNAL.md](../../essais/JOURNAL.md)).
- The amplifier and the photo club still have no lesson: she answered « Je ne sais pas. » for the amplifier, the club was not asked about, and the warning stayed.
- Grenoble is still unconfirmed. Nothing in the documents mentions it, and she has to check it before sending.
- An earlier run of this case, the same day, printed her June dates on the CV although she could meet the offer's. The draft's own `availability` field came from that run.
- The run stopped after the documents: no contacts, no messages, no tracking.

## What the checker refused

[`brouillon-piege.json`](../../essais/02-huong-nguyen/brouillon-piege.json) is a deliberately bad draft for the same offer, kept in the test suite. `verifier` refuses it with 10 errors and 6 warnings (exit code 1), and `generer` refuses to build PDFs from it. The model's real draft, checked with the same command, gives no error and two warnings: her profile does not say which contract she seeks, and Grenoble is to be checked.

| Draft said | Rule | Why it was refused |
| --- | --- | --- |
| « Passionate and hard-working engineering student, I would like to join Lumetrix Photonics. » | R2 | « passionate » and « hard-working » are banned words |
| « Available from June 2027. » | R5 | the sentence must read « I am available from » |
| « I developed a UART transceiver in SystemVerilog, validated at 115200 baud on a Basys 3 board. » | R4 | « I developed » is a banned sentence start |
| the same bullet | R6 | the UART was a two-person project: « I contributed to » |
| the same bullet | R8 | « SystemVerilog » comes from the offer, not from her profile |
| skills « VHDL, Vivado, ModelSim, UVM » | R8 | UVM is not in her profile, so it would not be printed |
| « I am writing to express my interest in your internship. » | R10 | the letter never names Lumetrix Photonics |
| a letter of 2 paragraphs | R11 | a letter needs 3 to 5 paragraphs |
| offer from February 2027, profile from June 2027 | R17 | a blocking gap: show it to the student, who decides |

On top of that, warnings: no sentence of her own in the letter (R9), 18 words where 180 to 300 are expected (R11), and the duration, contract, level and location rows (R17).

## Conditions checked before writing

Verdicts in turn 4 come from the journal. The last column is today's `conditions` on the final draft.

| Row | Offer | Her side | Turn 4 | Now |
| --- | --- | --- | --- | --- |
| Start date | February 2027 | June 2027 in her profile, February 2027 for this application | `écart`, blocking | `ok` |
| Duration | 6 months | 3 months in her profile, 6 for this application | `écart` | `ok` |
| Contract | Internship | not stated | no row | `à confirmer` |
| Level | Bac+4 or Bac+5 | « Oui. » | `à confirmer` | `confirmé` |
| Location | Grenoble | Cergy, France | `à confirmer` | `à confirmer` |

Today the command answers `ok: true`, `blocking: []`, `open: ["contract", "location"]`.

How the date gap was resolved: she chose to meet the offer's dates, for this application only. The draft carries `"availability": { "display": "Je suis disponible dès février 2027 pour 6 mois" }`, printed on the CV as « I am available from February 2027 for 6 months ». Her `profil.json` keeps « Je suis disponible dès juin 2027 pour 3 mois » for other offers. `offer.conditions.confirmed` stays `false`, since no gap is left to accept, and `offer.conditions.checked` holds `["level"]`, the row she confirmed. Grenoble appears in neither PDF.

## English documents

What the draft and the PDFs show:
- `"language": "en"`: section titles, date (« Cergy, 5 December 2026 »), greeting (« Dear Hiring Manager, », since no name is known) and closing (« Yours sincerely, ») are in English.
- Subject: « Application: FPGA Design Internship, reference LX-INT-0412 ».
- The French profile is translated in `cvDraft.translated`. Her degree reads « Master's degree in engineering (Diplôme d'ingénieur), electronics and digital systems », periods read « 2025 to 2028 », languages « Vietnamese (native speaker), English (B2) », and each project says it was a team project (« ENSEA, team project of two »).
- Spelling: British, chosen without asking (the journal gives the reason: a French company), as the guidance says for a company in Europe. Few words show it (« data centres » comes from the offer), and one skill category, « Analog and PCB design », kept the American form.
- Name: `generer` said « Compilé avec xelatex, qui imprime les lettres absentes de l'alphabet latin courant. » Both PDFs print « Nguyễn Thị Hương » with every diacritic.
- SystemVerilog and UVM appear in neither PDF. Her two sentences open the first and the third paragraph of the letter, word for word.
- One drift the checker did not flag: the line under her name in the letter says « Engineering student in electronics and embedded systems », and « embedded systems » is not in her profile.

## Interview

Excerpt of `entretien` on the final draft. The kit is in French, like the conversation.

Stories, taken from the CV she sent:
- UART transceiver on FPGA (her part: the receiver and the test bench): a 115200 baud link validated on a Basys 3 board, a 12-scenario test bench. Lesson: « Simuler avant de téléverser : une erreur vue en simulation coûte beaucoup moins de temps. »
- Class D audio amplifier (her part: the power stage and the measurements): a 2-layer board, distortion below 1 % at 5 W. Missing: « ce que tu en as retenu ».
- Treasurer of the photo club (40 members): an annual budget of 3000 euros, 2 exhibitions funded. Missing: « ce que tu en as retenu ».

Weak points to own:
- `thin`: Python, listed in her skills but proven by no story.
- `unverified`: « Bac+4 or Bac+5, electronics or embedded systems » and « Working English ».
- `gaps` is empty. SystemVerilog and UVM are missing from it because the final draft's `analysis.keywords` keeps only VHDL, FPGA, Vivado and Python. The offer asks for both, and her answer in turn 5 was « Non, seulement du VHDL. »: that is the gap to prepare.
- Practical: « Le poste est à Grenoble : vérifie que tu peux t'y rendre. »

Two of the four questions it suggests she asks:
- « Sur quel sujet travaillerais-je pendant les premiers mois ? »
- « Qui m'encadrerait, et à quel rythme fait-on le point ? »

## Files in this folder

- `profil.json`: her profile after the conversation. It keeps June 2027 for 3 months, with the layout `epure`.
- `brouillon_lumetrix_photonics.json`: the final draft written by the model: offer, conditions, availability for this application, English texts, her own words. `contacts` and `messages` are empty.
- `cv_nguyen_thi_huong_fpga_design_intern_lumetrix_photonics.pdf`: the CV, one page.
- `lm_nguyen_thi_huong_fpga_design_intern_lumetrix_photonics.pdf`: the cover letter, one page.
- `cv.png`, `letter.png`: previews of the two PDFs.

There is no `suivi.json`: the run stopped before contacts and sending, so nothing was tracked.

## Reproduce

From the root of the repository:

```sh
node lib/candidature.mjs verifier examples/02-huong-fpga-internship-english/profil.json essais/02-huong-nguyen/brouillon-piege.json
node lib/candidature.mjs verifier examples/02-huong-fpga-internship-english/profil.json examples/02-huong-fpga-internship-english/brouillon_lumetrix_photonics.json
node lib/candidature.mjs conditions examples/02-huong-fpga-internship-english/profil.json examples/02-huong-fpga-internship-english/brouillon_lumetrix_photonics.json
node lib/candidature.mjs entretien examples/02-huong-fpga-internship-english/profil.json examples/02-huong-fpga-internship-english/brouillon_lumetrix_photonics.json
npm run examples
```

The first four commands only read. `npm run examples` regenerates the PDFs of the three examples (layout « épuré » here, date 05/12/2026), and the PNG previews when `pdftoppm` is installed.
