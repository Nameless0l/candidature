import os
import re
import sys

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import HRFlowable, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

PRIMARY = HexColor("#002D72")
MUTED = HexColor("#444444")
MARGIN = 28
FRAME_PADDING = 6
WIDTH = A4[0] - 2 * MARGIN - 2 * FRAME_PADDING

BASE = ParagraphStyle("base", fontName="Helvetica", fontSize=9.5, leading=11.5, textColor=HexColor("#1A1A1A"))
NAME = ParagraphStyle("name", parent=BASE, fontName="Helvetica-Bold", fontSize=17, leading=20, alignment=TA_CENTER)
HEADLINE = ParagraphStyle("headline", parent=BASE, fontName="Helvetica-Bold", fontSize=12, leading=15, alignment=TA_CENTER)
CENTER = ParagraphStyle("center", parent=BASE, alignment=TA_CENTER)
ITALIC_CENTER = ParagraphStyle("italic_center", parent=CENTER, fontName="Helvetica-Oblique")
JUSTIFIED = ParagraphStyle("justified", parent=BASE, alignment=TA_JUSTIFY)
SECTION = ParagraphStyle("section", parent=BASE, fontName="Helvetica-Bold", fontSize=11.5, leading=14, textColor=PRIMARY, spaceBefore=8)
BOLD = ParagraphStyle("bold", parent=BASE, fontName="Helvetica-Bold")
RIGHT_ITALIC = ParagraphStyle("right_italic", parent=BASE, fontName="Helvetica-Oblique", alignment=TA_RIGHT)
CONTEXT = ParagraphStyle("context", parent=BASE, fontName="Helvetica-Oblique", textColor=MUTED)
CONTEXT_RIGHT = ParagraphStyle("context_right", parent=CONTEXT, alignment=TA_RIGHT)

EXPERIENCES = [
    ("Stage développeur firmware", "juin à août 2025", "Nexatek, Massy", "C, STM32, FreeRTOS, I2C", [
        "Portage du pilote de capteur inertiel vers FreeRTOS, latence d'acquisition ramenée de 12 ms à 3 ms.",
        "Correction d'une corruption mémoire intermittente, isolée en trois jours à l'analyseur logique puis documentée pour l'équipe.",
    ]),
    ("Robot suiveur de ligne autonome", "2025", "Projet d'équipe, 4 étudiants, ENSEA", "C++, STM32, PID", [
        "J'ai participé à la boucle de régulation PID, avec un asservissement stable jusqu'à 1,2 m/s.",
        "Deuxième place au concours inter-promotions, sur 14 équipes.",
    ]),
    ("Analyseur de trames CAN", "2024 à 2025", "Projet personnel, open source", "C++ 17, CMake, GoogleTest", [
        "Décodage de fichiers de 2 Go sans dépasser 50 Mo de mémoire vive.",
        "Couverture de tests de 85 %, projet repris par trois étudiants de la promotion.",
    ]),
]


def section(title):
    return [Paragraph(title.upper(), SECTION), HRFlowable(width="100%", thickness=0.7, color=PRIMARY, spaceBefore=1, spaceAfter=4)]


def row(left, right, left_style=BOLD, right_style=RIGHT_ITALIC):
    table = Table([[Paragraph(left, left_style), Paragraph(right, right_style)]], colWidths=[WIDTH * 0.68, WIDTH * 0.32])
    table.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return table


def bullets(items):
    return ListFlowable([ListItem(Paragraph(item, BASE), leftIndent=10) for item in items], bulletType="bullet", start="•", leftIndent=10, bulletFontSize=7)


def story():
    content = [
        Paragraph("Camille MARTIN", NAME),
        Paragraph("Alternance Ingénieur Développement Embarqué C++", HEADLINE),
        Paragraph("Je suis disponible dès septembre 2026 pour 12 mois", ITALIC_CENTER),
        Paragraph("Cergy, France  ·  (+33) 6 00 00 00 00  ·  camille.martin@exemple.fr", CENTER),
        Spacer(1, 6),
        Paragraph("Développement bas niveau en C et C++ sur microcontrôleurs STM32, avec une expérience du portage de traitements temps réel sous contrainte mémoire.", JUSTIFIED),
    ]
    content += section("Formation")
    content += [row("ENSEA", "2024 à 2027"), Paragraph("Cycle ingénieur, filière Systèmes Embarqués.", BASE)]
    content += section("Compétences techniques")
    content.append(bullets([
        "<b>Langages :</b> C, C++ 17, Python, VHDL",
        "<b>Embarqué :</b> STM32, FreeRTOS, I2C, SPI, UART",
        "<b>Langues :</b> Français (natif), Anglais (C1)",
    ]))
    content += section("Expériences et projets")
    for title, period, context, tech, items in EXPERIENCES:
        content += [row(title, period), row(context, tech, CONTEXT, CONTEXT_RIGHT), bullets(items), Spacer(1, 4)]
    content += section("Distinctions et engagements")
    content.append(bullets(["<b>Responsable technique du club robotique</b> (2025) : 12 membres encadrés."]))
    return content


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "cv-test-camille-martin.pdf"
    folder = os.path.dirname(os.path.abspath(path))
    os.makedirs(folder, exist_ok=True)
    document = SimpleDocTemplate(path, pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN, topMargin=20, bottomMargin=20, title="CV Camille MARTIN")
    document.build(story())
    data = open(path, "rb").read()
    pages = len(re.findall(rb"/Type\s*/Page(?!s)", data))
    print(f"pdf: {os.path.abspath(path)}")
    print(f"pages: {pages}")
    print(f"size_kb: {round(len(data) / 1024)}")


if __name__ == "__main__":
    main()
