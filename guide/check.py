"""Open the finished guide, verify its printed links and render all pages."""
import json
import sys
from pathlib import Path

import fitz

root = Path(__file__).resolve().parent
document = fitz.open(root / "Meridian-field-guide.pdf")
folder = Path(sys.argv[1] if len(sys.argv) > 1 else "qa/printed-guide")
folder.mkdir(parents=True, exist_ok=True)
assert len(document) == 28
assert "Meridian" in document.metadata["title"]
outline = document.get_toc()
assert [i for depth, label, i in outline if depth == 1] == list(range(1, 29))
proof = []
for i, sheet in enumerate(document):
    bounds = sheet.rect
    assert abs(bounds.width - 582) < .2 and abs(bounds.height - 774) < .2
    text = sheet.get_text()
    assert "\ufffd" not in text and "localhost" not in text and "127.0.0.1" not in text
    assert len(text) > 100
    for w in sheet.get_text("words"):
        assert w[0] > -1 and w[1] > -1 and w[2] < bounds.width + 1 and w[3] < bounds.height + 1, (i,w)
    links = sheet.get_links()
    for link in links:
        assert link['kind'] in [fitz.LINK_GOTO, fitz.LINK_NAMED] and 0 <= link["page"] < 28, link
        assert bounds.contains(link["from"])
        if "nameddest" in link:
            assert link["nameddest"] == "p" + str(1 + link["page"]), link
    if 0 < i < 27:
        assert {3,4,5,24,25}.issubset({1 + link['page'] for link in links}), i
    if i == 2:
        assert {2,4,6,10,12,16,19,20,23,25,26,27}.issubset({1 + link['page'] for link in links})
    if i == 4:
        data = json.loads((root / 'atlas.json').read_bytes())
        for site in data['places']:
            assert site["name"] in text, site
    image = sheet.get_pixmap(matrix=fitz.Matrix(1.28, 1.28), alpha=False)
    image.save(folder / f"p{i+1:02}.jpg", jpg_quality=94)
    proof.append(dict(id=i+1, characters=len(text), links=len(links), images=len(sheet.get_images())))
(folder / 'inspection.json').write_text(json.dumps(proof, indent=2))
print(len(document),"pages,",len(outline),"bookmarks,",sum(p["links"] for p in proof),"internal links.")
