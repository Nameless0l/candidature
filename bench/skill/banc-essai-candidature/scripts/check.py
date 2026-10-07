import json
import re
import sys
import unicodedata

BANNED_WORDS = ["passionné", "motivé", "dynamique", "rigoureux"]
LONG_DASHES = "\u2013\u2014"
SAMPLE = "Étudiant passionné \u2014 profil rigoureux. Disponible dès septembre."
EXPECTED_RULES = ["R1", "R2", "R2", "R5"]


def fold(text):
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(character for character in decomposed if unicodedata.category(character) != "Mn")


def check(text):
    violations = []
    if any(dash in text for dash in LONG_DASHES):
        violations.append({"rule": "R1", "message": "Tiret long interdit."})
    folded = fold(text)
    for word in BANNED_WORDS:
        if re.search(rf"\b{re.escape(fold(word))}\w*", folded):
            violations.append({"rule": "R2", "message": f"Mot interdit : « {word} »."})
    if re.search(r"(^|[.!?]\s+)disponible des\b", folded):
        violations.append({"rule": "R5", "message": "Écrire « Je suis disponible dès »."})
    return violations


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        rules = [item["rule"] for item in check(SAMPLE)]
        print("self-test: ok" if rules == EXPECTED_RULES else f"self-test: échec {rules}")
    else:
        print(json.dumps(check(sys.stdin.read()), ensure_ascii=False, indent=2))
