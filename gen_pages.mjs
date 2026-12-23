// يولّد صفحات الأكلات الثابتة + sitemap.xml + robots.txt من data.js
// يشتغل في بيئة بناء Cloudflare Pages: node gen_pages.mjs
import fs from "node:fs";
import path from "node:path";

const BASE = "https://matbakhy-app.pages.dev";
const here = path.dirname(new URL(import.meta.url).pathname);
process.chdir(here);

const DATA_FILES = ["data.js", "data-extra.js", "data-recipes-2.js", "data-recipes-3.js", "data-recipes-4.js", "data-recipes-5.js", "data-recipes-6.js", "data-recipes-7.js", "data-recipes-8.js", "data-recipes-9.js", "data-recipes-10.js", "data-recipes-11.js", "data-recipes-12.js", "data-methods-2.js", "data-images.js", "safety.js"];
const win = { INGREDIENTS: [], RECIPES: [] };
for (const f of DATA_FILES) {
  if (!fs.existsSync(f)) continue;
  new Function("window", fs.readFileSync(f, "utf8"))(win);
}
const ING = win.INGREDIENTS || [];
const RECIPES = win.RECIPES || [];

// ---- الوصفات الجديدة: فهرس خفيف (data-new-index.js) + تفاصيل على أجزاء (data-new-N.js) ----
const liteWin = { RECIPES_LITE: [], MB_DETAILS: {} };
const liteFiles = ["data-new-index.js"].concat(
  fs.readdirSync(".").filter((f) => /^data-new-\d+\.js$/.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
);
for (const f of liteFiles) {
  if (!fs.existsSync(f)) continue;
  new Function("window", fs.readFileSync(f, "utf8"))(liteWin);
}
const DETAILS = liteWin.MB_DETAILS || {};
const liteCount = (liteWin.RECIPES_LITE || []).length;
for (const r of (liteWin.RECIPES_LITE || [])) {
  const d = DETAILS[r.id] || {};
  RECIPES.push({
    id: r.id, name: r.name, emoji: r.emoji, cats: r.cats || [], cuisine: r.cuisine,
    time: r.time, serves: r.serves, ing: r.ing || [], safety: r.safety,
    desc: d.desc || "", steps: (d.methods && d.methods[0] && d.methods[0].steps) || [],
    methods: d.methods || [],
  });
}
const ing = Object.fromEntries(ING.map((i) => [i.id, i]));

const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function fmtQty(n) {
  const r = Math.round(n * 4) / 4;
  const whole = Math.floor(r + 1e-9);
  const frac = Math.round((r - whole) * 4) / 4;
  const m = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };
  const f = m[frac] != null ? m[frac] : "";
  if (whole === 0 && f) return f;
  if (!f && frac > 0) return String(r);
  return String(whole) + f;
}
const ingName = (it) => (ing[it.id] ? ing[it.id].name : it.id);
const qtyPlain = (it) => (it.t ? it.t : ((fmtQty(it.n) ? fmtQty(it.n) + " " : "") + (it.u || "")));
const qtyHtml = (it) => (it.t ? it.t : ((fmtQty(it.n) ? `<bdi>${fmtQty(it.n)}</bdi> ` : "") + (it.u || "")));

const TODAY = new Date().toISOString().slice(0, 10);

// امسح أي صفحات قديمة أو مكرّرة (زي "koshary (2).html")
for (const f of fs.readdirSync(".")) {
  if (/\(\d+\)\.html$/.test(f)) fs.unlinkSync(f);
}

const TPL = (o) => `<!doctype html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${o.title}</title>
<meta name="description" content="${o.descAttr}">
<link rel="canonical" href="${o.url}">
<meta name="theme-color" content="#123f2c">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="article">
<meta property="og:site_name" content="مطبخي">
<meta property="og:title" content="${o.title}">
<meta property="og:description" content="${o.descAttr}">
<meta property="og:url" content="${o.url}">
<meta property="og:image" content="${BASE}/icon-512.png">
<meta property="og:locale" content="ar_EG">
<link rel="stylesheet" href="/style.css">
<style>
.wrap{max-width:720px;margin:0 auto;padding:0 16px 40px}
.st-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 0;border-bottom:1px solid var(--line);margin-bottom:18px}
.st-head a{color:var(--green);font-weight:800;text-decoration:none;font-size:19px}
.st-cta{display:inline-block;margin-top:14px;background:var(--green);color:#fffdf7;padding:12px 18px;border-radius:14px;text-decoration:none;font-weight:800}
html[data-theme="dark"] .st-cta{color:#0c1813}
.st-rel{display:flex;flex-wrap:wrap;gap:8px}
.st-rel a{font-size:13.5px;color:var(--ink);background:var(--surface);border:1px solid var(--line);padding:7px 12px;border-radius:999px;text-decoration:none}
.st-m{font-size:13px;color:var(--muted);margin:2px 0 0}
.block.safety{border-color:var(--gold);background:var(--gold-soft)}
.block.safety h3{color:var(--gold)}
.credit a{color:var(--green);text-decoration:none;font-weight:700}
.credit a:hover{text-decoration:underline}
</style>
<script type="application/ld+json">${o.ld}</script>
</head>
<body>
<div class="wrap">
  <div class="st-head"><a href="/">مطبخي</a><span class="brand-tag">أكل البيت بمكونات عندك</span></div>
  <div class="rp-hero">
    <div class="rp-emoji">${o.emoji}</div>
    <h1 class="rp-title">${esc(o.name)}</h1>
    <p class="rp-desc">${esc(o.desc)}</p>
    <div class="rp-meta"><span class="meta-pill"><bdi>${o.time}</bdi> دقيقة</span><span class="meta-pill"><bdi>${o.serves}</bdi> أفراد</span>${o.catpills}</div>
    <a class="st-cta" href="/">افتح مطبخي واعرف ناقصك إيه</a>
  </div>
  <div class="block"><h3>المقادير (<bdi>${o.serves}</bdi> أفراد)</h3><div class="ing-list">${o.ings}</div></div>
  ${o.safety}
  ${o.methods}
  <div class="block"><h3>أكلات تانية تعجبك</h3><div class="st-rel">${o.rel}</div></div>
  <p class="credit">مطبخي · إعداد: علي أحمد · <a href="/about">عن مطبخي</a> · <a href="/faq">أسئلة شائعة</a> · <a href="/contact">اتصل بنا</a> · <a href="/privacy">الخصوصية</a></p>
</div>
</body>
</html>
`;

