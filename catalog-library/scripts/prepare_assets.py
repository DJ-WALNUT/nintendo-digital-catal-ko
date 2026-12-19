"""Copy PDFs from the parent folder into public/pdfs and generate cover images.

Usage (from catalog-library/):  python scripts/prepare_assets.py
Requires: PyMuPDF (pip install pymupdf)
Writes:   public/pdfs/<slug>.pdf, public/covers/<slug>.jpg, src/generated/pages.json
"""
import json
import shutil
import sys
from pathlib import Path

import fitz  # PyMuPDF

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT.parent  # folder that holds 01_...pdf ~ 15_...pdf

# file-number prefix -> slug (must match src/catalogs.js)
SLUGS = {
    "01": "first-meet-switch",
    "02": "animal-crossing-starter",
    "03": "lineup-2022-summer",
    "04": "lineup-2022-fall",
    "05": "lineup-2022-winter",
    "06": "lineup-2023-spring",
    "07": "lineup-2023-summer",
    "08": "lineup-2023-autumn",
    "09": "magazine-2023-winter",
    "10": "magazine-2024-summer",
    "11": "magazine-2024-winter",
    "12": "switch2-catalog",
    "13": "magazine-2025-special",
    "14": "lineup-2026-summer",
    "15": "lineup-2026-winter",
}
COVER_HEIGHT = 520  # px, about 2x the on-screen shelf height


def main():
    pdf_out = ROOT / "public" / "pdfs"
    cover_out = ROOT / "public" / "covers"
    gen_out = ROOT / "src" / "generated"
    for d in (pdf_out, cover_out, gen_out):
        d.mkdir(parents=True, exist_ok=True)

    info = {}
    for prefix, slug in SLUGS.items():
        matches = sorted(SRC_DIR.glob(f"{prefix}_*.pdf"))
        dst = pdf_out / f"{slug}.pdf"
        if matches:
            src = matches[0]
            if not dst.exists() or dst.stat().st_size != src.stat().st_size:
                shutil.copyfile(src, dst)
        elif not dst.exists():
            # 원본 PDF는 git에서 제외되므로, 없으면 public/pdfs 에 있는 것을 그대로 사용
            sys.exit(f"missing PDF for {prefix}: put it in {SRC_DIR} or {dst}")

        doc = fitz.open(dst)
        page = doc[0]
        zoom = COVER_HEIGHT / page.rect.height
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom))
        pix.save(cover_out / f"{slug}.jpg", jpg_quality=82)
        info[slug] = {
            "pages": doc.page_count,
            "width": round(page.rect.width),
            "height": round(page.rect.height),
            "sizeMB": round(dst.stat().st_size / 1024 / 1024, 1),
            # 쪽마다 [너비, 높이] (pt) — 표지만 세로이고 안쪽은 펼침면인 책자가 있어 쪽별로 기록
            "sizes": [[round(pg.rect.width), round(pg.rect.height)] for pg in doc],
        }
        print(f"{slug}: {doc.page_count}p, {info[slug]['sizeMB']}MB")

    (gen_out / "pages.json").write_text(json.dumps(info, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
