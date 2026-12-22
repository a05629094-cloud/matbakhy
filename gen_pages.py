# -*- coding: utf-8 -*-
"""يولّد صفحات الأكلات الثابتة (SEO) + sitemap.xml من data.js"""
import json, os, subprocess, html, datetime

BASE = "https://matbakhy.pages.dev"
data = json.loads(subprocess.check_output(
    ["node", "-e", "global.window={};require('./data.js');console.log(JSON.stringify({I:window.INGREDIENTS,R:window.RECIPES}))"],
    cwd=os.path.dirname(os.path.abspath(__file__))))
ING = {i["id"]: i for i in data["I"]}
RECIPES = data["R"]

def fmt_qty(n):
    r = round(n * 4) / 4
    whole = int(r)
    frac = round((r - whole) * 4) / 4
    m = {0.0: "", 0.25: "¼", 0.5: "½", 0.75: "¾"}
    f = m.get(frac, "")
    if whole == 0 and f:
        return f
    if not f and frac > 0:
        return str(r)
    return str(whole) + f

def qty(it):
    if "t" in it:
        return it["t"]
    q = fmt_qty(it["n"])
    return (q + " " if q else "") + it.get("u", "")

def qty_html(it):
    if "t" in it:
        return it["t"]
    q = fmt_qty(it["n"])
    return (f"<bdi>{q}</bdi> " if q else "") + it.get("u", "")

def ing_name(it):
    return ING.get(it["id"], {"name": it["id"]})["name"]

TODAY = datetime.date(2026, 12, 22).isoformat()

TEMPLATE = """<!doctype html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#123f2c">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="مطبخي">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{base}/icon-512.png">
<meta property="og:locale" content="ar_EG">
<link rel="stylesheet" href="/style.css">
<style>
.wrap{{max-width:720px;margin:0 auto;padding:0 16px 40px}}
.st-head{{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 0;border-bottom:1px solid var(--line);margin-bottom:18px}}
.st-head a{{color:var(--green);font-weight:800;text-decoration:none;font-size:19px}}
.st-cta{{display:inline-block;margin-top:14px;background:var(--green);color:#fffdf7;padding:12px 18px;border-radius:14px;text-decoration:none;font-weight:800}}
html[data-theme="dark"] .st-cta{{color:#0c1813}}
.st-rel{{display:flex;flex-wrap:wrap;gap:8px}}
.st-rel a{{font-size:13.5px;color:var(--ink);background:var(--surface);border:1px solid var(--line);padding:7px 12px;border-radius:999px;text-decoration:none}}
</style>
<script type="application/ld+json">{ld}</script>
</head>
<body>
<div class="wrap">
  <div class="st-head"><a href="/">مطبخي</a><span class="brand-tag">أكل البيت بمكونات عندك</span></div>
  <div class="rp-hero">
    <div class="rp-emoji">{emoji}</div>
    <h1 class="rp-title">{name}</h1>
    <p class="rp-desc">{desc_body}</p>
    <div class="rp-meta"><span class="meta-pill"><bdi>{time}</bdi> دقيقة</span><span class="meta-pill"><bdi>{serves}</bdi> أفراد</span>{catpills}</div>
    <a class="st-cta" href="/">افتح مطبخي واعرف ناقصك إيه</a>
  </div>
  <div class="block"><h3>المقادير (<bdi>{serves}</bdi> أفراد)</h3><div class="ing-list">{ings}</div></div>
  <div class="block"><h3>الخطوات</h3><div class="steps">{steps}</div></div>
  <div class="block"><h3>أكلات تانية تعجبك</h3><div class="st-rel">{rel}</div></div>
  <p class="credit">مطبخي · إعداد: علي أحمد</p>
</div>
</body>
</html>
"""

urls = [BASE + "/"]
for r in RECIPES:
    url = f"{BASE}/{r['id']}.html"
    urls.append(url)
    desc = (r["desc"] or "") + f" مقادير {r['serves']} أفراد وطريقة التحضير بالعامية المصرية، وقت التحضير {r['time']} دقيقة."
    ings = "".join(
        f'<div class="ing-row"><span class="n">{ING.get(i["id"],{}).get("emoji","")} {ing_name(i)}</span>'
        f'<span class="q">{qty_html(i)}</span></div>' for i in r["ing"])
    steps = "".join(f'<div class="step"><span>{s}</span></div>' for s in r["steps"])
    catpills = "".join(f'<span class="meta-pill">{c}</span>' for c in r["cats"])
    rel_same = [x for x in RECIPES if x["id"] != r["id"] and set(x["cats"]) & set(r["cats"])][:6]
    rel = "".join(f'<a href="/{x["id"]}.html">{x["emoji"]} {x["name"]}</a>' for x in rel_same)
    ld = {
        "@context": "https://schema.org",
        "@type": "Recipe",
        "name": r["name"],
        "description": r["desc"],
        "url": url,
        "image": BASE + "/icon-512.png",
        "author": {"@type": "Person", "name": "علي أحمد"},
        "inLanguage": "ar",
        "recipeCuisine": "مصري",
        "recipeCategory": r["cats"][0],
        "keywords": "، ".join(r["cats"] + [r["name"], "أكل مصري"]),
        "recipeYield": f"{r['serves']} أفراد",
        "totalTime": f"PT{r['time']}M",
        "recipeIngredient": [f"{ing_name(i)}: {qty(i)}" for i in r["ing"]],
        "recipeInstructions": [{"@type": "HowToStep", "text": s} for s in r["steps"]],
    }
    page = TEMPLATE.format(
        title=f"{r['name']} — مقادير وطريقة العمل بالعامية | مطبخي",
        desc=html.escape(desc, quote=True), url=url, base=BASE, ld=json.dumps(ld, ensure_ascii=False),
        emoji=r["emoji"], name=r["name"], desc_body=html.escape(r["desc"] or ""), time=r["time"], serves=r["serves"],
        catpills=catpills, ings=ings, steps=steps, rel=rel)
    with open(f"{r['id']}.html", "w", encoding="utf-8") as f:
        f.write(page)

with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in urls:
        f.write(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><changefreq>monthly</changefreq>"
                f"<priority>{'1.0' if u.endswith('/') else '0.7'}</priority></url>\n")
    f.write("</urlset>\n")
print("pages:", len(RECIPES), "sitemap urls:", len(urls))
