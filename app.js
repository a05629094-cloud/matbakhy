/* مطبخي — أكل البيت بمكونات عندك */
(function () {
  "use strict";

  var ING = window.INGREDIENTS || [];
  var RECIPES = window.RECIPES || [];
  var STAPLES = { salt: 1, pepper: 1, oil: 1, water: 1 };
  var CATS = ["فطار", "غدا", "عشا", "حلويات"];

  var LS_PICK = "matbakhy.picked.v1";
  var LS_FAV = "matbakhy.favs.v1";
  var LS_THEME = "matbakhy.theme.v1";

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

  var ingById = {};
  ING.forEach(function (i) { ingById[i.id] = i; });
  var recById = {};
  RECIPES.forEach(function (r) { recById[r.id] = r; });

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
  function badgeFor(r) {
    var a = analysis(r);
    if (!pickedIds().length) return { cls: "far", txt: num(r.time) + " دقيقة" };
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
  function renderPicker() {
    var q = norm($("#ingSearch").value);
    var groups = {};
    ING.forEach(function (i) {
      if (STAPLES[i.id]) return;
      if (q && norm(i.name).indexOf(q) < 0) return;
      (groups[i.cat] = groups[i.cat] || []).push(i);
    });
    var order = ["خضار", "بروتين", "نشويات", "ألبان", "توابل", "حلويات", "أساسيات"];
    var cats = order.filter(function (c) { return groups[c]; })
      .concat(Object.keys(groups).filter(function (c) { return order.indexOf(c) < 0; }));
    var html = cats.map(function (cat) {
      return '<div class="group"><p class="group-title">' + cat + '</p><div class="chips">' +
        groups[cat].map(function (i) {
          return '<button class="chip' + (picked[i.id] ? " on" : "") + '" data-ing="' + i.id + '">' +
            '<span class="em">' + (i.emoji || "•") + '</span><span>' + i.name + '</span></button>';
        }).join("") + "</div></div>";
    }).join("");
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
      info.innerHTML = "<b>لسه مختارتش حاجة</b><br>علّم على مكونات البيت";
    } else {
      info.innerHTML = "<b>" + num(ids.length) + " مكوّن مختار</b> · " +
        (ready ? num(ready) + " أكلة جاهزة" : "مفيش أكلة كاملة") +
        (near ? " · " + num(near) + " ناقصها حاجة" : "");
    }
  }

  /* ---------- cards ---------- */
  function cardHTML(r) {
    var b = badgeFor(r);
    var meta = num(r.time) + " دقيقة · " + num(r.serves) + " أفراد";
    return '<button class="rc" data-rec="' + r.id + '">' +
      '<span class="rc-tile">' + r.emoji + "</span>" +
      '<span class="rc-body"><span class="rc-name">' + r.name + "</span>" +
      '<span class="rc-meta">' + meta + "</span></span>" +
      '<span class="badge ' + b.cls + '">' + b.txt + "</span></button>";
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
  function renderResults() {
    var ids = pickedIds();
    if (!ids.length) {
      $("#resCount").textContent = "";
      $("#resSum").textContent = "";
      $("#resList").innerHTML = '<div class="empty"><span class="big">🧺</span>علّم على مكوناتك الأول من تاب «مكوناتي»، وبعدها هنقولك تعمل إيه.</div>';
      return;
    }
    var list = RECIPES.filter(function (r) { return resCat === "الكل" || r.cats.indexOf(resCat) >= 0; });
    list = sortRecipes(list);
    $("#resCount").innerHTML = num(list.length) + " أكلة";
    var readyN = 0, nearN = 0;
    list.forEach(function (r) { var a = analysis(r); if (!a.miss.length) readyN++; else if (a.miss.length === 1) nearN++; });
    $("#resSum").innerHTML = "<b>" + num(readyN) + " أكلة جاهزة</b> دلوقتي" +
      (nearN ? " · " + num(nearN) + " ناقصها حاجة واحدة" : "") +
      " · والباقي مرتب من الأقل نواقص";
    $("#resList").innerHTML = list.length
      ? list.map(cardHTML).join("")
      : '<div class="empty"><span class="big">🍽️</span>مفيش أكلة في التصنيف دا بمكوناتك. جرّب تصنيف تاني.</div>';
  }

  /* ---------- browse ---------- */
  var browseCat = "الكل";
  function renderBrowse() {
    var q = norm($("#recSearch").value);
    var list = RECIPES.filter(function (r) {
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
  function openRecipe(id, push) {
    var r = recById[id];
    if (!r) return;
    var base = r.serves || 4;
    var serv = servState[id] || base;
    var factor = serv / base;
    var a = analysis(r);
    var missNames = a.miss.map(function (i) { return ingById[i] ? ingById[i].name : i; });
    var servOpts = [2, 4, 6, 8];
    if (servOpts.indexOf(base) < 0) servOpts.push(base);
    servOpts.sort(function (x, y) { return x - y; });

    var html = '<div class="rp-hero">' +
      '<div class="rp-emoji">' + r.emoji + "</div>" +
      '<h1 class="rp-title">' + r.name + "</h1>" +
      (r.desc ? '<p class="rp-desc">' + r.desc + "</p>" : "") +
      '<div class="rp-meta"><span class="meta-pill">' + num(r.time) + " دقيقة</span>" +
      '<span class="meta-pill">' + num(serv) + " أفراد</span>" +
      r.cats.map(function (c) { return '<span class="meta-pill">' + c + "</span>"; }).join("") +
      "</div></div>";

    html += '<div class="block ' + (missNames.length ? "missing" : "") + '">' +
      "<h3>" + (missNames.length ? "ناقصك" : "مكوناتك كاملة") + "</h3>" +
      (missNames.length
        ? '<div class="chips">' + missNames.map(function (n) { return '<span class="chip">' + n + "</span>"; }).join("") + "</div>"
        : '<p class="ok-line">كل حاجة عندك ✅ يلا نعملها.</p>') + "</div>";

    html += '<div class="block"><h3>المقادير</h3><div class="serv-row"><span class="lbl">المقاس:</span>' +
      servOpts.map(function (s) { return '<button class="serv' + (s === serv ? " on" : "") + '" data-serv="' + s + '">' + num(s) + "</button>"; }).join("") +
      '<span class="lbl">أفراد</span>' +
      '</div><div class="ing-list" style="margin-top:12px">' +
      r.ing.map(function (it) {
        var nm = ingById[it.id] ? ingById[it.id].name : it.id;
        var have = STAPLES[it.id] || picked[it.id];
        return '<div class="ing-row' + (have ? " have" : "") + '"><span class="n">' +
          (ingById[it.id] && ingById[it.id].emoji ? ingById[it.id].emoji + " " : "") + nm +
          '</span><span class="q">' + qtyHTML(it, factor) + "</span></div>";
      }).join("") + "</div></div>";

    html += '<div class="block"><h3>الخطوات</h3><div class="steps">' +
      r.steps.map(function (s) { return '<div class="step"><span>' + s + "</span></div>"; }).join("") +
      "</div></div>";

    html += '<div class="rp-actions">' +
      '<button class="btn' + (favs[r.id] ? " btn-primary" : "") + '" id="favBtn">' +
      (favs[r.id] ? ICO.heartOn + " في المفضلة" : ICO.heart + " ضيف للمفضلة") + "</button>" +
      '<button class="btn" id="shareBtn">' + ICO.share + ' شارك</button></div>';

    $("#recipeBody").innerHTML = html;
    $("#favBtn").onclick = function () {
      if (favs[r.id]) { delete favs[r.id]; toast("شيلناها من المفضلة"); }
      else { favs[r.id] = 1; toast("ضفناها في المفضلة"); }
      save(LS_FAV, Object.keys(favs).filter(function (k) { return favs[k]; }));
      openRecipe(id, false);
    };
    $("#shareBtn").onclick = function () {
      var text = r.name + " — مطبخي\n" + r.ing.map(function (it) {
        var nm = ingById[it.id] ? ingById[it.id].name : it.id;
        return "• " + nm + ": " + qtyText(it, factor);
      }).join("\n") + "\n\n" + location.origin + "/" + r.id + ".html";
      if (navigator.share) navigator.share({ title: r.name, text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast("اتنسخت الوصفة"); });
    };
    $$("[data-serv]", $("#recipeBody")).forEach(function (b) {
      b.onclick = function () { servState[id] = +b.dataset.serv; openRecipe(id, false); };
    });

    if (push !== false && location.hash !== "#/r/" + id) {
      history.pushState({ r: id }, "", "#/r/" + id);
    }
    show("recipe");
  }

  /* ---------- events ---------- */
  $("#ingSearch").addEventListener("input", renderPicker);

  $("#ingGroups").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ing]");
    if (!b) return;
    var id = b.dataset.ing;
    if (picked[id]) delete picked[id]; else picked[id] = 1;
    b.classList.toggle("on", !!picked[id]);
    save(LS_PICK, pickedIds());
    updatePickBar();
  });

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
      if (v === "fav") renderFav();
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

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
