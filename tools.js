/* مطبخي — إيه رخيص دلوقتي، إصلاح الأكل، تقنيات المطبخ، البواقي */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- موسمي: أرخص حاجة في الشهر ---- */
  var SEASON = {
    0: ["كرنب", "قرنبيط", "بروكلي", "جزر", "سبانخ", "برتقال", "ليمون"],
    1: ["كرنب", "قرنبيط", "جزر", "سبانخ", "بصل أخضر", "فراولة"],
    2: ["بسلة", "فول أخضر", "جزر", "خس", "فراولة", "بصل أخضر"],
    3: ["بسلة", "فول أخضر", "خيار", "طماطم", "خس", "جرجير"],
    4: ["طماطم", "خيار", "كوسة", "بامية", "فلفل", "بطيخ"],
    5: ["طماطم", "كوسة", "بامية", "باذنجان", "ملوخية", "بطيخ", "عنب"],
    6: ["طماطم", "بامية", "ملوخية", "باذنجان", "تين", "عنب"],
    7: ["طماطم", "بامية", "باذنجان", "فلفل", "تين", "بلح"],
    8: ["طماطم", "باذنجان", "فلفل", "عنب", "بلح", "رمان"],
    9: ["طماطم", "باذنجان", "رمان", "برتقال", "يوسفي", "بطاطا"],
    10: ["برتقال", "يوسفي", "جزر", "كرنب", "قرنبيط", "بطاطا"],
    11: ["برتقال", "كرنب", "قرنبيط", "جزر", "سبانخ", "بطاطا"]
  };

  /* ---- إصلاح الأكل ---- */
  var FIX = [
    ["الأكل مالح زيادة", "ضيف شوية سكر أو عصير ليمون، وزوّد الكمية بمكون محايد (رز/مكرونة/بطاطس مسلوقة) لو لسه مالح."],
    ["الأكل حرّق من تحت", "انقله على حلة تانية من غير ما تكشط القاع المحروق، ولو طعم الحراق ظاهر ضيف شوية لبن أو كريمة أو طماطم."],
    ["الفراخ لسه حمرا من جوه", "رجّعها على النار أو الفرن لحد ما الترمومتر يوصل ٧٤°م في أتخن جزء. متاكلش فراخ ناقصة استواء."],
    ["الصلصة بقت سائلة", "سيبها على نار هادية من غير غطا، أو رشّ شوية دقيق محمّر أو نشا مذاب في مية باردة."],
    ["العجين مش بيمط", "سيبها ترتاح ١٥ دقيقة تحت فوطة، ولو لسه ناشفة ضيف مية ملعقة صغيرة كل مرة."],
    ["الأكل طعمه فاتح", "ضيف ملح على مراحل + شوية كمون أو بهارات + قطعة زبدة أو شوية سمن في الآخر."],
    ["الرز بقى لازق", "افرده في صينية واسعة وغطيه ورق زبدة ٥ دقايق على نار واطية، أو ضيف شوية زيت وقلّبه بشوكة."]
  ];

  /* ---- تقنيات ---- */
  var TECH = [
    ["التسبيك", "حمّر البصل في زيت على نار متوسطة لحد ما يبقى ذهبي — ده أساس طعم أغلب الأكل المصري."],
    ["تحمير الأرز بالمكرونة", "حمّر الشعيرية في شوية زيت قبل ما تضيف المية — بتدي طعم وريحة مختلفة."],
    ["سلق الفراخ", "ضيف ورق لاورا وحبهان وبصل صحيح في مية السلق، وسيبها على نار هادية عشان تفضل طريّة."],
    ["تقطيع البصل من غير دموع", "حطّه في التلاجة ١٠ دقايق قبل التقطيع، وقطّعه بسكينة حامية."],
    ["خضار مقرمشة", "اسلق الخضار في مية مغلية بملح وشوية زيت، وصفّيها على طول في مية باردة عشان تحافظ على لونها."],
    ["تتبيلة الفراخ", "زبادي + ليمون + بهارات، وسيبها ٣٠ دقيقة على الأقل (أو من بالليل) في التلاجة."],
    ["الملوخية", "متسيبش الملوخية تغلي بعد ما تحطها — حرّك على طول عشان ما تبقاش غليظة وريحتها تفضل حلوة."]
  ];

  function overlay(title, rows) {
    var d = $("#mbSheet");
    if (!d) {
      d = document.createElement("div");
      d.id = "mbSheet";
      d.className = "sheet";
      document.body.appendChild(d);
    }
    d.innerHTML = '<div class="sheet-top"><button id="sheetX">✕</button><b>' + title + "</b><span></span></div>" +
      '<div class="sheet-body">' + rows.map(function (r) {
        return '<div class="sheet-row"><b>' + r[0] + "</b><p>" + r[1] + "</p></div>";
      }).join("") + "</div>";
    d.classList.add("on");
    $("#sheetX").onclick = function () { d.classList.remove("on"); };
  }

  function seasonal() {
    var m = new Date().getMonth();
    var list = SEASON[m] || [];
    var d = $("#mbSheet");
    if (!d) {
      d = document.createElement("div");
      d.id = "mbSheet";
      d.className = "sheet";
      document.body.appendChild(d);
    }
    d.innerHTML = '<div class="sheet-top"><button id="sheetX">✕</button><b>إيه رخيص دلوقتي</b><span></span></div>' +
      '<div class="sheet-body"><p class="res-sum">الحاجات دي في موسمها الشهر ده، يعني غالبًا أرخص وأحلى طعمًا. دوس عليها تعلّمها عندك.</p>' +
      '<div class="chips">' + list.map(function (n) { return '<span class="chip">' + n + "</span>"; }).join("") + "</div></div>";
    d.classList.add("on");
    $("#sheetX").onclick = function () { d.classList.remove("on"); };
  }

  function leftovers() {
    var names = ["رز", "فراخ", "مكرونة", "عيش", "بطاطس", "لحمة"];
    var chips = document.querySelectorAll("#view-picker .chip");
    var hit = 0;
    Array.prototype.forEach.call(chips, function (c) {
      names.forEach(function (n) {
        if (c.textContent.indexOf(n) >= 0 && !c.classList.contains("on")) { c.click(); hit++; }
      });
    });
    if (window.MB_toast) window.MB_toast(hit ? "علّمنا عليك مكونات البواقي — شوف النتايج." : "شوف عندك إيه وعلّم عليه.");
  }


  /* ---- مناسبات ---- */
  function occasionList() {
    var R = window.RECIPES || [];
    function byCats(list) {
      return R.filter(function (r) {
        return (r.cats || []).some(function (c) { return list.indexOf(c) >= 0; });
      }).slice(0, 12);
    }
    return [
      ["رمضان — فطار", byCats(["فطار"]).slice(0, 10)],
      ["عيد — حلويات", byCats(["حلويات"]).slice(0, 10)],
      ["عزومة وكرم ضيافة", R.filter(function (r) { return (r.cats || []).indexOf("عزومة") >= 0; }).slice(0, 12)],
      ["عشا خفيف", byCats(["عشا"]).slice(0, 10)]
    ];
  }

  function occasions() {
    var d = $("#mbSheet");
    if (!d) {
      d = document.createElement("div");
      d.id = "mbSheet";
      d.className = "sheet";
      document.body.appendChild(d);
    }
    var groups = occasionList();
    d.innerHTML = '<div class="sheet-top"><button id="sheetX">✕</button><b>مناسبات</b><span></span></div>' +
      '<div class="sheet-body">' + groups.map(function (g) {
        return '<p class="section-title">' + g[0] + "</p><div class=\"chips\">" +
          g[1].map(function (r) { return '<button class="chip" data-open="' + r.id + '">' + (r.emoji || "") + " " + r.name + "</button>"; }).join("") +
          "</div>";
      }).join("") + "</div>";
    d.classList.add("on");
    $("#sheetX").onclick = function () { d.classList.remove("on"); };
    $$("[data-open]", d).forEach(function (b) {
      b.onclick = function () { d.classList.remove("on"); location.hash = "#/r/" + b.dataset.open; };
    });
  }

  /* ---- أكل المناطق ---- */
  function regions() {
    var R = window.RECIPES || [];
    var groups = [
      ["صعيدي", "صعيدي"],
      ["سكندري", "سكندري"],
      ["بحري (إسكندرية وبورسعيد)", "بحري"],
      ["مصري بيتي", "مصري"],
      ["مطاعم وشارع", "شارع"]
    ];
    var d = $("#mbSheet");
    if (!d) {
      d = document.createElement("div");
      d.id = "mbSheet";
      d.className = "sheet";
      document.body.appendChild(d);
    }
    d.innerHTML = '<div class="sheet-top"><button id="sheetX">✕</button><b>أكل المناطق</b><span></span></div>' +
      '<div class="sheet-body">' + groups.map(function (g) {
        var list = R.filter(function (r) { return r.cuisine === g[1]; }).slice(0, 14);
        if (!list.length) return "";
        return '<p class="section-title">' + g[0] + " (" + R.filter(function (r) { return r.cuisine === g[1]; }).length + ")</p><div class=\"chips\">" +
          list.map(function (r) { return '<button class="chip" data-open="' + r.id + '">' + (r.emoji || "") + " " + r.name + "</button>"; }).join("") +
          "</div>";
      }).join("") + "</div>";
    d.classList.add("on");
    $("#sheetX").onclick = function () { d.classList.remove("on"); };
    $$("[data-open]", d).forEach(function (b) {
      b.onclick = function () { d.classList.remove("on"); location.hash = "#/r/" + b.dataset.open; };
    });
  }


  /* ---- عن التطبيق ---- */
  function about() {
    var d = $("#mbSheet");
    if (!d) {
      d = document.createElement("div");
      d.id = "mbSheet";
      d.className = "sheet";
      document.body.appendChild(d);
    }
    var rows = [
      ["مطبخي إيه؟", "تطبيق أكل مصري بيقولك تطبخ إيه من المكونات اللي عندك، بالعامية، مع المقادير والخطوات والناقص."],
      ["الصور", "الصور اللي في التطبيق صور توضيحية متولّدة بنفس أسلوب التصوير الفوتوغرافي — مش صور فوتوغرافية حقيقية للأطباق، ومفيش عليها أي حقوق ملكية."],
      ["سلامة الطعام", "درجات الاستواء الداخلية (فراخ ٧٤°، لحمة مفرومة ٧١°، ستيك وسمك ٦٣°، بيض ٧١°) مأخوذة من USDA / foodsafety.gov. أوقات الفرن تقديرية مش ضمان — الترمومتر هو اللي يقرر."],
      ["بياناتك", "كل حاجة (المفضلة، المشتريات، خطتك، صورك، وصفاتك) متخزنة على جهازك بس. مفيش حساب ولا سيرفر بياخد بياناتك."],
      ["فلوس وإعلانات", "التطبيق مجاني، مفيش إعلانات، ومفيش أي حاجة مدفوعة."],
      ["أوفلاين", "بعد أول فتح بيشتغل من غير نت. الصور بتتحفظ لما تفتح الأكلة أول مرة."]
    ];
    d.innerHTML = '<div class="sheet-top"><button id="sheetX">✕</button><b>عن التطبيق</b><span></span></div>' +
      '<div class="sheet-body">' + rows.map(function (r) {
        return '<div class="sheet-row"><b>' + r[0] + "</b><p>" + r[1] + "</p></div>";
      }).join("") + "</div>";
    d.classList.add("on");
    $("#sheetX").onclick = function () { d.classList.remove("on"); };
  }

  function addTools() {
    var view = $("#view-picker");
    if (!view || $("#mbToolsRow")) return;
    var row = document.createElement("div");
    row.id = "mbToolsRow";
    row.className = "tools-row";
    row.innerHTML =
      '<button data-t="season">💸 إيه رخيص دلوقتي</button>' +
      '<button data-t="fix">🛠️ إصلاح الأكل</button>' +
      '<button data-t="tech">🍳 تقنيات المطبخ</button>' +
      '<button data-t="left">♻️ عندي بواقي</button>' +
      '<button data-t="occ">🎉 مناسبات</button>' +
      '<button data-t="reg">🗺️ أكل المناطق</button>' +
      '<button data-t="about">ℹ️ عن التطبيق</button>';
    var hero = view.querySelector(".hero");
    if (hero && hero.nextSibling) view.insertBefore(row, hero.nextSibling);
    else view.appendChild(row);
    row.onclick = function (e) {
      var b = e.target.closest("[data-t]");
      if (!b) return;
      var t = b.dataset.t;
      if (t === "season") seasonal();
      else if (t === "fix") overlay("إصلاح الأكل", FIX);
      else if (t === "tech") overlay("تقنيات المطبخ", TECH);
      else if (t === "left") leftovers();
      else if (t === "occ") occasions();
      else if (t === "reg") regions();
      else if (t === "about") about();
    };
  }
  function init() { addTools(); setInterval(addTools, 1500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
