"""Refresh the standalone slide deck after editing the bundled Markdown copies."""

import json
import re
from pathlib import Path

deck = Path(__file__).resolve().parent
languages = ("en", "th")
library = {}

for language in languages:
    folder = deck / "references" / language
    library[language] = {
        path.relative_to(folder).as_posix(): path.read_text(encoding="utf-8")
        for path in sorted(folder.rglob("*.md"))
    }

if not library["en"] or library["en"].keys() != library["th"].keys():
    missing_thai = sorted(library["en"].keys() - library["th"].keys())
    missing_english = sorted(library["th"].keys() - library["en"].keys())
    raise SystemExit(f"Reference pairs differ. Missing Thai: {missing_thai}. Missing English: {missing_english}.")

page = deck / "index.html"
source = page.read_text(encoding="utf-8")
payload = json.dumps(library, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
marker = r'(<script type="application/json" id="embedded-references">\n).*?(\n</script>)'
updated, count = re.subn(marker, lambda match: match[1] + payload + match[2], source, flags=re.S)
if count != 1:
    raise SystemExit("Expected exactly one embedded reference block in index.html.")
page.write_text(updated, encoding="utf-8")
print(f"Embedded {len(library['en'])} Markdown references in each language.")
