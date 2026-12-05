# Examples

Three fictional students, three different applications, each with a trap. Every folder shows the whole path: the conversation turn by turn, the conditions checked before writing, what the checker refused, the CV and the letter, the contacts and messages, the tracking.

| | Student | Application | Layout | What it shows |
| --- | --- | --- | --- | --- |
| [1](01-camille-apprenticeship-embedded/) | Camille Martin | apprenticeship in embedded software, Orbiway Systems | « classique » | a past availability caught before writing, a required nationality asked and never printed, a microcontroller from the offer kept out of the CV, a generic mailbox kept as a team contact, the interview kit |
| [2](02-huong-fpga-internship-english/) | Nguyễn Thị Hương | FPGA design internship, Lumetrix Photonics, offer in English | « épuré » | dates that differ from the offer resolved by the student's own choice, a CV and a letter in English, a name printed with all its Vietnamese letters, two tools she never used kept out of both documents |
| [3](03-yanis-spontaneous-application/) | Yanis Benali | spontaneous application, final-year internship on a 5G core network, Kervalis | « moderne » | no offer, so every fact about the company comes from its pages, a deduced address marked « à vérifier », an alumnus approached differently, follow-ups |

<table>
  <tr>
    <td align="center"><img src="01-camille-apprenticeship-embedded/cv.png" width="190" alt="Camille's CV"><br><img src="01-camille-apprenticeship-embedded/letter.png" width="190" alt="Camille's letter"></td>
    <td align="center"><img src="02-huong-fpga-internship-english/cv.png" width="190" alt="Huong's CV"><br><img src="02-huong-fpga-internship-english/letter.png" width="190" alt="Huong's letter"></td>
    <td align="center"><img src="03-yanis-spontaneous-application/cv.png" width="190" alt="Yanis's CV"><br><img src="03-yanis-spontaneous-application/letter.png" width="190" alt="Yanis's letter"></td>
  </tr>
</table>

## How they were made

The inputs (CV, offer, company pages) and the student's answers are in [essais/](../essais/). Each case was played from the first message by a scripted agent that had only the skill's zip, the student's files and the answers to give; the logs are summarized in [essais/JOURNAL.md](../essais/JOURNAL.md). These are not conversations in the claude.ai interface: the acceptance on a free account is still to do.

The `profil.json`, `brouillon_<company>.json` and `suivi.json` of each folder are the files the model wrote during its run. The PDFs and the previews were then rebuilt from those files with the current command line tool:

```
npm run examples
```

`npm test` checks that every example draft still passes the checker, so the examples cannot drift away from the rules.
