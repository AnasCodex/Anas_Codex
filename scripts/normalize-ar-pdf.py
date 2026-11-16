"""Normalize Arabic ToUnicode mappings without changing page graphics or layout."""
import re
import sys
import unicodedata
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from pypdf.generic import DecodedStreamObject, NameObject

source, target = map(Path, sys.argv[1:3])
reader = PdfReader(source)
writer = PdfWriter()
writer.clone_document_from_reader(reader)
seen = set()

def normalized(hex_text):
    text = bytes.fromhex(hex_text).decode("utf-16-be")
    return unicodedata.normalize("NFKC", text).encode("utf-16-be").hex().upper()

for page in writer.pages:
    for ref in page["/Resources"]["/Font"].values():
        font = ref.get_object()
        if "/ToUnicode" not in font or id(font) in seen:
            continue
        seen.add(id(font))
        cmap = font["/ToUnicode"].get_object().get_data().decode("ascii")
        def chars(match):
            body = re.sub(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", lambda m: f"<{m[1]}> <{normalized(m[2])}>", match[2])
            return f"{match[1]} beginbfchar{body}endbfchar"
        cmap = re.sub(r"(\d+) beginbfchar(.*?)endbfchar", chars, cmap, flags=re.S)
        def ranges(match):
            entries = []
            for line in match[1].strip().splitlines():
                values = re.findall(r"<([0-9A-Fa-f]+)>", line)
                start, end = (int(v, 16) for v in values[:2])
                for offset, glyph in enumerate(range(start, end + 1)):
                    unicode_hex = values[2 + offset] if "[" in line else f"{int(values[2],16)+offset:0{len(values[2])}X}"
                    entries.append(f"<{glyph:04X}> <{normalized(unicode_hex)}>")
            return f"{len(entries)} beginbfchar\n" + "\n".join(entries) + "\nendbfchar"
        cmap = re.sub(r"\d+ beginbfrange(.*?)endbfrange", ranges, cmap, flags=re.S)
        stream = DecodedStreamObject()
        stream.set_data(cmap.encode("ascii"))
        font[NameObject("/ToUnicode")] = writer._add_object(stream)
writer.write(target)
text = "\n".join(p.extract_text() for p in PdfReader(target).pages)
if "أنس ناصر" not in text or any(0xFB50 <= ord(c) <= 0xFEFF for c in text if c != "\ufeff"):
    raise ValueError("Arabic extraction still contains presentation forms or an unreadable name")
print(f"Normalized Unicode mappings on {len(reader.pages)} pages. Run test:resume-pdf for numeric and date validation.")
