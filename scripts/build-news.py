"""Collect the news posts in content/news/ into data/news.json for the website.

Each post is its own file (made by Pages CMS). The website reads data/news.json.
Runs automatically on GitHub (see .github/workflows/update-news.yml).
Don't edit data/news.json by hand: it is rebuilt from content/news/ every time.
"""
import json
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent.parent
src = root / "content" / "news"
out = root / "data" / "news.json"

posts = []
for f in sorted(src.glob("*.json")):
    try:
        p = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:  # a broken file shouldn't stop the other posts
        print(f"Skipping {f.name}: {e}", file=sys.stderr)
        continue
    if not isinstance(p, dict) or not str(p.get("title", "")).strip():
        print(f"Skipping {f.name}: no headline", file=sys.stderr)
        continue
    photos = p.get("photos") or []
    if isinstance(photos, str):
        photos = [photos]
    posts.append({
        "title": str(p.get("title", "")).strip(),
        "date": str(p.get("date") or "")[:10],
        "category": p.get("category") or "news",
        "alert": bool(p.get("alert")),
        "draft": bool(p.get("draft")),
        "photos": [str(x) for x in photos if x],
        "text": p.get("text") or "",
        "text_kachin": p.get("text_kachin") or "",
        "file": f.name,
    })

# newest first; posts without a date go last
posts.sort(key=lambda p: (p["date"] != "", p["date"]), reverse=True)

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {len(posts)} posts to {out.relative_to(root)}")
