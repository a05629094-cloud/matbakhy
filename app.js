/* مطبخي — أكل البيت بمكونات عندك */
(function () {
  "use strict";

  var ING = window.INGREDIENTS || [];
  var RECIPES = window.RECIPES || [];
  var STAPLES = { salt: 1, pepper: 1, oil: 1, water: 1 };
  var CATS = ["فطار", "غدا", "عشا", "حلويات", "مشروبات", "سلطات", "مقبلات", "عجين", "عزومة"];

  var LS_PICK = "matbakhy.picked.v1";
  var LS_FAV = "matbakhy.favs.v1";
  var LS_THEME = "matbakhy.theme.v1";
  var LS_SHOP = "matbakhy.shop.v1";
  var LS_COOKED = "matbakhy.cooked.v1";
  var LS_RATING = "matbakhy.rating.v1";
  var LS_BAN = "matbakhy.ban.v1";
  var LS_FILTER = "matbakhy.filter.v1";

  var ICO = {
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.3A8.2 8.2 0 1 1 10.7 3.5a6.7 6.7 0 0 0 9.8 9.8z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M4.6 12H2.4M21.6 12h-2.2M6.8 6.8 5.2 5.2M18.8 18.8l-1.6-1.6M17.2 6.8l1.6-1.6M5.2 18.8l1.6-1.6"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M12 20.2S4.3 15.6 4.3 10.7A4.3 4.3 0 0 1 12 7.9a4.3 4.3 0 0 1 7.7 2.8c0 4.9-7.7 9.5-7.7 9.5z"/></svg>',
    heartOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M12 20.2S4.3 15.6 4.3 10.7A4.3 4.3 0 0 1 12 7.9a4.3 4.3 0 0 1 7.7 2.8c0 4.9-7.7 9.5-7.7 9.5z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M12 3.5v11"/><path d="m7.8 7.7 4.2-4.2 4.2 4.2"/><path d="M5 14v5.2a1.3 1.3 0 0 0 1.3 1.3h11.4a1.3 1.3 0 0 0 1.3-1.3V14"/></svg>'
  };
  function num(n) { return "<bdi>" + n + "</bdi>"; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function load(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  var picked = {};
  (load(LS_PICK, []) || []).forEach(function (id) { picked[id] = 1; });
  var favs = {};
  (load(LS_FAV, []) || []).forEach(function (id) { favs[id] = 1; });
  var shop = load(LS_SHOP, []) || [];          // [{id,name,note}]
  var cooked = load(LS_COOKED, {}) || {};      // {recipeId: {n, last}}
  var ratings = load(LS_RATING, {}) || {};     // {recipeId: stars}
  var banned = load(LS_BAN, []) || [];         // ingredient ids he doesn't want
  var filters = load(LS_FILTER, {}) || { time: "any", effort: "any", light: false, noOven: false };

  var SUBS = window.SUBS || {};
  var ingById = {};
  ING.forEach(function (i) { ingById[i.id] = i; });
  var recById = {};
  (function applyImages() {
    var M = window.IMAGES || {};
    RECIPES.forEach(function (r) { if (M[r.id] && !r.img) r.img = M[r.id]; });
  })();
  window.MB_addRecipe = function (r) { if (!r || !r.id) return; if (!recById[r.id]) RECIPES.push(r); recById[r.id] = r; };
  window.MB_addToShop = function (id) { return addShop(id); };
  window.MB_shopCount = function () { return shop.length; };
  window.MB_refresh = function () { try { renderMine(); renderBrowse(); } catch (e) {} };
  window.MB_toast = function (msg) { try { toast(msg); } catch (e) {} };
  /* وصفات جديدة: فهرس خفيف + تفاصيل بتتحمّل عند الفتح */
  var CHUNK_CACHE = {};
  (function mergeLite() {
    var L = window.RECIPES_LITE || [];
    L.forEach(function (r) {
      if (recById[r.id]) return;
      r.__lite = true;
      RECIPES.push(r);
      recById[r.id] = r;
    });
  })();
  function loadDetails(r) {
    var ch = r.ch || 1;
    if (!CHUNK_CACHE[ch]) {
      CHUNK_CACHE[ch] = new Promise(function (res, rej) {
        var s = document.createElement("script");
        s.src = "data-new-" + ch + ".js";
        s.onload = function () {
          var d = (window.MB_DETAILS || {})[r.id];
          if (d) { r.desc = d.desc || r.desc || ""; r.methods = d.methods; r.steps = d.steps || []; r.desc = d.desc || r.desc; }
          res(true);
        };
        s.onerror = function () { rej(new Error("مش قادر أحمّل تفاصيل الوصفة")); };
        document.head.appendChild(s);
      });
    }
    return CHUNK_CACHE[ch].then(function () {
      var d = (window.MB_DETAILS || {})[r.id];
      if (d) { r.desc = d.desc || r.desc || ""; r.methods = d.methods; r.steps = d.steps || []; }
      return r;
    });
  }

  RECIPES.forEach(function (r) {
    if (r.__lite) return;
    if (!r.methods || !r.methods.length) {
      r.methods = [{ name: "الطريقة الأساسية", time: r.time, serves: r.serves, steps: r.steps || [] }];
    }
    if (!r.time) r.time = r.methods[0].time;
    if (!r.serves) r.serves = r.methods[0].serves || 4;
    recById[r.id] = r;
  });

  /* بدائل المكوّنات: هل ينفع يتشال؟ ويتبدّل بإيه؟ */
  function subFor(id) {
    var s = SUBS[id];
    if (!s) return null;
    return s;
  }
  function missingHint(id) {
    var s = subFor(id);
    if (!s) return "";
    if (s.omit === 2) return "ينفع تشيله";
    if (s.subs && s.subs.length) {
      var names = s.subs.map(function (x) { return ingById[x] ? ingById[x].name : x; }).join(" أو ");
      return (s.omit === 1 ? "ينفع تشيله أو " : "بدّله بـ ") + names;
    }
    if (s.omit === 1) return "ينفع تشيله";
    return "مهم، مش ينفع يتشال";
  }

  /* ---------- helpers ---------- */
  function norm(s) {
    return (s || "").toString()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/[ىي]/g, "ي")
      .replace(/\s+/g, " ").trim().toLowerCase();
  }
  function pickedIds() { return Object.keys(picked).filter(function (k) { return picked[k]; }); }

  function analysis(r) {
    var need = r.ing.filter(function (i) { return !STAPLES[i.id]; });
    var have = [], miss = [];
    need.forEach(function (i) { (picked[i.id] ? have : miss).push(i.id); });
    return { need: need, have: have, miss: miss, total: need.length };
  }
  function missingNames(r) {
    return analysis(r).miss.map(function (id) { return ingById[id] ? ingById[id].name : id; });
  }
  function sortRecipes(list) {
    return list.slice().sort(function (a, b) {
      var A = analysis(a), B = analysis(b);
      if (A.miss.length !== B.miss.length) return A.miss.length - B.miss.length;
      if (B.have.length !== A.have.length) return B.have.length - A.have.length;
      if (A.total !== B.total) return A.total - B.total;
      return a.name.localeCompare(b.name, "ar");
    });
  }
  function fmtQty(n) {
    var r = Math.round(n * 4) / 4;
    var whole = Math.floor(r + 1e-9);
    var frac = Math.round((r - whole) * 4) / 4;
    var map = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };
    var f = map[frac] != null ? map[frac] : "";
    if (whole === 0 && f) return f;
    if (!f && frac > 0) return String(r);
    return String(whole) + f;
  }
  function qtyHTML(it, factor) {
    if (it.t) return it.t;
    var q = fmtQty(it.n * factor);
    return (q ? num(q) + " " : "") + (it.u || "");
  }
  function qtyText(it, factor) {
    if (it.t) return it.t;
    var n = it.n * factor;
    var q = fmtQty(n);
    return (q ? q + " " : "") + (it.u || "");
  }
  var PRICEY = { meat: 1, veal: 1, lamb: 1, minced: 1, pigeon: 1, seabream: 1, mullet: 1, shrimp: 1, basturma: 1, pine_nuts: 1, nuts: 1, parmesan: 1, cream: 1 };
  var CHEAP = { rice: 1, pasta: 1, bread: 1, lentils: 1, beans: 1, chickpeas: 1, potato: 1, onion: 1, tomato: 1, eggs: 1, foul: 1, molokhia: 1, zucchini: 1, cabbage: 1, carrot: 1 };
  function costTier(r) {
    var p = 0, c = 0;
    (r.ing || []).forEach(function (it) {
      if (PRICEY[it.id]) p++;
      if (CHEAP[it.id]) c++;
    });
    if (p >= 1 && (r.ing || []).length > 6) return { label: "غالية شوية", cls: "cost-hi" };
    if (p >= 1) return { label: "متوسطة", cls: "cost-mid" };
    if (c >= 2) return { label: "رخيصة", cls: "cost-low" };
    return { label: "متوسطة", cls: "cost-mid" };
  }
  function isLight(r) { return (r.kcal || kcalEstimate(r)) <= 450; }
  function needsOven(r) {
    if (r.oven !== undefined) return !!r.oven;
    var txt = (r.methods || []).map(function (m) { return (m.steps || []).join(" "); }).join(" ");
    return /فرن|شواية|شوّح|صينية/.test(txt);
  }
  function passFilters(r) {
    var t = (r.methods && r.methods[0] && r.methods[0].time) || r.time || 0;
    if (filters.time === "30" && t > 30) return false;
    if (filters.time === "60" && t > 60) return false;
    if (filters.effort === "easy" && t > 35) return false;
    if (filters.effort === "long" && t < 45) return false;
    if (filters.light && !isLight(r)) return false;
    if (filters.noOven && needsOven(r)) return false;
    if (filters.three && (r.ing || []).filter(function (it) { return !STAPLES[it.id]; }).length > 3) return false;
    if (banned.length && r.ing.some(function (i) { return banned.indexOf(i.id) >= 0; })) return false;
    return true;
  }
  function inShop(id) { return shop.some(function (x) { return x.id === id; }); }
  function addShop(id, note) {
    if (inShop(id)) return false;
    shop.push({ id: id, note: note || "" });
    save(LS_SHOP, shop);
    return true;
  }
  function shopText() {
    var lines = shop.map(function (x) {
      var nm = ingById[x.id] ? ingById[x.id].name : x.id;
      return "• " + nm + (x.note ? " (" + x.note + ")" : "");
    });
    return "قائمة مشترياتي من مطبخي:\n" + lines.join("\n");
  }
  function badgeFor(r) {
    var a = analysis(r);
    if (!pickedIds().length) return null;
    if (a.miss.length === 0) return { cls: "ready", txt: "جاهزة تعملها" };
    if (a.miss.length === 1) return { cls: "near", txt: "ناقصك حاجة" };
    return { cls: "far", txt: "ناقصك " + num(a.miss.length) };
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("on"); }, 1800);
  }

  /* ---------- views ---------- */
  var currentView = "picker";
  var lastList = "picker";

  function show(view, keepNav) {
    $$(".view").forEach(function (v) { v.classList.toggle("on", v.id === "view-" + view); });
    currentView = view;
    if (view !== "recipe") lastList = view;
    var navKey = (view === "results") ? "picker" : view;
    $$(".nav button").forEach(function (b) { b.classList.toggle("on", b.dataset.nav === navKey); });
    var bar = $("#pickBar");
    bar.hidden = !(view === "picker");
    window.scrollTo(0, 0);
  }

  /* ---------- picker ---------- */
  /* مجموعات المكوّنات: زرار واحد لكل مجموعة، بيتفتح ويقفل */
  var PICK_GROUPS = [
    { id: "veg",     name: "خضروات",           emoji: "🥬" },
    { id: "meat",    name: "لحوم",             emoji: "🥩" },
    { id: "chicken", name: "فراخ",             emoji: "🍗" },
    { id: "fish",    name: "سمك وجمبري",       emoji: "🐟" },
    { id: "dairy",   name: "ألبان وأجبان",     emoji: "🧀" },
    { id: "legumes", name: "بقوليات وحبوب",    emoji: "🫘" },
    { id: "spices",  name: "توابل وأعشاب",     emoji: "🌿" },
    { id: "bakery",  name: "عجين ومخبوزات",    emoji: "🫓" },
    { id: "pantry",  name: "علب وتلاجة",       emoji: "🥫" },
    { id: "fruit",   name: "فواكه",            emoji: "🍎" },
    { id: "nuts",    name: "مكسرات",           emoji: "🥜" }
  ];
  var GROUP_OF = {};
  (function () {
    function put(g, ids) { ids.split(" ").forEach(function (i) { GROUP_OF[i] = g; }); }
    put("meat", "meat minced veal lamb liver sausage hotdog basturma mombar_casing");
    put("chicken", "chicken pigeon");
    put("fish", "fish fishfillet seabream mullet sardines shrimp squid tuna herring");
    put("dairy", "milk yogurt cream cheese roumi mozzarella butter ghee cheddar parmesan creamcheese labneh condensed tahini");
    put("legumes", "lentils yellowlentils fava foul beans lubia chickpeas rice pasta lisan vermicelli bulgur couscous noodles fino oats starch");
    put("spices", "cumin drycoriander spices chili cinnamon mint vanilla cardamom bayleaf nutmeg mustard soy paprika turmeric zaatar sumac pomegranate");
    put("bakery", "flour semolina yeast bakingpowder reqaq qatayef kunafa biscuit bread");
    put("pantry", "tomato_paste vinegar stock sugar honey oil olive_oil water salt pepper mayo ketchup chocolate cocoa gelatin foodcolor molokhia_frozen olives");
    put("fruit", "lemon strawberry mango dates raisins coconut tamarind karkade");
    put("nuts", "nuts sesame pine_nuts");
  })();
  function groupOf(i) {
    if (GROUP_OF[i.id]) return GROUP_OF[i.id];
    if (i.cat === "خضار") return "veg";
    if (i.cat === "ألبان") return "dairy";
    if (i.cat === "توابل") return "spices";
    if (i.cat === "حلويات") return "pantry";
    if (i.cat === "نشويات") return "legumes";
    if (i.cat === "بروتين") return "meat";
    return "pantry";
  }
  var openGroups = {};
  function renderPicker() {
    var q = norm($("#ingSearch").value);
    var byGroup = {};
    ING.forEach(function (i) {
      if (STAPLES[i.id]) return;
      if (q && norm(i.name).indexOf(q) < 0) return;
      var g = groupOf(i);
      (byGroup[g] = byGroup[g] || []).push(i);
    });
    var html = "";
    PICK_GROUPS.forEach(function (g) {
      var items = byGroup[g.id];
      if (!items || !items.length) return;
      var sel = items.filter(function (i) { return picked[i.id]; }).length;
      var isOpen = q ? true : !!openGroups[g.id];
      html += '<div class="pgroup' + (isOpen ? " open" : "") + '" data-group="' + g.id + '">' +
        '<button class="pgroup-btn" data-gtoggle="' + g.id + '" aria-expanded="' + (isOpen ? "true" : "false") + '">' +
          '<span class="pg-em">' + g.emoji + "</span>" +
          '<span class="pg-name">' + g.name + "</span>" +
          (sel ? '<span class="pg-count">' + num(sel) + "</span>" : "") +
          '<span class="pg-chev" aria-hidden="true">' + (isOpen ? "−" : "+") + "</span>" +
        "</button>" +
        '<div class="pgroup-body"' + (isOpen ? "" : " hidden") + '><div class="chips">' +
          items.map(function (i) {
            return '<button class="chip' + (picked[i.id] ? " on" : "") + '" data-ing="' + i.id + '">' +
              '<span class="em">' + (i.emoji || "•") + '</span><span>' + i.name + "</span></button>";
          }).join("") +
        "</div></div></div>";
    });
    $("#ingGroups").innerHTML = html || '<div class="empty"><span class="big">🔍</span>مفيش مكوّن بالاسم دا. جرّب كلمة تانية.</div>';
    updatePickBar();
  }

  function updatePickBar() {
    var ids = pickedIds();
    var ready = 0, near = 0;
    RECIPES.forEach(function (r) {
      var a = analysis(r);
      if (a.miss.length === 0) ready++; else if (a.miss.length === 1) near++;
    });
    var info = $("#pickInfo");
    if (!ids.length) {
      info.innerHTML = "<b>لسه مختارتش حاجة</b><span class=\"pick-sub\">علّم على مكونات البيت</span>";
    } else {
      info.innerHTML = "<b>" + num(ids.length) + " مكوّن مختار</b><span class=\"pick-sub\">" +
        (ready ? num(ready) + " أكلة جاهزة" : "مفيش أكلة كاملة") +
        (near ? " · " + num(near) + " ناقصها حاجة" : "") + "</span>";
    }
  }

  /* ---------- cards ---------- */
  function hueOf(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
    return h;
  }
  function thumbHTML(r) {
    return r.img
      ? '<span class="rc-tile has-img"><img class="rc-thumb" src="' + r.img + '" alt="' + r.name + '" loading="lazy" decoding="async"></span>'
      : '<span class="rc-tile cat-tile" style="--h:' + hueOf(r.id) + '"><span class="ct-em">' + r.emoji + "</span></span>";
  }

  function cardHTML(r) {
    var b = badgeFor(r);
    var meta = num(r.time) + " دقيقة · " + num(r.serves) + " أفراد";
    return '<button class="rc" data-rec="' + r.id + '">' +
      thumbHTML(r) +
      '<span class="rc-body"><span class="rc-name">' + r.name + "</span>" +
      '<span class="rc-meta">' + meta + "</span></span>" +
      (b ? '<span class="badge ' + b.cls + '">' + b.txt + "</span>" : "") + "</button>";
  }

  function bindTabs(el, getActive, setActive, onChange) {
    function paint() {
      var active = getActive();
      el.innerHTML = ["الكل"].concat(CATS).map(function (c) {
        return '<button class="tab' + (c === active ? " on" : "") + '" data-cat="' + c + '">' + c + "</button>";
      }).join("");
    }
    el.onclick = function (e) {
      var b = e.target.closest("[data-cat]");
      if (!b) return;
      setActive(b.dataset.cat);
      paint();
      onChange();
    };
    paint();
  }

  /* ---------- results ---------- */
  var resCat = "الكل";
  var composedCache = {};
  function renderResults() {
    var ids = pickedIds();
    if (!ids.length) {
      $("#resCount").textContent = "";
      $("#resSum").textContent = "";
      $("#resList").innerHTML = '<div class="empty"><span class="big">🧺</span>علّم على مكوناتك الأول من تاب «مكوناتي»، وبعدها هنقولك تعمل إيه.</div>';
      return;
    }
    renderFilters($("#resFilters"));
    var all = sortRecipes(RECIPES.filter(function (r) { return passFilters(r) && (resCat === "الكل" || r.cats.indexOf(resCat) >= 0); }));
    var readyN = 0, nearN = 0;
    all.forEach(function (r) { var a = analysis(r); if (!a.miss.length) readyN++; else if (a.miss.length === 1) nearN++; });
    $("#resCount").innerHTML = num(all.length) + " أكلة";
    $("#resSum").innerHTML = "<b>" + num(readyN) + " أكلة جاهزة</b> دلوقتي" +
      (nearN ? " · " + num(nearN) + " ناقصها حاجة واحدة" : "");

    var html = "";
    var sug = composeSuggestions();
    composedCache = {};
    if (sug.length) {
      sug.forEach(function (x) { composedCache[x.id] = x; });
      html += '<p class="section-title">اقتراحات تركيب من اللي عندك</p>' +
        '<p class="res-sum">مش أكلات جاهزة — دي تركيبات بتتعمل بمكوناتك، وكل واحدة بتقولك ناقصك إيه.</p>' +
        sug.slice(0, 4).map(cardHTML).join("");
    }

    var shown = all.filter(function (r) { return analysis(r).miss.length <= 2; });
    if (shown.length < 4) shown = all.filter(function (r) { return analysis(r).miss.length <= 3; });
    var rest = all.filter(function (r) { return shown.indexOf(r) < 0; });
    if (!shown.length) shown = all.slice(0, 6);

    html += '<p class="section-title">أكلات تنفع تعملها</p>';
    html += shown.length ? shown.map(cardHTML).join("")
      : '<div class="empty"><span class="big">🍽️</span>مفيش أكلة قريبة من مكوناتك في التصنيف دا.</div>';
    if (rest.length) {
      html += '<button class="btn btn-ghost" id="moreBtn" style="width:100%;margin-top:10px">وريني باقي الأكلات (' + num(rest.length) + ")</button>" +
        '<div id="moreList" class="list" style="display:none;margin-top:10px">' + rest.map(cardHTML).join("") + "</div>";
    }
    $("#resList").innerHTML = html;
    var mb = $("#moreBtn");
    if (mb) mb.onclick = function () {
      var ml = $("#moreList");
      var open = ml.style.display !== "none";
      ml.style.display = open ? "none" : "grid";
      mb.textContent = open ? "وريني باقي الأكلات (" + rest.length + ")" : "اقفل الباقي";
    };
  }

  /* ---------- browse ---------- */
  var browseCat = "الكل";
  function renderBrowse() {
    renderFilters($("#browseFilters"));
    var q = norm($("#recSearch").value);
    var list = RECIPES.filter(function (r) {
      if (!passFilters(r)) return false;
      if (browseCat !== "الكل" && r.cats.indexOf(browseCat) < 0) return false;
      if (!q) return true;
      if (norm(r.name).indexOf(q) >= 0) return true;
      if (r.ing.some(function (i) { return norm(ingById[i.id] ? ingById[i.id].name : "").indexOf(q) >= 0; })) return true;
      return false;
    });
    list = sortRecipes(list);
    $("#browseList").innerHTML = list.length
      ? list.map(cardHTML).join("")
      : '<div class="empty"><span class="big">🔍</span>مفيش نتيجة. جرّب كلمة تانية.</div>';
  }

  /* ---------- favorites ---------- */
  function renderFav() {
    var list = RECIPES.filter(function (r) { return favs[r.id]; });
    $("#favCount").innerHTML = list.length ? num(list.length) + " أكلة" : "";
    $("#favList").innerHTML = list.length
      ? list.map(cardHTML).join("")
      : '<div class="empty"><span class="big">♥</span>لسه مفيش حاجة في المفضلة. افتح أي أكلة ودوس على القلب.</div>';
  }

  /* ---------- recipe ---------- */
  var servState = {};
  var methodSel = {};
  function showRecipeSkeleton(r) {
    var t = r.emoji || "🍽️";
    $("#recipeBody").innerHTML =
      '<div class="rp-hero">' +
        (r.img ? '<img class="rp-photo" src="' + r.img + '" alt="' + r.name + '">' : '<div class="rp-emoji">' + t + "</div>") +
        '<h1 class="rp-title">' + r.name + "</h1>" +
        '<div class="rp-meta"><span class="meta-pill">' + num(r.time) + ' دقيقة</span><span class="meta-pill">' + num(r.serves) + ' أفراد</span>' +
        (r.cuisine ? '<span class="meta-pill">' + r.cuisine + "</span>" : "") + "</div></div>" +
      '<div class="block"><h3>بنجهّز المقادير…</h3><div class="skel-row"></div><div class="skel-row"></div><div class="skel-row short"></div></div>' +
      '<div class="block"><h3>الخطوات</h3><div class="skel-row"></div><div class="skel-row"></div><div class="skel-row short"></div></div>';
    window.scrollTo(0, 0);
  }

  function openRecipe(id, push) {
    var r = recById[id] || composedCache[id];
    if (!r) return;
    if (r.__lite && (!r.methods || !r.methods[0] || !(r.methods[0].steps || []).length)) {
      showRecipeSkeleton(r);
      show("recipe");
      loadDetails(r).then(function () { openRecipe(id, push); }).catch(function () {
        $("#recipeBody").innerHTML = '<div class="empty"><span class="big">😕</span>مش قادر أحمّل الوصفة دلوقتي. اتأكد إن فيه نت وجرّب تاني.</div>';
      });
      return;
    }
    if (!recById[id]) recById[id] = r;
    var mi = methodSel[id] || 0;
    if (mi >= r.methods.length) mi = 0;
    var m = r.methods[mi];
    var base = m.serves || r.serves || 4;
    var serv = servState[id] || base;
    var factor = serv / base;
    var a = analysis(r);
    var miss = a.miss;

    var html = '<div class="rp-hero">' +
      (r.img ? '<img class="rp-photo" src="' + r.img + '" alt="' + r.name + '">' : '<div class="rp-emoji cat-tile" style="--h:' + hueOf(r.id) + '"><span class="ct-em">' + r.emoji + "</span></div>") +
      '<h1 class="rp-title">' + r.name + "</h1>" +
      (r.desc ? '<p class="rp-desc">' + r.desc + "</p>" : "") +
      '<div class="rp-meta"><span class="meta-pill">' + num(m.time) + " دقيقة</span>" +
      '<span class="meta-pill">' + num(serv) + " أفراد</span>" +
      (r.cuisine ? '<span class="meta-pill">' + r.cuisine + "</span>" : "") +
      '<span class="meta-pill ' + costTier(r).cls + '">تكلفة ' + costTier(r).label + "</span>" +
      r.cats.map(function (c) { return '<span class="meta-pill">' + c + "</span>"; }).join("") +
      "</div></div>";

    if (r.methods.length > 1) {
      html += '<div class="tabs method-tabs">' + r.methods.map(function (mm, i) {
        return '<button class="tab' + (i === mi ? " on" : "") + '" data-method="' + i + '">' + mm.name + "</button>";
      }).join("") + "</div>";
    }

    html += '<div class="block ' + (miss.length ? "missing" : "") + '">' +
      "<h3>" + (miss.length ? "ناقصك " + num(miss.length) : "مكوناتك كاملة") + "</h3>" +
      (miss.length
        ? '<div class="chips">' + miss.map(function (i) {
            var nm = ingById[i] ? ingById[i].name : i;
            var hint = missingHint(i);
            return '<button class="chip miss-chip add-chip" data-addshop="' + i + '"><b>' + nm + "</b>" + (hint ? "<i>" + hint + "</i>" : "") + '<em>+</em></button>';
          }).join("") + "</div>"
        : '<p class="ok-line">كل حاجة عندك ✅ يلا نعملها.</p>') +
      (miss.length ? '<button class="btn btn-ghost" id="addAllShop" style="width:100%;margin-top:10px">🛒 ضيف الناقص كله لقائمة المشتريات</button>' : "") +
      "</div>";

    var ticked = tickState[r.id] || {};
    var tickedN = r.ing.filter(function (it) { return ticked[it.id]; }).length;
    html += '<div class="block"><h3>المقادير</h3>' +
      '<div class="basket-wrap" id="basketWrap" data-t="' + tickedN + '" data-all="' + r.ing.length + '">' +
        '<svg class="basket-svg" viewBox="0 0 96 72" aria-hidden="true">' +
          '<g class="bs-fill">' +
            '<circle class="bf bf1" cx="34" cy="40" r="6"/>' +
            '<circle class="bf bf2" cx="48" cy="36" r="7"/>' +
            '<circle class="bf bf3" cx="62" cy="41" r="5.5"/>' +
            '<circle class="bf bf4" cx="42" cy="30" r="5"/>' +
            '<circle class="bf bf5" cx="56" cy="30" r="5.5"/>' +
          '</g>' +
          '<path class="bs-body" d="M18 32h60l-7 30a8 8 0 0 1-8 6H33a8 8 0 0 1-8-6z"/>' +
          '<path class="bs-rim" d="M14 28h68a4 4 0 0 1 0 8H14a4 4 0 0 1 0-8z"/>' +
          '<path class="bs-handle" d="M48 28c0-9 8-14 16-11" />' +
          '<g class="bs-grid"><path d="M30 40v26M40 40v28M56 40v28M66 40v26M22 50h52M24 58h48"/></g>' +
        '</svg>' +
        '<span class="basket-count" id="basketCount">' + (tickedN ? num(tickedN) + " في السلة" : "السلة فاضية") + '</span>' +
      '</div>' +
      '<div class="serv-row"><span class="lbl">لعدد:</span>' +
      '<button class="serv step-btn" data-servstep="-1">−</button>' +
      '<input class="serv-input" id="servInput" type="number" inputmode="numeric" min="1" max="60" value="' + serv + '">' +
      '<button class="serv step-btn" data-servstep="1">+</button>' +
      '<span class="lbl">أفراد' + (factor > 1.05 ? ' · الوقت ≈ ' + num(scaledTime(m.time, factor)) + ' دقيقة' : "") + '</span></div><div class="ing-list" style="margin-top:12px">' +
      r.ing.map(function (it) {
        var nm = ingById[it.id] ? ingById[it.id].name : it.id;
        var have = STAPLES[it.id] || picked[it.id];
        return '<button type="button" class="ing-row' + (have ? " have" : "") + (ticked[it.id] ? " ticked" : "") +
          '" data-tick="' + it.id + '" aria-pressed="' + (ticked[it.id] ? "true" : "false") + '"><span class="n">' +
          (ingById[it.id] && ingById[it.id].emoji ? ingById[it.id].emoji + " " : "") + nm +
          '</span><span class="q">' + qtyHTML(it, factor) + "</span></button>";
      }).join("") + "</div></div>";

    html += '<div class="block"><h3>' + (r.methods.length > 1 ? m.name : "الخطوات") + "</h3>" +
      '<p class="res-sum">' + num(scaledTime(m.time, factor)) + " دقيقة" + (factor > 1.05 ? " (تقديري للكمية دي)" : "") + " · " + num(serv) + " أفراد</p>" +
      '<div class="steps">' +
      m.steps.map(function (s) { return '<div class="step"><span>' + s + "</span></div>"; }).join("") +
      "</div></div>";

    if (r.safety) {
      html += '<div class="block safety"><h3>سلامة الطعام</h3>' +
        '<p class="res-sum">' + (r.safety.name || "البروتين") + " لازم يوصل " + num(r.safety.temp) + "°م من جوه قبل الأكل (ترمومتر مطبخ). الوقت فوق تقديري مش ضمان." +
        '</p><p class="res-sum">المرجع: USDA / foodsafety.gov — درجات الاستواء الآمنة.</p></div>';
    }

    html += '<div class="rp-actions">' +
      '<button class="btn' + (favs[r.id] ? " btn-primary" : "") + '" id="favBtn">' +
      (favs[r.id] ? ICO.heartOn + ' في المفضلة' : ICO.heart + ' ضيف للمفضلة') + "</button>" +
      '<button class="btn" id="shareBtn">' + ICO.share + ' شارك</button>' +
      '<button class="btn" id="cookedBtn">🍳 ' + (cooked[r.id] ? "طبختها تاني" : "طبختها") + "</button>" +
      '<button class="btn btn-primary" id="cookBtn">▶ ابدأ الطبخ خطوة بخطوة</button>' +
      '<button class="btn" id="cardBtn">📸 كارت الأكلة</button></div>' +
      '<div class="block"><h3>تقييمك</h3><div class="stars-row" id="starRow">' +
      [1,2,3,4,5].map(function (n) { return '<button class="star' + ((ratings[r.id]||0) >= n ? " on" : "") + '" data-star="' + n + '">★</button>'; }).join("") +
      "</div>" + (cooked[r.id] ? '<p class="res-sum">طبختها ' + num(cooked[r.id].n) + " مرة · آخر مرة " + cooked[r.id].last + "</p>" : "") + "</div>";

    $("#recipeBody").innerHTML = html;
    try { wireBasket(r.id); } catch (e) {}
    $("#favBtn").onclick = function () {
      if (favs[r.id]) { delete favs[r.id]; toast("شيلناها من المفضلة"); }
      else { favs[r.id] = 1; toast("ضفناها في المفضلة"); }
      save(LS_FAV, Object.keys(favs).filter(function (k) { return favs[k]; }));
      openRecipe(id, false);
    };
    $("#shareBtn").onclick = function () {
      var text = r.name + (r.methods.length > 1 ? " — " + m.name : "") + " — مطبخي\n" +
        r.ing.map(function (it) {
          var nm = ingById[it.id] ? ingById[it.id].name : it.id;
          return "• " + nm + ": " + qtyText(it, factor);
        }).join("\n") + "\n\n" + (r.__lite ? location.origin + "/#/r/" + r.id : location.origin + "/" + r.id);
      if (navigator.share) navigator.share({ title: r.name, text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("اتنسخت الوصفة"); });
    };
    $$("[data-servstep]", $("#recipeBody")).forEach(function (b) {
      b.onclick = function () {
        var v = (servState[id] || base) + (+b.dataset.servstep);
        servState[id] = Math.max(1, Math.min(60, v));
        openRecipe(id, false);
      };
    });
    var si = $("#servInput");
    if (si) si.onchange = function () {
      var v = parseInt(si.value, 10) || base;
      servState[id] = Math.max(1, Math.min(60, v));
      openRecipe(id, false);
    };
    $$("[data-addshop]").forEach(function (b) {
      b.onclick = function () {
        if (addShop(b.dataset.addshop)) { toast("اتضاف لقائمة المشتريات"); b.classList.add("added"); }
        else toast("موجود في القائمة بالفعل");
      };
    });
    var aas = $("#addAllShop");
    if (aas) aas.onclick = function () {
      var n = 0;
      miss.forEach(function (i) { if (addShop(i)) n++; });
      toast(n ? "ضفنا " + n + " حاجة للقائمة" : "كله موجود في القائمة");
    };
    var cookB = $("#cookBtn");
    if (cookB) cookB.onclick = function () {
      window.dispatchEvent(new CustomEvent("mb-cook", { detail: { id: r.id, name: r.name, steps: m.steps.slice(), serv: serv } }));
    };
    var cardB = $("#cardBtn");
    if (cardB) cardB.onclick = function () { window.dispatchEvent(new CustomEvent("mb-card", { detail: { id: r.id, serv: serv, r: r } })); };
    var cb2 = $("#cookedBtn");
    if (cb2) cb2.onclick = function () {
      var c = cooked[r.id] || { n: 0, last: "" };
      c.n++;
      c.last = new Date().toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
      cooked[r.id] = c;
      save(LS_COOKED, cooked);
      toast("بالهنا والشفا 🍽️");
      openRecipe(id, false);
    };
    $$("[data-star]", $("#recipeBody")).forEach(function (b) {
      b.onclick = function () {
        ratings[r.id] = +b.dataset.star;
        save(LS_RATING, ratings);
        toast("شكرًا على التقييم");
        openRecipe(id, false);
      };
    });
    $$("[data-method]", $("#recipeBody")).forEach(function (b) {
      b.onclick = function () { methodSel[id] = +b.dataset.method; servState[id] = 0; openRecipe(id, false); };
    });

    if (push !== false && location.hash !== "#/r/" + id) {
      history.pushState({ r: id }, "", "#/r/" + id);
    }
    show("recipe");
  }

  function scaledTime(t, factor) {
    if (!t) return t;
    if (factor <= 1.05) return t;
    return Math.round(t * Math.pow(factor, 0.55) / 5) * 5 || t;
  }
  function servOptsFor(base) {
    var opts = [2, 4, 6, 8];
    if (opts.indexOf(base) < 0) opts.push(base);
    return opts.sort(function (x, y) { return x - y; });
  }


  /* ---------- محرّك التركيب: اقتراحات من أي مكونات ---------- */
  var KIND = { protein: {}, sea: {}, veg: {}, starch: {}, dairy: {}, aroma: {}, sweet: {} };
  ING.forEach(function (i) {
    var k = i.kind;
    if (!k) {
      k = i.cat === "خضار" ? "veg" : i.cat === "بروتين" ? "protein" : i.cat === "نشويات" ? "starch"
        : i.cat === "ألبان" ? "dairy" : i.cat === "حلويات" ? "sweet" : "aroma";
    }
    if (KIND[k]) KIND[k][i.id] = 1;
  });

  var RAW_VEG = { tomato: 1, cucumber: 1, onion: 1, pepper: 1, carrot: 1, parsley: 1, coriander: 1, dill: 1, lemon: 1 };
  var STUFF_VEG = { zucchini: 1, eggplant: 1, pepper: 1, cabbage: 1, vineleaves: 1, tomato: 1 };
  var EXTRA = { onion: 1, garlic: 1, tomato: 1, oil: 1, salt: 1, pepper: 1, spices: 1 };

  var SAFETY = window.SAFETY || { raw: {} };
  function mainProtein(list) {
    var safe = list.filter(function (id) { return SAFETY.raw[id] && id !== "eggs"; });
    return safe;
  }
  function donenessStep(ids) {
    var worst = null;
    ids.forEach(function (id) {
      var r = SAFETY.raw[id];
      if (r && (!worst || r.t > worst.t)) worst = { t: r.t, n: r.n };
    });
    if (!worst) return null;
    var SEA = { fish: 1, fishfillet: 1, seabream: 1, mullet: 1, shrimp: 1, squid: 1, sardines: 1 };
    var MEATY = { chicken: 1, pigeon: 1, meat: 1, veal: 1, lamb: 1, minced: 1, liver: 1, sausage: 1, hotdog: 1 };
    var hasMeat = ids.some(function (id) { return MEATY[id]; });
    var hasSea = ids.some(function (id) { return SEA[id]; });
    var txt = "قبل ما تاكل، درجة حرارة " + worst.n + " من جوه لازم توصل " + worst.t + "°م، وده اللي بيتقاس بترمومتر مطبخ. الوقت اللي فوق تقديري مش ضمان.";
    if (hasMeat) txt += " الترمومتر هو الطريقة الوحيدة اللي تضمن الاستواء من جوه، ولو مفيش عندك واحد لازم تجيبه، هو رخيص ومفيش بديل عنه.";
    if (hasSea) txt += " ولو مفيش ترمومتر للسمك: لازم يتفتت بالشوكة ويبقى لونه معتم من جوه.";
    return txt;
  }
  function pickedByKind() {
    var out = { protein: [], sea: [], veg: [], starch: [], dairy: [], aroma: [], sweet: [] };
    pickedIds().forEach(function (id) {
      for (var k in KIND) if (KIND[k][id]) out[k].push(id);
    });
    return out;
  }
  function nm(id) { return ingById[id] ? ingById[id].name : id; }
  function list(ids) { return ids.map(nm).join(" و"); }

  var TEMPLATES = [
    { id: "tagen", needs: ["protein", "veg"], emoji: "🥘", time: 50,
      title: function (p) { return "طاجن " + nm(p.veg[0]) + " بال" + nm(p.protein[0]); },
      steps: function (p) {
        var v = nm(p.veg[0]), pr = nm(p.protein[0]);
        return [
          "قطّع " + pr + " قطع متوسطة، وحمّره في شوية زيت مع بصل وثوم لحد ما لونه يتغير.",
          "ضيف " + v + " مقطّع وصلصة طماطم وبهارات وملح، وقلّب دقيقتين.",
          "اسكب نص كوب مية، وغطّي الطاجن، ودخّله فرن على ٢٠٠ — حوالي ٣٥ دقيقة تقديريًا.",
          "شيل الغطا وسيبه ١٠ دقايق كمان لحد ما الوش يحمّر.",
          "قدّمه سخن مع عيش أو رز."
        ];
      } },
    { id: "yakhni", needs: ["protein", "veg"], emoji: "🍲", time: 55,
      title: function (p) { return "يخني " + nm(p.protein[0]) + " بال" + nm(p.veg[0]); },
      steps: function (p) {
        return [
          "حمّر بصل مفروم في زيت لحد ما يصفّر، ضيف " + nm(p.protein[0]) + " وقلّب.",
          "ضيف " + nm(p.veg[0]) + " وصلصة طماطم وبهارات وملح و٣ كوب مية.",
          "سيبه يغلي على نار هادية ٤٠ دقيقة لحد ما البروتين يستوي.",
          "ذوّق الملح، ولو الصلصة خفيفة سيبها ١٠ دقايق كمان على نار عالية.",
          "قدّمه مع رز أبيض."
        ];
      } },
    { id: "siniya", needs: ["starch", "protein"], emoji: "🍽️", time: 60,
      title: function (p) { return "صينية " + nm(p.starch[0]) + " بال" + nm(p.protein[0]); },
      steps: function (p) {
        return [
          "جهّز " + nm(p.starch[0]) + " (اسلقه أو قطّعه حلقات حسب نوعه).",
          "تبّل " + nm(p.protein[0]) + " بملح وفلفل وبهارات وشوية زيت.",
          "رصّ في صينية: بصل، وبعدها " + nm(p.starch[0]) + "، وبعدها البروتين، وبعدها طماطم.",
          "اخلط صلصة طماطم مع ٢ كوب مية واسكبها في الصينية.",
          "غطّي بفويل ودخّلها فرن ٢٠٠ — حوالي ٤٠ دقيقة تقديريًا — وبعدها شيل الفويل ١٠ دقايق لحد ما تتحمر."
        ];
      } },
    { id: "fry", needs: ["veg"], emoji: "🍳", time: 25,
      title: function (p) { return nm(p.veg[0]) + " محمرة في الطاسة"; },
      steps: function (p) {
        return [
          "قطّع " + nm(p.veg[0]) + " قطع أو شرائح متساوية، ورشّ عليها ملح وسيبها ١٠ دقايق.",
          "جفّفها كويس من المية (دي سر القرمشة).",
          "سخّن زيت على نار متوسطة وحمّرها ٤–٥ دقايق لكل ناحية.",
          "طلّعها على ورق مطبخ، ورشّ ملح وكمون، وقدّمها مع عيش وطحينة."
        ];
      } },
    { id: "salad", needs: ["veg"], emoji: "🥗", time: 10,
      title: function (p) { return "سلطة " + nm(p.veg[0]) + (p.veg[1] ? " و" + nm(p.veg[1]) : ""); },
      steps: function (p) {
        return [
          "قطّع " + list(p.veg.slice(0, 3)) + " مكعبات صغيرة.",
          "ضيف بقدونس أو كزبرة مفرومة لو عندك.",
          "تبّل بعصير ليمون وزيت وملح ورشة كمون، وقلّب.",
          "قدّمها فورًا عشان متسيلش."
        ];
      } },
    { id: "soup", needs: ["veg"], emoji: "🍜", time: 35,
      title: function (p) { return "شوربة " + nm(p.veg[0]); },
      steps: function (p) {
        return [
          "حمّر بصلة مفرومة وثوم في زيت، ضيف " + nm(p.veg[0]) + " المقطّع.",
          "ضيف ٤ كوب مية أو مرقة وملح وكمون، وسيبه يغلي ٢٠–٢٥ دقيقة.",
          "اضربه في الخلاط لو عايزها ناعمة، أو سيبها قطع.",
          "ضيف عصير ليمون، وقدّمها مع عيش محمص."
        ];
      } },
    { id: "eggah", needs: ["veg"], emoji: "🍳", time: 20, needEggs: 1,
      title: function (p) { return "عجة بال" + nm(p.veg[0]); },
      steps: function (p) {
        return [
          "اضرب ٤ بيضات مع ملح وفلفل ورشة بهارات.",
          "ضيف " + list(p.veg.slice(0, 2)) + " مقطّعين صغير وبقدونس.",
          "سخّن زيت في طاسة واسكب الخليط وافرده.",
          "اطبخها على نار هادية ٥ دقايق، اقلبها، وسيبها دقيقتين، وقدّمها مع عيش."
        ];
      } },
    { id: "mahshi", needs: ["veg"], emoji: "🥬", time: 70, needRice: 1,
      title: function (p) { return "محشي " + nm(p.veg[0]); },
      steps: function (p) {
        return [
          "جهّز " + nm(p.veg[0]) + " للحشي (افتحه أو اسلقه لو ورق).",
          "اخلط رز مغسول مع بصل مفروم وصلصة طماطم وبهارات وملح وشوية زيت.",
          "احشي " + nm(p.veg[0]) + " ورصّه في حلة.",
          "اسكب مية وليمون لحد ما يغطيه، وحط طبق فوقه.",
          "اطبخه على نار هادية ٤٠–٤٥ دقيقة، واقلبه في طبق التقديم."
        ];
      } },
    { id: "khalta", needs: ["starch"], emoji: "🍚", time: 45,
      title: function (p) { return nm(p.starch[0]) + " بالخلطة"; },
      steps: function (p) {
        return [
          "حمّر بصلة مفرومة في سمنة أو زيت، وضيف أي بروتين عندك لو موجود.",
          "ضيف " + nm(p.starch[0]) + " وقلّب دقيقتين، وضيف بهارات وملح.",
          "اسكب مية أو مرقة مغلية (ضعف الكمية)، وسيبه على نار هادية ٢٠ دقيقة.",
          "رش مكسرات محمصة على الوش لو عندك، وقدّمه مع سلطة أو زبادي."
        ];
      } },
    { id: "bashamel", needs: ["starch", "dairy"], emoji: "🍝", time: 55,
      title: function (p) { return nm(p.starch[0]) + " بالبشاميل بال" + nm(p.dairy[0]); },
      steps: function (p) {
        return [
          "اسلق " + nm(p.starch[0]) + " في مية وملح، وصفّيه.",
          "اعمل بشاميل: سيح زبدة أو زيت، ضيف دقيق وقلّب، وضيف " + nm(p.dairy[0]) + " بالتدريج لحد ما يغلظ.",
          "اخلط نص البشاميل مع " + nm(p.starch[0]) + "، وحط نصها في صينية.",
          "ضيف أي حشو عندك (لحمة أو خضار متسبّكة)، وبعدها باقي المكرونة والبشاميل.",
          "دخّلها فرن ٢٠٠ لمدة ٢٥ دقيقة، وسيبها ١٠ دقايق قبل التقطيع."
        ];
      } }
  ];

  function composeSuggestions() {
    var p = pickedByKind();
    var has = function (id) { return !!picked[id] || !!STAPLES[id]; };
    var out = [];
    TEMPLATES.forEach(function (t) {
      if (t.id === "tagen" || t.id === "yakhni" || t.id === "siniya") p.protein = mainProtein(p.protein);
      var ok = t.needs.every(function (k) { return p[k] && p[k].length; });
      if (!ok) return;
      if (t.id === "salad" && p.veg.filter(function (v) { return RAW_VEG[v]; }).length < 2) return;
      if (t.id === "mahshi" && !(p.veg.some(function (v) { return STUFF_VEG[v]; }) && has("rice"))) return;
      if (t.id === "eggah" && !has("eggs")) return;
      if (t.id === "soup" && p.veg.length < 1) return;
      var extras = Object.keys(EXTRA).filter(function (id) { return !has(id); });
      var needIng = [];
      if (t.id === "eggah" && !has("eggs")) needIng.push({ id: "eggs", n: 4, u: "حبة" });
      if (t.id === "mahshi" && !has("rice")) needIng.push({ id: "rice", n: 2, u: "كوب" });
      var ingList = [];
      var used = [];
      t.needs.forEach(function (k) {
        var ids = k === "veg" ? p.veg.slice(0, 2) : p[k].slice(0, 1);
        ids.forEach(function (id) {
          if (used.indexOf(id) < 0) { used.push(id); ingList.push({ id: id, n: 1, u: "حسب الرغبة" }); }
        });
      });
      if (t.id === "eggah") ingList.push({ id: "eggs", n: 4, u: "حبة" });
      if (t.id === "mahshi") ingList.push({ id: "rice", n: 2, u: "كوب" });
      extras.forEach(function (id) { ingList.push({ id: id, t: "حسب الذوق" }); });
      var genSteps = t.steps(p).slice();
      if (t.id === "eggah") {
        genSteps.push("تأكد إن البيض استوى كويس: البياض والصفار يتماسكوا (٧١°م لو بتستخدم ترمومتر).");
      } else {
        var dn = donenessStep(used);
        if (dn) genSteps.push(dn);
      }
      var dn2 = t.id === "eggah" ? { t: 71, n: "البيض" } : (donenessStep(used) ? (function () {
        var w = null; used.forEach(function (id) { var rr = SAFETY.raw[id]; if (rr && (!w || rr.t > w.t)) w = rr; }); return w;
      })() : null);
      var recipe = {
        id: "c-" + t.id + "-" + used.join("-"), name: t.title(p), emoji: t.emoji,
        safety: dn2 ? { temp: dn2.t, name: dn2.n } : null,
        cats: [], cuisine: "تركيبة من عندك", desc: "مقترح من مكوناتك: " + list(used),
        ing: ingList, time: t.time, serves: 4,
        methods: [{ name: "طريقة التركيب", time: t.time, serves: 4, steps: genSteps }]
      };
      out.push(recipe);
    });
    return out.slice(0, 6);
  }


  /* ---------- سعرات تقديرية ---------- */
  var KCAL100 = {
    rice: 350, pasta: 350, bread: 260, fino: 270, flour: 360, semolina: 360, bulgur: 340, couscous: 370,
    noodles: 350, lisan: 350, vermicelli: 350, oats: 380, starch: 380, biscuit: 400, reqaq: 300, qatayef: 280, kunafa: 350,
    chicken: 190, meat: 250, veal: 200, lamb: 290, minced: 250, liver: 170, sausage: 300, hotdog: 290,
    pigeon: 220, basturma: 350, fish: 120, fishfillet: 120, seabream: 130, mullet: 140, shrimp: 100, squid: 90,
    sardines: 200, tuna: 190, herring: 210, eggs: 150,
    milk: 60, yogurt: 60, labneh: 130, cream: 300, cheese: 260, roumi: 380, mozzarella: 300, cheddar: 400,
    parmesan: 420, creamcheese: 340, condensed: 320, butter: 720, ghee: 900, oil: 880, olive_oil: 880, tahini: 600,
    potato: 80, sweetpotato: 90, tomato: 20, tomato_paste: 80, onion: 40, garlic: 150, carrot: 40, zucchini: 17,
    eggplant: 25, okra: 33, molokhia: 40, spinach: 23, cabbage: 25, cauliflower: 25, broccoli: 34, greenbeans: 31,
    peas: 80, corn: 90, mushroom: 22, pepper: 30, greenpepper: 40, cucumber: 15, lettuce: 15, arugula: 25,
    radish: 16, turnip: 28, celery: 16, parsley: 36, coriander: 23, dill: 43, scallion: 32, lemon: 29, ginger: 80,
    pumpkin: 26, lentils: 350, yellowlentils: 350, beans: 330, lubia: 330, chickpeas: 360, fava: 340, foul: 110,
    sugar: 400, honey: 300, chocolate: 550, cocoa: 230, coconut: 350, nuts: 600, pine_nuts: 670, sesame: 570,
    raisins: 300, dates: 280, gelatin: 300, yeast: 300, bakingpowder: 100, vanilla: 290,
    cumin: 375, drycoriander: 300, spices: 300, chili: 300, cinnamon: 250, cardamom: 300, bayleaf: 300,
    nutmeg: 500, turmeric: 300, zaatar: 300, sumac: 300, mint: 250, mustard: 60, soy: 60, pomegranate: 300,
    mayo: 700, ketchup: 100, vinegar: 20, stock: 10, salt: 0, pepper: 250, water: 0, foodcolor: 0
  };
  function gramsOf(it) {
    if (it.t) return 30;
    var u = it.u || "", n = it.n || 0;
    if (/جم|جرام/.test(u)) return n;
    if (/كوب/.test(u)) return n * 200;
    if (/لتر/.test(u)) return n * 1000;
    if (/ملعقة كبيرة/.test(u)) return n * 15;
    if (/ملعقة صغيرة/.test(u)) return n * 5;
    if (/فص/.test(u)) return n * 4;
    if (/حزمة/.test(u)) return n * 60;
    if (/رغيف|سمكة|شريحة|حمامة|علبة|رأس|عود/.test(u)) return n * 120;
    return n * 100;
  }
  function kcalEstimate(r) {
    if (r.kcal) return r.kcal;
    var total = 0;
    (r.ing || []).forEach(function (it) {
      var k = KCAL100[it.id];
      if (k == null) return;
      total += (gramsOf(it) * k) / 100;
    });
    var serves = (r.methods && r.methods[0] && r.methods[0].serves) || r.serves || 4;
    return Math.round(total / serves);
  }
  function lightLabel(r) {
    var k = kcalEstimate(r);
    if (k <= 300) return "خفيف جدًا";
    if (k <= 450) return "خفيف";
    if (k <= 650) return "متوسط";
    return "تقيل";
  }

  /* ---------- أكل النهاردة ---------- */
  function dailyPick() {
    var pool = RECIPES.filter(passFilters);
    if (!pool.length) pool = RECIPES;
    var d = new Date();
    var seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    return pool[seed % pool.length];
  }

  /* ---------- المشتريات ---------- */
  function renderShop() {
    var el = $("#shopList");
    if (!el) return;
    if (!shop.length) {
      el.innerHTML = '<div class="empty"><span class="big">🛒</span>قائمة المشتريات فاضية. افتح أي أكلة ودوس على المكوّن الناقص، وهيتضاف هنا.</div>';
    } else {
      el.innerHTML = shop.map(function (x, i) {
        var nm = ingById[x.id] ? ingById[x.id].name : x.id;
        return '<div class="shop-row"><label><input type="checkbox" data-shop="' + i + '"> <span>' + nm + '</span></label>' +
          '<button class="x-btn" data-shopdel="' + i + '">✕</button></div>';
      }).join("");
    }
    var c = $("#shopCount");
    if (c) c.innerHTML = shop.length ? num(shop.length) + " حاجة" : "";
    $$("[data-shopdel]").forEach(function (b) {
      b.onclick = function () { shop.splice(+b.dataset.shopdel, 1); save(LS_SHOP, shop); renderShop(); };
    });
    $$("[data-shop]").forEach(function (cb) {
      cb.onchange = function () { cb.closest(".shop-row").classList.toggle("done", cb.checked); };
    });
  }

  /* ---------- أكلاتي ---------- */
  function renderMine() {
    var el = $("#mineList");
    if (!el) return;
    var ids = Object.keys(ratings).concat(Object.keys(cooked)).filter(function (v, i, a) { return a.indexOf(v) === i; })
      .concat(Object.keys(favs).filter(function (k) { return favs[k]; }))
      .filter(function (v, i, a) { return a.indexOf(v) === i; });
    var list = ids.map(function (id) { return recById[id]; }).filter(Boolean);
    if (!list.length) {
      el.innerHTML = '<div class="empty"><span class="big">⭐</span>لسه مطبختش حاجة. افتح أي أكلة، دوس «طبختها» أو قيّمها بالنجوم، وهتظهر هنا.</div>';
      var c0 = $("#mineCount"); if (c0) c0.textContent = "";
      return;
    }
    var c = $("#mineCount"); if (c) c.innerHTML = num(list.length) + " أكلة";
    el.innerHTML = list.map(function (r) {
      var st = ratings[r.id] || 0;
      var cd = cooked[r.id];
      var stars = "★★★★★".slice(0, st) + "☆☆☆☆☆".slice(0, 5 - st);
      var meta = (cd ? "طبختها " + num(cd.n) + " مرة" + (cd.last ? " · آخر مرة " + cd.last : "") : "") +
        " · " + num(kcalEstimate(r)) + " كالوري تقديري";
      return '<button class="rc" data-rec="' + r.id + '"><span class="rc-tile">' + r.emoji + "</span>" +
        '<span class="rc-body"><span class="rc-name">' + r.name + "</span>" +
        '<span class="rc-meta"><span class="stars">' + stars + "</span> · " + meta + "</span></span></button>";
    }).join("");
  }

  /* ---------- فلاتر ---------- */
  function renderFilters(el) {
    if (!el) return;
    var t = [["any", "أي وقت"], ["30", "نص ساعة"], ["60", "ساعة"], ["easy", ""], ["long", ""]];
    el.innerHTML =
      '<button class="tab' + (filters.time === "any" ? " on" : "") + '" data-f="time:any">أي وقت</button>' +
      '<button class="tab' + (filters.time === "30" ? " on" : "") + '" data-f="time:30">نص ساعة</button>' +
      '<button class="tab' + (filters.time === "60" ? " on" : "") + '" data-f="time:60">ساعة</button>' +
      '<button class="tab' + (filters.effort === "easy" ? " on" : "") + '" data-f="effort:easy">سهل</button>' +
      '<button class="tab' + (filters.effort === "long" ? " on" : "") + '" data-f="effort:long">طويل</button>' +
      '<button class="tab' + (filters.light ? " on" : "") + '" data-f="light">خفيف</button>' +
      '<button class="tab' + (filters.noOven ? " on" : "") + '" data-f="noOven">من غير فرن</button>' +
      '<button class="tab' + (filters.three ? " on" : "") + '" data-f="three">٣ مكونات بس</button>';
    el.onclick = function (e) {
      var b = e.target.closest("[data-f]");
      if (!b) return;
      var f = b.dataset.f;
      if (f === "light") filters.light = !filters.light;
      else if (f === "three") filters.three = !filters.three;
      else if (f === "noOven") filters.noOven = !filters.noOven;
      else {
        var p = f.split(":");
        filters[p[0]] = filters[p[0]] === p[1] ? "any" : p[1];
      }
      save(LS_FILTER, filters);
      renderFilters(el);
      renderResults(); renderBrowse();
    };
  }

  /* ---------- events ---------- */
  $("#ingSearch").addEventListener("input", renderPicker);

  $("#ingGroups").addEventListener("click", function (e) {
    var gb = e.target.closest("[data-gtoggle]");
    if (gb) {
      var gid = gb.dataset.gtoggle;
      openGroups[gid] = !openGroups[gid];
      var box = gb.parentNode;
      var body = box.querySelector(".pgroup-body");
      box.classList.toggle("open", !!openGroups[gid]);
      gb.setAttribute("aria-expanded", openGroups[gid] ? "true" : "false");
      if (body) body.hidden = !openGroups[gid];
      gb.querySelector(".pg-chev").textContent = openGroups[gid] ? "−" : "+";
      return;
    }
    var b = e.target.closest("[data-ing]");
    if (!b) return;
    var id = b.dataset.ing;
    if (picked[id]) delete picked[id]; else picked[id] = 1;
    b.classList.toggle("on", !!picked[id]);
    save(LS_PICK, pickedIds());
    updatePickBar();
    refreshGroupCounts();
  });
  function refreshGroupCounts() {
    $$("#ingGroups .pgroup").forEach(function (box) {
      var gid = box.dataset.group;
      var sel = 0;
      box.querySelectorAll("[data-ing]").forEach(function (c) { if (picked[c.dataset.ing]) sel++; });
      var btn = box.querySelector(".pgroup-btn");
      var cnt = btn.querySelector(".pg-count");
      if (sel && !cnt) {
        cnt = document.createElement("span");
        cnt.className = "pg-count";
        btn.insertBefore(cnt, btn.querySelector(".pg-chev"));
      }
      if (cnt) { if (sel) cnt.textContent = sel; else cnt.remove(); }
    });
  }

  $("#showResultsBtn").onclick = function () {
    if (!pickedIds().length) { toast("علّم على مكوّن واحد على الأقل"); return; }
    renderResults();
    show("results");
  };

  bindTabs($("#resTabs"), function () { return resCat; }, function (v) { resCat = v; }, renderResults);
  bindTabs($("#browseTabs"), function () { return browseCat; }, function (v) { browseCat = v; }, renderBrowse);

  document.addEventListener("click", function (e) {
    var rc = e.target.closest("[data-rec]");
    if (rc) openRecipe(rc.dataset.rec, true);
  });

  $("#recSearch").addEventListener("input", renderBrowse);

  $("#backBtn").onclick = function () {
    if (history.length > 1 && location.hash) history.back();
    else { show(lastList === "recipe" ? "picker" : lastList); }
  };

  $$(".nav button").forEach(function (b) {
    b.onclick = function () {
      var v = b.dataset.nav;
      if (v === "picker") renderPicker();
      if (v === "browse") renderBrowse();
      if (v === "mine") { renderMine(); }
      if (v === "shop") renderShop();
      if (location.hash) history.pushState({}, "", location.pathname);
      show(v);
    };
  });

  window.addEventListener("popstate", function () {
    var m = (location.hash || "").match(/^#\/r\/(.+)$/);
    if (m && recById[m[1]]) openRecipe(m[1], false);
    else show(lastList === "recipe" ? "picker" : lastList);
  });

  /* theme */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    $("#themeBtn").innerHTML = t === "dark" ? ICO.sun : ICO.moon;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#0c1813" : "#123f2c");
  }
  applyTheme(load(LS_THEME, "light") || "light");
  $("#themeBtn").onclick = function () {
    var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    save(LS_THEME, t);
    applyTheme(t);
  };

  /* favourites */
  var favHead = $("#favBtnHead");
  if (favHead) favHead.onclick = function () { renderFav(); show("fav"); };

  /* random */
  var head = $("#view-results .section-head");
  if (head) {
    var rb = document.createElement("button");
    rb.className = "btn btn-sm";
    rb.textContent = "فاجئني";
    rb.onclick = function () {
      var ids = pickedIds();
      var pool = ids.length ? sortRecipes(RECIPES).filter(function (r) { return analysis(r).miss.length === 0; }) : RECIPES;
      if (!pool.length) { toast("مفيش أكلة كاملة بمكوناتك — شوف «ناقصك حاجة»"); return; }
      openRecipe(pool[Math.floor(Math.random() * pool.length)].id, true);
    };
    head.appendChild(rb);
  }

  /* boot */
  show("picker");
  renderPicker();
  renderBrowse();
  renderFav();
  var m = (location.hash || "").match(/^#\/r\/(.+)$/);
  if (m && recById[m[1]]) openRecipe(m[1], false);

  /* daily card */
  (function () {
    var d = dailyPick();
    var el = $("#dailyCard");
    if (el && d) {
      el.innerHTML = '<div class="daily" id="dailyBtn"><span class="rc-tile">' + d.emoji + "</span>" +
        '<span><span class="t">أكل النهاردة</span><br><span class="n">' + d.name + "</span></span></div>";
      $("#dailyBtn").onclick = function () { openRecipe(d.id); };
    }
  })();

  /* shop buttons */
  var ss = $("#shopShare");
  if (ss) ss.onclick = function () {
    if (!shop.length) { toast("القائمة فاضية"); return; }
    var txt = shopText();
    if (navigator.share) navigator.share({ text: txt }).catch(function () {});
    else window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank");
  };
  var sc = $("#shopClear");
  var scArmed = false;
  if (sc) sc.onclick = function () {
    if (!shop.length) return;
    if (!scArmed) {
      scArmed = true;
      sc.textContent = "متأكد؟ دوس تاني";
      toast("دوس تاني عشان تفضّي القائمة");
      setTimeout(function () { scArmed = false; sc.textContent = "فضّي القائمة"; }, 4000);
      return;
    }
    scArmed = false;
    sc.textContent = "فضّي القائمة";
    shop = [];
    save(LS_SHOP, shop);
    renderShop();
    toast("فضّينا قائمة المشتريات");
  };

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
  /* ================= سلة المقادير ================= */
  var tickState = {};
  function wireBasket(rid) {
    var wrap = document.getElementById("basketWrap");
    if (!wrap) return;
    var rows = document.querySelectorAll("#recipeBody .ing-row[data-tick]");
    function paint() {
      var t = tickState[rid] || {};
      var n = 0, total = 0;
      Array.prototype.forEach.call(rows, function (row) {
        total++;
        var on = !!t[row.dataset.tick];
        if (on) n++;
        row.classList.toggle("ticked", on);
        row.setAttribute("aria-pressed", on ? "true" : "false");
      });
      wrap.dataset.t = n;
      wrap.dataset.all = total;
      wrap.classList.toggle("empty", n === 0);
      wrap.classList.toggle("full", total > 0 && n === total);
      var c = document.getElementById("basketCount");
      if (c) c.textContent = n === 0 ? "السلة فاضية" : (n === total ? "كل المقادير في السلة ✅" : num(n) + " في السلة · فاضل " + num(total - n));
    }
    Array.prototype.forEach.call(rows, function (row) {
      row.addEventListener("click", function () {
        var id = row.dataset.tick;
        if (!tickState[rid]) tickState[rid] = {};
        if (tickState[rid][id]) delete tickState[rid][id]; else tickState[rid][id] = 1;
        paint();
      });
    });
    paint();
  }

  /* ================= «اعمللي أكل النهاردة» — اقتراح واحد بضغطة ================= */
  (function wireToday() {
    var btn = document.getElementById("todayBtn");
    var hint = document.getElementById("todayHint");
    if (!btn) return;
    var LS_HIST = "matbakhy.today.v1";
    function hist() { try { return JSON.parse(localStorage.getItem(LS_HIST) || "[]"); } catch (e) { return []; } }
    function remember(id) {
      var h = hist().filter(function (x) { return x !== id; });
      h.unshift(id);
      try { localStorage.setItem(LS_HIST, JSON.stringify(h.slice(0, 15))); } catch (e) {}
    }
    function say(html) { if (hint) hint.innerHTML = html; }

    btn.addEventListener("click", function () {
      var ids = pickedIds();
      if (!ids.length) {
        say("علّم على مكوّن واحد على الأقل الأول، وبعدها اضغط تاني 👇");
        var first = document.querySelector("#ingGroups .pgroup-btn");
        if (first) first.focus({ preventScroll: false });
        return;
      }
      var scored = RECIPES.map(function (r) { return { r: r, a: analysis(r) }; })
        .filter(function (x) { return x.a.have.length > 0 && x.a.total >= 3; });
      if (!scored.length) { say("مفيش وصفة فيها المكونات دي. جرّب تضيف مكوّن أساسي زي فراخ أو رز."); return; }

      // أقل نواقص، وبعدها أكتر حاجة بيستخدم من اللي عندك
      var best = Math.min.apply(null, scored.map(function (x) { return x.a.miss.length; }));
      var tier = scored.filter(function (x) { return x.a.miss.length === best; });
      var mostHave = Math.max.apply(null, tier.map(function (x) { return x.a.have.length; }));
      tier = tier.filter(function (x) { return x.a.have.length === mostHave; });
      var seen = hist();
      var fresh = tier.filter(function (x) { return seen.indexOf(x.r.id) < 0; });
      if (fresh.length) tier = fresh;
      var pick = tier[Math.floor(Math.random() * tier.length)];
      remember(pick.r.id);

      var missNames = pick.a.miss.map(function (id) { return ingById[id] ? ingById[id].name : id; });
      say(pick.a.miss.length
        ? "اخترتلك <b>" + pick.r.name + "</b> — ناقصك " + num(pick.a.miss.length) + ": " + missNames.join("، ")
        : "اخترتلك <b>" + pick.r.name + "</b> — كل حاجة عندك، يلا بينا ✅");
      openRecipe(pick.r.id, true);
    });
  })();

})();

