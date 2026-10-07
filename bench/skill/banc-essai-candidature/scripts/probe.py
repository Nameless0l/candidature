import json
import shutil
import subprocess
import sys
import urllib.error
import urllib.request


def command_version(command):
    if not shutil.which(command[0]):
        return "absent"
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=20)
    except Exception as error:
        return f"erreur ({type(error).__name__})"
    lines = (result.stdout or result.stderr).strip().splitlines()
    return lines[0] if lines else "présent"


def module_version(name):
    try:
        module = __import__(name)
    except ImportError:
        return "absent"
    return str(getattr(module, "Version", getattr(module, "__version__", "présent")))


def network():
    try:
        urllib.request.urlopen("https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.12/pdfmake.min.js", timeout=8)
        return "oui"
    except urllib.error.HTTPError as error:
        return f"partiel (HTTP {error.code})"
    except Exception as error:
        return f"non ({type(error).__name__})"


print(json.dumps({
    "python": sys.version.split()[0],
    "node": command_version(["node", "--version"]),
    "pdflatex": command_version(["pdflatex", "--version"]),
    "reportlab": module_version("reportlab"),
    "network": network(),
}, ensure_ascii=False, indent=2))