const urls = [BASE + "/"];
for (const r of RECIPES) {
  const methods = r.methods && r.methods.length ? r.methods : [{ name: "الطريقة", time: r.time, serves: r.serves, steps: r.steps || [] }];
  const m0 = methods[0];
  const url = `${BASE}/${r.id}`;
  urls.push(url);
  const desc = `${r.desc || ""} مقادير ${m0.serves || r.serves} أفراد وطريقة التحضير بالعامية المصرية، وقت التحضير ${m0.time} دقيقة.`;
  const ings = r.ing.map((i) => `<div class="ing-row"><span class="n">${ing[i.id] && ing[i.id].emoji ? ing[i.id].emoji + " " : ""}${ingName(i)}</span><span class="q">${qtyHtml(i)}</span></div>`).join("");
  const methodsHtml = methods.map((m) => `<div class="block"><h3>${esc(m.name)}</h3><p class="st-m"><bdi>${m.time}</bdi> دقيقة · <bdi>${m.serves || r.serves}</bdi> أفراد</p><div class="steps">${(m.steps || []).map((s) => `<div class="step"><span>${esc(s)}</span></div>`).join("")}</div></div>`).join("");
  const catpills = r.cats.map((c) => `<span class="meta-pill">${esc(c)}</span>`).join("");
  const rel = RECIPES.filter((x) => x.id !== r.id && x.cats.some((c) => r.cats.includes(c))).slice(0, 6)
    .map((x) => `<a href="/${x.id}">${x.emoji} ${esc(x.name)}</a>`).join("");
  const ld = {
    "@context": "https://schema.org", "@type": "Recipe", name: r.name, description: r.desc, url,
    image: BASE + "/icon-512.png", author: { "@type": "Person", name: "علي أحمد" }, inLanguage: "ar",
    recipeCuisine: r.cuisine || "مصري", recipeCategory: r.cats[0], keywords: (r.cats || []).concat([r.name, "أكل", r.cuisine || "مصري"]).join("، "),
    recipeYield: `${m0.serves || r.serves} أفراد`, totalTime: `PT${m0.time}M`,
    recipeIngredient: r.ing.map((i) => `${ingName(i)}: ${qtyPlain(i)}`),
    recipeInstructions: (m0.steps || []).map((s) => ({ "@type": "HowToStep", text: s })),
  };
  fs.writeFileSync(`${r.id}.html`, TPL({
    title: `${r.name} — مقادير وطريقة العمل بالعامية | مطبخي`, descAttr: esc(desc), url,
    ld: JSON.stringify(ld), emoji: r.emoji, name: r.name, desc: r.desc || "", time: m0.time, serves: m0.serves || r.serves,
    catpills, ings, methods: methodsHtml, rel,
    safety: r.safety ? `<div class="block safety"><h3>سلامة الطعام</h3><p class="res-sum">${esc(r.safety.name)} لازم يوصل <bdi>${r.safety.temp}</bdi>°م من جوه قبل الأكل (ترمومتر مطبخ). الوقت فوق تقديري مش ضمان.</p><p class="res-sum">المرجع: USDA / foodsafety.gov — درجات الاستواء الآمنة.</p></div>` : "",
  }));
}

const STATIC_PAGES = ["about", "faq", "contact", "privacy"];
fs.writeFileSync("sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${u}</loc><lastmod>${TODAY}</lastmod><changefreq>monthly</changefreq><priority>${u === BASE + "/" ? "1.0" : "0.7"}</priority></url>`).join("\n") +
  "\n" +
  STATIC_PAGES.map((p) => `  <url><loc>${BASE}/${p}</loc><lastmod>${TODAY}</lastmod><changefreq>yearly</changefreq><priority>0.5</priority></url>`).join("\n") +
  "\n</urlset>\n");
fs.writeFileSync("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n`);
console.log(`generated ${RECIPES.length} pages (${liteCount} new lite), ${urls.length} sitemap urls`);