/* ===== تنقل بالأسهم (ريموت التلفزيون / كيبورد) ===== */
(function(){
  if (window.__spatialNav) return; window.__spatialNav = true;
  var SEL = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"]),input:not([disabled]),select,textarea,.rc[tabindex],.chip,.pgroup-btn,.card[tabindex]';
  function visible(el){
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    var st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || st.opacity === '0') return false;
    return true;
  }
  function nodes(){
    var all = Array.prototype.slice.call(document.querySelectorAll(SEL));
    return all.filter(function(el){
      if (!visible(el)) return false;
      var p = el.closest('[hidden]'); if (p) return false;
      return true;
    });
  }
  function center(el){ var r = el.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, r:r}; }
  function go(dir){
    var cur = document.activeElement;
    var list = nodes(); if (!list.length) return false;
    if (!cur || cur === document.body || list.indexOf(cur) === -1){
      list[0].focus(); list[0].scrollIntoView({block:'center'}); return true;
    }
    var c = center(cur), best = null, bestScore = Infinity;
    for (var i=0;i<list.length;i++){
      var el = list[i]; if (el === cur) continue;
      var e = center(el), dx = e.x - c.x, dy = e.y - c.y;
      var primary, secondary;
      if (dir === 'left'){ if (dx > -6) continue; primary = -dx; secondary = Math.abs(dy); }
      else if (dir === 'right'){ if (dx < 6) continue; primary = dx; secondary = Math.abs(dy); }
      else if (dir === 'up'){ if (dy > -6) continue; primary = -dy; secondary = Math.abs(dx); }
      else { if (dy < 6) continue; primary = dy; secondary = Math.abs(dx); }
      var score = primary + secondary * 2.2;
      if (score < bestScore){ bestScore = score; best = el; }
    }
    if (!best) return false;
    best.focus({preventScroll:true});
    best.scrollIntoView({block:'nearest', inline:'nearest'});
    return true;
  }
  var lastMouse = 0;
  ['mousemove','mousedown','touchstart','wheel'].forEach(function(ev){
    window.addEventListener(ev, function(){ lastMouse = Date.now(); }, {passive:true, capture:true});
  });
  document.addEventListener('keydown', function(e){
    if (Date.now() - lastMouse < 2500) return;   // مستخدم بماوس/لمس: الأسهم تفضل سكرول عادي
    var onBody = !document.activeElement || document.activeElement === document.body;
    if (onBody && window.innerWidth < 1600) return;  // على الموبايل/الديسكتوب: سكرول عادي
    var k = e.key;
    if (k === 'ArrowLeft') var d='left'; else if (k === 'ArrowRight') d='right';
    else if (k === 'ArrowUp') d='up'; else if (k === 'ArrowDown') d='down'; else return;
    var a = document.activeElement;
    var tag = a && a.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'){
      if ((a.type === 'text' || a.type === 'number' || a.type === 'search' || tag === 'TEXTAREA') &&
          ((d==='left'||d==='right') && (a.selectionStart !== a.selectionEnd || (d==='left'?a.selectionStart>0:a.selectionStart<a.value.length)))) return;
    }
    if (go(d)) { e.preventDefault(); }
  }, true);
})();

