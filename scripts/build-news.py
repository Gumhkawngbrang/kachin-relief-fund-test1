"""Collect news posts (content/news/) and campaigns (content/campaigns/) into data/news.json, reports (content/reports/)
into data/reports.json and shop products (content/shop/) into data/shop.json for the website.

Each post is its own file (made by Pages CMS). The website reads data/news.json.
Runs automatically on GitHub (see .github/workflows/update-news.yml).
Don't edit data/news.json or data/reports.json by hand: they are rebuilt every time.
"""
import json
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "content" / "news"
out = root / "data" / "news.json"

posts = []
# News posts keep their own category; everything in content/campaigns/ is a campaign.
sources = [(src, None), (root / "content" / "campaigns", "campaign")]
for folder, forced_category in sources:
    for f in sorted(folder.glob("*.json")):
        try:
            p = json.loads(f.read_text(encoding="utf-8"))
        except Exception as e:  # a broken file shouldn't stop the other posts
            print(f"Skipping {f.name}: {e}", file=sys.stderr)
            continue
        if not isinstance(p, dict) or not str(p.get("title", "")).strip():
            print(f"Skipping {f.name}: no headline", file=sys.stderr)
            continue
        if p.get("draft"):
            continue  # drafts stay in content/ only and are not published
        photos = p.get("photos") or []
        if isinstance(photos, str):
            photos = [photos]
        posts.append({
            "title": str(p.get("title", "")).strip(),
            "date": str(p.get("date") or "")[:10],
            "category": forced_category or p.get("category") or "news",
            "alert": bool(p.get("alert")),
            "draft": bool(p.get("draft")),
            "photos": [str(x) for x in photos if x],
            "text": p.get("text") or "",
            "text_kachin": p.get("text_kachin") or "",
            "source_name": str(p.get("source_name") or "").strip(),
            "source_url": str(p.get("source_url") or "").strip(),
            "file": f"{folder.name}/{f.name}",
        })

# newest first; posts without a date go last
posts.sort(key=lambda p: (p["date"] != "", p["date"]), reverse=True)

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {len(posts)} posts to {out.relative_to(root)}")

# ---------- Reports ----------
rsrc = root / "content" / "reports"
rout = root / "data" / "reports.json"
reports = []
for f in sorted(rsrc.glob("*.json")):
    try:
        r = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        print(f"Skipping {f.name}: {e}", file=sys.stderr)
        continue
    if not isinstance(r, dict) or not str(r.get("title", "")).strip():
        continue
    url = str(r.get("file") or "").strip() or str(r.get("link") or "").strip()
    if not url:
        print(f"Skipping {f.name}: no file or link", file=sys.stderr)
        continue
    reports.append({
        "title": str(r.get("title", "")).strip(),
        "year": str(r.get("year") or "").strip(),
        "type": r.get("type") or "other",
        "description": r.get("description") or "",
        "url": url,
        "file": f.name,
    })
reports.sort(key=lambda r: (r["year"], r["title"]), reverse=True)
rout.write_text(json.dumps(reports, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {len(reports)} reports to {rout.relative_to(root)}")

# ---------- Shop products ----------
ssrc = root / "content" / "shop"
sout = root / "data" / "shop.json"
products = []
for f in sorted(ssrc.glob("*.json")):
    try:
        p = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        print(f"Skipping {f.name}: {e}", file=sys.stderr)
        continue
    if not isinstance(p, dict) or not str(p.get("name", "")).strip() or p.get("hidden"):
        continue
    photos = p.get("photos") or []
    if isinstance(photos, str):
        photos = [photos]
    try:
        order = float(p.get("order") if p.get("order") not in (None, "") else 100)
    except (TypeError, ValueError):
        order = 100
    products.append({
        "name": str(p.get("name", "")).strip(),
        "price": str(p.get("price") or "").strip(),
        "category": p.get("category") or "other",
        "photos": [str(x) for x in photos if x],
        "description": p.get("description") or "",
        "options": str(p.get("options") or "").strip(),
        "square_link": str(p.get("square_link") or "").strip(),
        "sold_out": bool(p.get("sold_out")),
        "sample": bool(p.get("sample")),
        "order": order,
    })
products.sort(key=lambda p: (p["order"], p["name"].lower()))
sout.write_text(json.dumps(products, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {len(products)} products to {sout.relative_to(root)}")
