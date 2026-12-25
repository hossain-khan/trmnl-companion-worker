"""Validate the screenshot assessments and build the standalone HTML report."""

from collections import Counter
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIT = ROOT / "docs" / "layout-audit"
IMAGES = ROOT / "tests" / "images"


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def index(entries, key):
    indexed = {entry[key]: entry for entry in entries}
    require(len(indexed) == len(entries), f"Duplicate {key} in assessments")
    return indexed


audit = json.loads((AUDIT / "layout-render-assessments.json").read_text())
require(audit["schema_version"] == 1, "Unsupported audit schema")
findings = index(audit["findings"], "id")
renderings = index(audit["renderings"], "image")
expected = {path.name for path in IMAGES.glob("*.png")}
require(
    set(renderings) == expected,
    f"Missing assessments: {sorted(expected - renderings.keys())}. "
    f"Missing screenshots: {sorted(renderings.keys() - expected)}",
)
for finding in findings.values():
    require(finding["severity"] in {"warning", "broken"}, f"Invalid severity: {finding['id']}")

counts = Counter()
affected = Counter()
examples = {}
cards = []
for name, rendering in renderings.items():
    issue_ids = rendering["issue_ids"]
    require(len(set(issue_ids)) == len(issue_ids), f"Duplicate findings for {name}")
    require(set(issue_ids) <= findings.keys(), f"Unknown finding for {name}")
    for field in ("variation", "device", "orientation", "view"):
        require(rendering[field] in audit[f"{field}s"], f"Unknown {field} for {name}")
    require(isinstance(rendering["dark_mode"], bool), f"Invalid dark-mode flag for {name}")
    device = "dark" if rendering["dark_mode"] else rendering["device"]
    expected_name = f"{rendering['variation']}-{device}-{rendering['orientation']}-{rendering['view']}.png"
    require(name == expected_name, f"Screenshot metadata does not match {name}")
    severities = {findings[issue]["severity"] for issue in issue_ids}
    status = "broken" if "broken" in severities else "warning" if severities else "pass"
    require(rendering["status"] == status, f"Incorrect status for {name}")
    require(rendering["assessment"].strip(), f"Missing assessment for {name}")
    counts[status] += 1
    affected.update(issue_ids)
    for issue in issue_ids:
        examples.setdefault(issue, name)
    issues = ", ".join(f'<a href="#{escape(issue)}">{escape(issue)}</a>' for issue in issue_ids)
    screenshot = f"../../tests/images/{escape(name)}"
    cards.append(f"""
<article id="{escape(name)}">
  <a href="{screenshot}"><img loading="lazy" src="{screenshot}" alt="{escape(name)}"></a>
  <h3>{escape(name.removesuffix('.png'))}</h3>
  <p><strong class="{status}">{status.title()}</strong> {escape(rendering['assessment'])}</p>
  <p>{issues}</p>
</article>""")

details = [
    f"""<li id="{escape(issue)}"><strong>{escape(finding['title'])}</strong>
    <span class="{finding['severity']}">{finding['severity'].title()} · {affected[issue]} renderings</span>
    <p>{escape(finding['description'])}</p><p>{escape(finding['fix'])}</p>
    <a href="#{escape(examples[issue])}">View an affected rendering</a></li>"""
    for issue, finding in findings.items()
    if issue in examples
]
summary = " · ".join(f"{counts[status]} {status}" for status in ("pass", "warning", "broken"))
title = escape(audit["title"])
report = f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
  body {{ font: 1rem/1.5 system-ui, sans-serif; margin: 2rem auto; padding: 0 1rem; max-width: 76rem; color: #222; background: #f8fafc; }}
  main {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr)); gap: 1rem; }}
  article {{ background: white; border: 1px solid #cbd5e1; padding: .85rem; }}
  h3 {{ font-size: 1rem; overflow-wrap: anywhere; }}
  img {{ width: 100%; height: 13rem; object-fit: contain; background: #eef2f6; }}
  .pass {{ color: #166534; }} .warning {{ color: #854d0e; }} .broken {{ color: #991b1b; }}
</style>
<h1>{title}</h1>
<p>{escape(audit['subtitle'])}</p>
<p>Reviewed {escape(audit['updated_at'])} · Commit <code>{escape(audit['audited_commit'])}</code></p>
<p>{len(renderings)} renderings · {summary}</p>
<h2>Findings</h2>
<ul>{''.join(details)}</ul>
<h2>Renderings</h2>
<main>{''.join(cards)}</main>
</html>
"""
(AUDIT / "layout-audit-report.html").write_text(report)
print(f"Validated {len(renderings)} screenshot assessments ({summary})")