/* ===== رجّع الفوكس لأول عنصر في الشاشة الجديدة (ريموت/كيبورد) ===== */
(function(){
  function activeView(){
    return document.querySelector('.view.on') || document.querySelector('.panel:not([hidden])') || document.querySelector('main');
  }
  function firstFocusable(root){
    return root.querySelector('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"]),input:not([disabled]),select,textarea,.rc,.chip');
  }
  function restore(){
    var v = activeView(); if (!v) return;
    var a = document.activeElement;
    var inside = a && a !== document.body && v.contains(a) && a.offsetParent !== null;
    if (inside) return;
    var el = firstFocusable(v);
    if (el) el.focus({preventScroll:true});
  }
  document.addEventListener('focusout', function(){
    setTimeout(function(){
      var v = activeView(); if (!v) return;
      var a = document.activeElement;
      if (a && a !== document.body && v.contains(a) && a.offsetParent !== null) return;
      var el = firstFocusable(v);
      if (el) el.focus({preventScroll:true});
    }, 80);
  }, true);
  var targets = document.querySelectorAll('.view, .panel');
  if (!targets.length) return;
  var mo = new MutationObserver(function(){ setTimeout(restore, 70); });
  targets.forEach(function(t){ mo.observe(t, {attributes:true, attributeFilter:['class','hidden']}); });
})();
