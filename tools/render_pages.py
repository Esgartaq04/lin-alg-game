"""Render a lecture PDF's pages to PNG for visual reading.
Usage: .venv/Scripts/python tools/render_pages.py <pdf> <out_dir> [height_px=1400]"""
import os, sys
import pymupdf

pdf, out = sys.argv[1], sys.argv[2]
h = int(sys.argv[3]) if len(sys.argv) > 3 else 1400
os.makedirs(out, exist_ok=True)
for i, page in enumerate(pymupdf.open(pdf), 1):
    z = h / page.rect.height
    page.get_pixmap(matrix=pymupdf.Matrix(z, z)).save(os.path.join(out, f"p{i:02d}.png"))
print(f"rendered {i} pages to {out}")
