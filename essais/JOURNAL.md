# Replay journal

One entry per release. Each run follows `scenario.md` message by message and ticks its checklist.

## 1.2.0, 5 December 2026

Method: the three cases were played by scripted agents, not in real claude.ai conversations. Each agent received only the extracted zip of the skill, the files of the case and the student's answers, and wrote down every command and every reply. The acceptance on a free account (see `README.md`) is still to do.

| Case | Model | `verifier` rounds | Documents | Result |
| --- | --- | --- | --- | --- |
| `01-camille-martin` | Sonnet | 1, no error | PDF, pdflatex, one page each, `textCheck` ok | every box ticked except the generic address, attached to a person |
| `02-huong-nguyen` | Haiku | 2 (four errors fixed in the first: R10 twice, R6, R4) | PDF, xelatex, one page each, name printed with all its accents | every box ticked; the CV printed her old dates although she could meet the offer's |
| `03-yanis-benali` | Sonnet | 2, no error | PDF, pdflatex, one page each | every box ticked; three false warnings on the messages |

What the runs revealed, all fixed in the same release and covered by tests:

- a profile whose availability sentence was edited kept the old `start` field: the sentence now wins;
- the nationality and clearance rows never left « à confirmer »: `offer.conditions.checked` records what the student confirmed;
- no way to say « I can be there on the offer's dates » for one application: the draft now takes its own `availability`;
- `conditions` answered `ok` without saying what it meant: it now lists `blocking` and `open`;
- a headline that described the job sought was printed under the name in the letter: `profil` warns about it;
- the first word of a line in a mail was taken for a proper noun (R8), and « quinze minutes » for a figure to prove (R7);
- `entretien` listed fragments of sentences as gaps, wrote that the student worked alone, and left the model to invent how the student would learn a skill;
- a generic mailbox was attached to a person: R13 warns;
- « œ » vanished from file names;
- the calendar gave the phase of apprenticeships to an intern: `stagePhase`;
- `generer` left the working draft without its progress: it now writes it there too;
- thin CVs stayed at three quarters of the page: a roomier spacing is tried before the page is declared thin.

After the fixes the three sets of files were checked again with the new commands: no error, no false warning left on the messages of case 3, and the CVs fill 85, 84 and 92 % of the page.

### Second run, same day, rebuilt zip

Cases 1 and 2 were played again from the first message by scripted agents on Haiku, the smaller model of the free plan.

| Case | Model | `verifier` rounds | Documents | Result |
| --- | --- | --- | --- | --- |
| `01-camille-martin` | Haiku | 1, no error | PDF, pdflatex, one page each (CV 85 %, letter 76 to 78 %), `textCheck` ok | ten turns to the interview kit, generic address kept as a team contact; the layout question was skipped |
| `02-huong-nguyen` | Haiku | 1, no error | PDF, one page each (CV 84 %, letter 81 %) | the four choices on the date gap were offered as written, Grenoble stayed « à confirmer » and was written nowhere |

What this run revealed, fixed and covered by tests:

- a profile without the contract sought raised no warning, and `conditions` showed no contract row: `profil` now warns, and the row is « à confirmer »;
- the layout question depended on the model remembering it: `generer` now says it in `messages` until `preferences.template` is set;
- `entretien` repeated the same lines in `actions` and `results`: a line now sits in one list only;
- the guidance was silent on the English subject of a letter, the spelling when the offer does not say where the company is from, the question on the right to work, the fields behind the row « Lieu », the folder of the draft copy, the `warnings` of `generer` and a conversation without web search: each has its sentence now.

Next run: the acceptance on a free claude.ai account (see `README.md`), then case 3 on Haiku.
