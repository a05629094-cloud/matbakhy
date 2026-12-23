/* مطبخي — خطة الأسبوع + أدوات المطبخ */
(function () {
  "use strict";
  var LS = "matbakhy.plan.v1";
  var DAYS = ["السبت", "الحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة"];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function load() { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} }
  var plan = load();

  function recipeById(id) {
    return (window.RECIPES || []).filter(function (r) { return r.id === id; })[0];
  }

  function build() {
    if ($("#planView")) return;
    var d = document.createElement("div");
    d.id = "planView";
    d.className = "plan-view";
    d.innerHTML =
      '<div class="plan-top"><button id="planClose">✕</button><b>خطة الأسبوع</b>' +
      '<button id="planShare" class="plan-share">شارك</button></div>' +
      '<div class="plan-body" id="planBody"></div>' +
      '<div class="plan-foot"><p class="res-sum" id="planBudget"></p>' +
      '<button class="btn btn-primary" id="planShop">🛒 ضيف مقادير الخطة للمشتريات</button></div>';
    document.body.appendChild(d);
    $("#planClose").onclick = function () { d.classList.remove("on"); };
    $("#planShare").onclick = sharePlan;
    $("#planShop").onclick = addPlanToShop;
    render();
  }

  var TIER = { "رخيصة": 70, "متوسطة": 140, "غالية شوية": 240 };
  function budgetLine() {
    var total = 0, n = 0;
    Object.keys(plan).forEach(function (k) {
      var r = recipeById(plan[k]);
      if (!r) return;
      n++;
      total += tierOf(r);
    });
    var el = $("#planBudget");
    if (!el) return;
    if (!n) { el.textContent = "اختار أكلات الأيام وهحسبلك تكلفة تقديرية."; return; }
    el.innerHTML = num(n) + " وجبة · تكلفة تقديرية " + num(total) + "–" + num(Math.round(total * 1.35)) + " جنيه للعيلة (٤ أفراد).";
  }
  function tierOf(r) {
    var PRICEY = { meat: 1, veal: 1, lamb: 1, minced: 1, pigeon: 1, seabream: 1, mullet: 1, shrimp: 1, basturma: 1, pine_nuts: 1 };
    var p = (r.ing || []).filter(function (i) { return PRICEY[i.id]; }).length;
    if (p >= 1 && (r.ing || []).length > 6) return TIER["غالية شوية"];
    if (p >= 1) return TIER["متوسطة"];
    return TIER["رخيصة"];
  }
  function num(n) { return "<bdi>" + n + "</bdi>"; }

  function render() {
    var body = $("#planBody");
    budgetLine();
    body.innerHTML = DAYS.map(function (day, i) {
      var id = plan[i];
      var r = id ? recipeById(id) : null;
      return '<div class="plan-day">' +
        '<div class="plan-day-h">' + day + "</div>" +
        (r
          ? '<div class="plan-rec"><span>' + (r.emoji || "🍽️") + " " + r.name + "</span>" +
            '<button data-del="' + i + '">✕</button></div>'
          : '<button class="plan-add" data-add="' + i + '">+ اختار أكلة</button>') +
        "</div>";
    }).join("");
    $$("[data-del]", body).forEach(function (b) {
      b.onclick = function () { delete plan[b.dataset.del]; save(plan); render(); };
    });
    $$("[data-add]", body).forEach(function (b) {
      b.onclick = function () { pickRecipe(+b.dataset.add); };
    });
  }

  function pickRecipe(day) {
    var list = (window.RECIPES || []).slice(0, 400);
    var body = $("#planBody");
    body.innerHTML =
      '<div class="plan-pick"><input id="planSearch" type="search" placeholder="دوّر على أكلة…" autocomplete="off">' +
      '<div class="plan-list" id="planList"></div></div>';
    function draw() {
      var q = ($("#planSearch").value || "").trim();
      var items = list.filter(function (r) { return !q || r.name.indexOf(q) >= 0; }).slice(0, 40);
      $("#planList").innerHTML = items.map(function (r) {
        return '<button class="plan-item" data-r="' + r.id + '">' + (r.emoji || "🍽️") + " " + r.name + "</button>";
      }).join("");
      $$("[data-r]", $("#planList")).forEach(function (b) {
        b.onclick = function () { plan[day] = b.dataset.r; save(plan); render(); };
      });
    }
    $("#planSearch").oninput = draw;
    draw();
  }

  function planText() {
    var lines = ["خطة أكل الأسبوع من مطبخي:"];
    DAYS.forEach(function (day, i) {
      var r = plan[i] ? recipeById(plan[i]) : null;
      if (r) lines.push("• " + day + ": " + r.name);
    });
    return lines.join("\n");
  }

  function sharePlan() {
    var txt = planText();
    if (navigator.share) navigator.share({ text: txt }).catch(function () {});
    else window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank");
  }

  function addPlanToShop() {
    var added = 0, seen = {};
    Object.keys(plan).forEach(function (k) {
      var r = recipeById(plan[k]);
      if (!r) return;
      (r.ing || []).forEach(function (it) {
        if (seen[it.id]) return;
        seen[it.id] = 1;
        if (window.MB_addToShop && window.MB_addToShop(it.id)) added++;
      });
    });
    if (window.MB_toast) window.MB_toast(added ? "ضفنا " + added + " حاجة لقائمة المشتريات" : "مفيش حاجات جديدة تتضاف");
  }

  function open() { build(); $("#planView").classList.add("on"); render(); }

  /* زر في تاب أكلاتي */
  function addButton() {
    var head = document.querySelector("#view-mine .section-head");
    if (!head || head.querySelector("#planBtn")) return;
    var b = document.createElement("button");
    b.id = "planBtn";
    b.className = "btn btn-sm";
    b.textContent = "📅 خطة الأسبوع";
    b.onclick = open;
    head.appendChild(b);
  }
  function init() { addButton(); setInterval(addButton, 1200); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
