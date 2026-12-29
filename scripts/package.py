"""Build a standalone CloudFormation template and optional Amplify ZIP."""
from pathlib import Path
from textwrap import indent
from zipfile import ZipFile, ZIP_DEFLATED
import sys
import re

root = Path(__file__).resolve().parents[1]
out = root / "evidence"
out.mkdir(exist_ok=True)
template = (root / "template.yaml").read_text()
code = indent((root / "backend/app.py").read_text(), "        ")
template = template.replace("      CodeUri: backend/", "      InlineCode: |\n" + code)
template = template.replace("Handler: app.handler", "Handler: index.handler")
(out / "campuscare.yaml").write_text(template)
if len(sys.argv) > 1:
    endpoint = sys.argv[1]
    if not re.fullmatch(r"https://[a-z0-9]+\.execute-api\.eu-west-2\.amazonaws\.com", endpoint):
        raise SystemExit("Expected a London API Gateway endpoint without a trailing slash")
    with ZipFile(out / "frontend.zip", "w", ZIP_DEFLATED) as archive:
        for name in ("app.js", "index.html", "style.css", "campus.svg"):
            archive.write(root / "frontend" / name, name)
        archive.writestr("config.js", f"const API = '{endpoint}'\n")
