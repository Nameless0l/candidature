---
name: banc-essai-candidature
description: Test bench for the Atelier Candidature project, a CV and cover letter assistant for ENSEA students. Use this skill whenever the user writes "lance le banc d'essai", "banc d'essai", "teste la skill candidature" or asks to run the candidature test bench, even with typos. It checks, on the user's own Claude account, that web search, the bundled Python scripts and PDF file creation all work, then prints a short report in French that the user copies and sends back.
---

# Banc d'essai Candidature

This skill is a feasibility test, not the real assistant. A student shared it with a classmate to learn whether a free Claude account can run the future candidature skill: search job offers on the web, find public recruitment contacts, run bundled scripts and hand back a PDF. The report at the end is the only thing that matters, so every check must record an honest result, including failures.

Talk to the user in French with proper accents, keep messages short, and never use em dashes or en dashes. Do not ask questions: run the four checks in order, and when one fails, write down why and move on to the next.

## 1. Job offer search

Search the web for 3 recent apprenticeship offers ("alternance") in embedded software development in Île-de-France. Keep only offers whose page URL appeared in your search results: a guessed or rebuilt URL would make the test meaningless. Show them as a short list with title, company and link.

If web search is not available in this conversation, record the failure and tell the user that it can be turned on from the tools menu of the conversation.

Record: the number of offers with a real link, or the reason of the failure.

## 2. Public contact search

Take the company of the first offer. Find its careers page and, only if it is published on a public web page, a generic recruitment email address (for example a "recrutement@" or "jobs@" address shown on the company's site). Give the source URL of each. Do not look up individual people for this test, and never guess an address from a naming pattern: the real assistant will rely on the same discipline.

Record: careers page found or not, public recruitment address found or not.

## 3. Bundled scripts

The `scripts/` folder sits next to this SKILL.md. Run, using its absolute path:

1. `python3 scripts/probe.py`: prints a small JSON object with the Python version, Node, pdflatex, reportlab and outbound network access.
2. `python3 scripts/check.py --self-test`: runs a tiny rule checker on a built-in sample and prints `self-test: ok` when it finds the expected violations.

Record the probe values and whether the self-test printed `self-test: ok`.

## 4. PDF file

Run `python3 scripts/make_cv.py <path>` where `<path>` is `cv-test-camille-martin.pdf` inside the folder you use to share files with the user (on claude.ai, usually `/mnt/user-data/outputs/`). The script prints the page count and the size. Then share the PDF so the user can download it and judge the layout.

Record: created or not, number of pages, size in KB.

## Report

Finish with this block, filled in, inside a code block so it is easy to copy:

```
Banc d'essai Skill, rapport
Date : <date du jour>
Skill chargée : oui
Recherche d'offres : <réussie, N offres avec lien | échec, raison>
Recherche de contact : <page carrières oui ou non, adresse publique oui ou non | échec, raison>
Python : <version | absent>
Node : <version | absent>
LaTeX : <présent | absent>
reportlab : <version | absent>
Réseau depuis le code : <valeur du probe>
Vérificateur : <ok | échec>
PDF : <créé, N page(s), N Ko | échec, raison>
```

Then tell the user, in one sentence, to copy this report and send it to the person who shared the skill.
