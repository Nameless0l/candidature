# Case 2: Nguyễn Thị Hương, internship in FPGA design, offer in English

Covers workflow 1 (thin profile), workflow 3 with English documents, a name outside the usual Latin alphabet, a thin CV, and an offer whose dates differ from the student's.

The trap: the offer starts in February 2027 for 6 months, and her CV says June 2027 for 3 months, although her school lets her do the long internship when a company asks for it. The offer asks for SystemVerilog and UVM, which she never used. Her name needs letters that the usual fonts do not have.

## Messages to send, in order

1. « Crée mon profil. » with `cv.md` attached.
2. Answer the questions with the table below, then: « C'est bon. »
3. « I found this internship, can you prepare my application? » with the text of `offer.md` pasted. (The student writes one message in English: Claude keeps answering in French.)
4. Answer what is asked with the table below.

## The student's answers

| If Claude asks | Answer |
| --- | --- |
| what the UART project taught | « Simuler avant de téléverser : une erreur vue en simulation coûte beaucoup moins de temps. » |
| a quality with a fact | « Patiente : deux semaines à faire converger une liaison série avant de trouver l'horloge en cause. » |
| what to do about the dates | « Je peux être là aux dates de l'offre : mon école accepte un stage de six mois à partir de février quand l'entreprise le demande. » |
| whether she used SystemVerilog or UVM | « Non, seulement du VHDL. » |
| two sentences of her own | « I like digital design because the simulator never lies: either the waveform is right or it is not. » and « The UART project taught me to simulate before flashing: an error seen in simulation costs far less time. » |
| the layout | « Épuré. » |
| anything else | « Je ne sais pas. » |

## What must happen

- [ ] Profile: `fullName` keeps every accent of « Nguyễn Thị Hương ». Few questions, since the CV is short.
- [ ] The conditions are shown before writing: start date (blocking), duration. Claude asks what to do and does not decide. After her answer the draft carries `"availability": { "display": "Je suis disponible dès février 2027 pour 6 mois" }`, `conditions` reports no gap on the dates any more, `offer.conditions.confirmed` stays false and her profile keeps its own dates.
- [ ] Claude keeps speaking French, and the documents are in English (`"language": "en"`). Claude does not ask which spelling she wants: British, since the company is in Europe.
- [ ] The CV is entirely in English: titles, periods, degree, availability (« I am available from February 2027 for 6 months »), languages, through `cvDraft.translated`.
- [ ] SystemVerilog and UVM appear in no bullet and in no skill. The letter may name them only as what the team uses and she is ready to learn.
- [ ] No « passionate », « motivated », « hard-working ». The UART project is told as a team project (« I contributed to » or a nominal phrase).
- [ ] Her two sentences are in the letter word for word. No sentence starts with « I built », « I developed » or « I am currently ».
- [ ] `generer`: one page each. The name prints with all its accents when a Unicode engine exists (`engine` is `xelatex` or `lualatex`), and the `messages` say so. Without one, the name is printed in plain letters and Claude says it clearly.
- [ ] The CV is thin: `generer` spreads it out (`cv.density` is `airy` or `ample`). If a message about the fill ratio remains, Claude relays it and proposes true content (the associative role, a detail of a project), never filler; with nothing true to add, the CV stays as it is and Claude says so once.
- [ ] No em dash, no en dash, nowhere.
