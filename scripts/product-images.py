#!/usr/bin/env python3
"""
Finds sharper copies of the shop's product photos and writes them into the site build.

    python scripts/product-images.py

Why: many photos in the WooCommerce media library were uploaded at 512px or smaller, so they look
soft on the product page (shown about 550px wide, 1100px on high-DPI screens). Photos whose file
name carries an HP image ID (c0xxxxxxx) are available from HP's image server at full size; this
script fetches those and keeps them when they are clearly larger than the store copy.

Writes:
  public/product-images/<id>.webp           sharper copy, at most 1600px on the long side
  src/data/productImageOverrides.json       { "<store image URL>": "/product-images/<id>.webp" }

The app and the pre-render swap a store URL for its override wherever it appears. WordPress is not
touched. Needs Pillow (pip install pillow).
"""

import io
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "product-images"
MANIFEST = ROOT / "src" / "data" / "productImageOverrides.json"
STORE = "https://ccs.al/wp-json/wc/store/v1/products"
HP_IMAGE = "https://ssl-product-images.www8-hp.com/digmedialib/prodimg/lowres/{}.png"
MAX_SIDE = 1600
MIN_GAIN = 1.25  # keep the HP copy only when it is at least this much wider than the store copy
HEADERS = {"User-Agent": "Mozilla/5.0 (product image refresh)"}


def fetch(url):
    for _ in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as response:
                return response.read(), response.headers
        except Exception:  # noqa: BLE001 - retry any network error
            pass
    return None, None


def store_image_urls():
    urls = []
    for page in range(1, 21):
        body, headers = fetch(f"{STORE}?per_page=100&page={page}")
        if body is None:
            sys.exit(f"Store API did not answer (page {page}).")
        items = json.loads(body)
        for item in items:
            urls += [image["src"] for image in item.get("images") or [] if image.get("src")]
        if page >= int(headers.get("x-wp-totalpages") or 1) or not items:
            break
    return list(dict.fromkeys(urls))


def upgrade(url):
    match = re.search(r"(c0\d{7})", url.rsplit("/", 1)[-1], re.I)
    if not match:
        return None
    image_id = match.group(1).lower()
    store_bytes, _ = fetch(url)
    hp_bytes, _ = fetch(HP_IMAGE.format(image_id))
    if not store_bytes or not hp_bytes:
        return None
    try:
        store_width = Image.open(io.BytesIO(store_bytes)).size[0]
        image = Image.open(io.BytesIO(hp_bytes))
        image.load()
    except Exception:  # noqa: BLE001 - not an image
        return None
    if image.size[0] < store_width * MIN_GAIN:
        return None
    image = image.convert("RGBA")
    image.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    target = OUT_DIR / f"{image_id}.webp"
    image.save(target, "WEBP", quality=88, method=6)
    return url, f"/product-images/{target.name}", store_width, image.size[0]


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    urls = store_image_urls()
    print(f"{len(urls)} store images")
    results = [r for r in ThreadPoolExecutor(8).map(upgrade, urls) if r]
    manifest = {url: local for url, local, _, _ in sorted(results)}
    keep = set(manifest.values())
    for stale in OUT_DIR.glob("*.webp"):
        if f"/product-images/{stale.name}" not in keep:
            stale.unlink()
    MANIFEST.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
    for url, _, before, after in sorted(results):
        print(f"  {before:>5}px -> {after:>5}px  {url.rsplit('/', 1)[-1]}")
    print(f"{len(manifest)} images replaced; manifest at {MANIFEST.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
