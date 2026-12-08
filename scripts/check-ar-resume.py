"""Validate actual PDF extraction, without reversing or repairing extracted digits."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import unicodedata
import pymupdf
import pypdf
from pypdf import PdfReader

parser = argparse.ArgumentParser()
parser.add_argument("--pdf", default="public/resume/Anas_Naser_CV_AR.pdf")
parser.add_argument("--report-dir", default="qa/pdf-extraction")
args = parser.parse_args()
pdf = Path(args.pdf)
career = json.loads(Path("src/data/career.json").read_text(encoding="utf8"))
approved = [
    ("ATEQANIA", "2024-03", "2026-06"),
    ("NQ7GROUP", "2022-10", "2024-02"),
    ("Meem Graphics", "2022-06", "2022-10"),
    ("BlackGem Tech", "2021-11", "2022"),
    ("Trust & Build for Information Technology", "2024-08", "2026-10"),
    ("Rising Point", "2025-05", "2026-08"),
    ("Jeetroom", "2024-04", "2024-10"),
    ("NERDO for IT and Multimedia Services", "2021-05", "2023-06"),
]
assert [(r["company"]["en"], r["startMonth"], r["endMonth"] or str(r["endYear"])) for r in career["roles"]] == approved
assert career["roles"][3]["endMonth"] is None
ascii_digits = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
# This inventory comes from professional source data, not PDF/HTML rendering output.
source_strings = [career["summary"]["ar"], career["experienceNote"]["ar"], career["commerce"]["ar"], str(career["education"]["year"]), "+966 53 821 8768", "anas.coding404@gmail.com"]
for role in career["roles"]:
    source_strings += [role["company"]["en"], role["description"]["ar"], role["startMonth"], role["endMonth"] or str(role["endYear"])]
expected_numbers = Counter(re.findall(r"[0-9]+", "\n".join(source_strings).translate(ascii_digits)))
reader = PdfReader(pdf)
document = pymupdf.open(pdf)
assert len(reader.pages) == len(document) == 2
extractors = {
    "pypdf": "\n".join(p.extract_text() for p in reader.pages),
    "pypdf-layout": "\n".join(p.extract_text(extraction_mode="layout") for p in reader.pages),
    "PyMuPDF": "\n".join(p.get_text() for p in document),
}
report_dir = Path(args.report_dir)
report_dir.mkdir(parents=True, exist_ok=True)
results = []
for name, raw in extractors.items():
    (report_dir / f"{name}.txt").write_text(raw, encoding="utf8")
    checks = {}
    # Numeric checks operate on raw extracted text; no bidi/digit transformations.
    checks["numeric_inventory_matches_source"] = Counter(re.findall(r"[0-9]+", raw)) == expected_numbers and not re.search(r"[٠-٩]", raw)
    checks["15_websites_twice"] = len(re.findall(r"(?<![0-9])15(?![0-9])", raw)) == 2
    if name != "pypdf-layout":
        checks["15_associated_with_websites"] = len(re.findall(r"(?:15\s*موقع|موقع\s*15)(?![0-9])", raw)) == 2
    checks["phone"] = "+966 53 821 8768" in raw
    checks["email"] = "anas.coding404@gmail.com" in raw
    checks["no_reversed_digits"] = not re.search(r"(?<![0-9])(?:51|4202|2202|1202|6202|5202|3202|8678)(?![0-9])", raw)
    if name != "pypdf-layout":
        checks["arabic_name"] = "أنس ناصر" in raw
    positions = []
    for company, start, end in approved:
        interval = f"{start} - {end}"
        hits = list(re.finditer(re.escape(interval), raw))
        checks[f"date:{company}"] = len(hits) == 1
        if hits:
            index = hits[0].start()
            # Correct interval must belong to this employer, not merely exist somewhere.
            checks[f"association:{company}"] = company in raw[max(0, index - 220):index]
            positions.append(index)
    checks["group_reading_order"] = positions == sorted(positions) and len(positions) == 8
    checks["no_invented_blackgem_month"] = "2021-11 - 2022" in raw and not re.search(r"2021-11\s*-\s*2022-\d{2}", raw)
    # Arabic letters vary by extractor (e.g. Persian yeh/heh), never change numbers.
    arabic = unicodedata.normalize("NFKC", raw).translate(str.maketrans({"ی": "ي", "ھ": "ه"}))
    arabic = re.sub(r"[\u064b-\u065f]", "", arabic)
    arabic = re.sub(r"\s+", " ", arabic)
    if name != "pypdf-layout":
        checks["blackgem_completed_before_meem_statement"] = "انتهى هذا الدور قبل التحاقي" in arabic and "شهر المغادرة غير مؤكد" in arabic
    # Layout extraction follows physical glyph positions. Its numeric/date checks
    # are strict too, but reversed Arabic WORDS are documented, not claimed fixed.
    notes = ["Layout mode preserves geometric glyph order: Arabic words may be reversed. Use default extraction for logical Arabic reading."] if name == "pypdf-layout" else []
    results.append({"extractor": name, "checks": checks, "failures": [k for k, ok in checks.items() if not ok], "notes": notes, "date_examples": re.findall(r"\d{4}-\d{2} - \d{4}(?:-\d{2})?", raw), "quantity_examples": [line.strip() for line in raw.splitlines() if "15" in line], "numeric_inventory": dict(Counter(re.findall(r"[0-9]+", raw)))})

assert all(not p.get_images(full=True) for p in document), "Resume must not contain rasterized page images"
assert all(span["type"] != 3 and span.get("opacity", 1) > 0 for p in document for span in p.get_texttrace()), "Hidden text is not allowed"
assert all(p.get_text().strip() for p in document), "Every page needs selectable text"
assert all(p.rect.contains(pymupdf.Rect(span["bbox"])) for p in document for span in p.get_texttrace()), "Text outside page bounds"
selections = []
for needle in ["15", "+966 53 821 8768", "anas.coding404@gmail.com"] + [f"{start} - {end}" for _, start, end in approved]:
    copied = [page.get_textbox(rect).strip() for page in document for rect in page.search_for(needle)]
    expected_count = 2 if needle == "15" else 1
    assert copied == [needle] * expected_count, ("Selection/copy mismatch", needle, copied)
    selections.append({"selected": needle, "copied": copied})
report = {"pdf": str(pdf), "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest(), "pages": 2, "versions": {"pypdf": pypdf.__version__, "PyMuPDF": pymupdf.VersionBind}, "no_rasterized_pages": True, "no_hidden_text": True, "region_copy_checks": selections, "readers": results, "status": "failed" if any(r["failures"] for r in results) else "passed"}
(report_dir / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf8")
print(json.dumps({"pages": 2, "readers": [{"name": r["extractor"], "checks": len(r["checks"]), "failures": r["failures"]} for r in results], "status": report["status"]}, ensure_ascii=True))
raise SystemExit(1 if report["status"] == "failed" else 0)
