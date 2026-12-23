/* مطبخي — وصفات المستخدم الخاصة */
(function () {
  "use strict";
  var LS = "matbakhy.myrecipes.v1";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function load() { try { return JSON.parse(localStorage.getItem(LS) || "[]") || []; } catch (e) { return []; } }
  function save(list) {
    try { localStorage.setItem(LS, JSON.stringify(list)); return true; }
    catch (e) { window.MB_toast && window.MB_toast("المساحة اتملّت. جرّب تشيل صورة من وصفة قديمة."); return false; }
  }

  function toRecipe(u) {
    return {
      id: u.id,
      name: u.name,
      emoji: u.emoji || "🍲",
      img: u.img || "",
      desc: u.desc || "وصفة خاصة بيك",
      cats: u.cats && u.cats.length ? u.cats : ["وصفاتي"],
      cuisine: "",
      userRec: true,
      ing: (u.ing || []).map(function (x) { return { id: x.id, n: x.n || 1, u: x.u || "حسب الرغبة" }; }),
      methods: [{ name: "طريقتك", time: u.time || 30, serves: u.serves || 4, steps: u.steps || [] }],
      safety: u.safety || null
    };
  }

  function register() {
    (load() || []).forEach(function (u) {
      if (window.MB_addRecipe) window.MB_addRecipe(toRecipe(u));
    });
  }

  /* ---------- واجهة الإضافة ---------- */
  function buildForm() {
    if ($("#myForm")) return;
    var d = document.createElement("div");
    d.id = "myForm";
    d.className = "myform";
    var ings = (window.INGREDIENTS || []).map(function (i) {
      return '<option value="' + i.id + '">' + i.name + "</option>";
    }).join("");
    d.innerHTML =
      '<div class="myform-card">' +
        '<div class="myform-head"><h2>وصفة جديدة</h2><button id="myClose" aria-label="اقفل">✕</button></div>' +
        '<label class="fl">اسم الأكلة<input id="myName" type="text" placeholder="مثلاً: مكرونة بالبشاميل زي ماما"></label>' +
        '<div class="fr">' +
          '<label class="fl">وقت (دقيقة)<input id="myTime" type="number" min="5" max="300" value="30"></label>' +
          '<label class="fl">أفراد<input id="myServes" type="number" min="1" max="30" value="4"></label>' +
        "</div>" +
        '<label class="fl">المكونات (اختار من القايمة)<select id="myIngSel">' + ings + "</select></label>" +
        '<button class="btn" id="myAddIng">+ ضيف المكوّن</button>' +
        '<div class="chips" id="myIngList"></div>' +
        '<label class="fl">الخطوات (كل خطوة في سطر)<textarea id="mySteps" rows="6" placeholder="حمّر البصل…&#10;ضيف اللحمة…"></textarea></label>' +
        '<label class="fl">صورة (اختياري)<input id="myPhoto" type="file" accept="image/*"></label>' +
        '<div class="rp-actions"><button class="btn btn-primary" id="mySave">احفظ الوصفة</button>' +
        '<button class="btn" id="myCancel">إلغاء</button></div>' +
      "</div>";
    document.body.appendChild(d);

    var picked = [];
    function renderPicked() {
      $("#myIngList").innerHTML = picked.map(function (p, i) {
        var nm = ((window.INGREDIENTS || []).filter(function (x) { return x.id === p.id; })[0] || {}).name || p.id;
        return '<button class="chip on" data-rm="' + i + '">' + nm + " ✕</button>";
      }).join("");
      $$("[data-rm]", $("#myIngList")).forEach(function (b) {
        b.onclick = function () { picked.splice(+b.dataset.rm, 1); renderPicked(); };
      });
    }
    $("#myAddIng").onclick = function () {
      var v = $("#myIngSel").value;
      if (!v || picked.some(function (p) { return p.id === v; })) return;
      picked.push({ id: v, n: 1, u: "حسب الرغبة" });
      renderPicked();
    };
    $("#myClose").onclick = $("#myCancel").onclick = function () { d.classList.remove("on"); };
    $("#mySave").onclick = function () { saveRecipe(picked); };
  }

  function saveRecipe(picked) {
    var name = ($("#myName").value || "").trim();
    if (name.length < 2) { window.MB_toast && window.MB_toast("اكتب اسم الأكلة"); return; }
    var steps = ($("#mySteps").value || "").split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
    if (!steps.length) { window.MB_toast && window.MB_toast("اكتب خطوة واحدة على الأقل"); return; }
    var rec = {
      id: "my-" + Date.now().toString(36),
      name: name,
      time: parseInt($("#myTime").value, 10) || 30,
      serves: parseInt($("#myServes").value, 10) || 4,
      ing: picked,
      steps: steps,
      img: "",
      cats: ["وصفاتي"]
    };
    var file = $("#myPhoto").files && $("#myPhoto").files[0];
    var finish = function () {
      var list = load();
      list.push(rec);
      if (!save(list)) return;
      if (window.MB_addRecipe) window.MB_addRecipe(toRecipe(rec));
      $("#myForm").classList.remove("on");
      window.MB_toast && window.MB_toast("الوصفة اتحفظت ✅ هتلاقيها في «الوصفات» و«أكلاتي».");
      if (window.MB_refresh) window.MB_refresh();
    };
    if (file) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement("canvas");
          var max = 800;
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          rec.img = c.toDataURL("image/jpeg", 0.75);
          finish();
        };
        img.onerror = finish;
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    } else finish();
  }

  function openForm() { buildForm(); $("#myForm").classList.add("on"); }

  /* زر الإضافة في تاب أكلاتي */
  function addButton() {
    var head = document.querySelector("#view-mine .section-head");
    if (!head || head.querySelector("#myNewBtn")) return;
    var b = document.createElement("button");
    b.id = "myNewBtn";
    b.className = "btn btn-primary btn-sm";
    b.textContent = "+ وصفة جديدة";
    b.onclick = openForm;
    head.appendChild(b);
  }


  /* ---------- ألبوم «طبختها» ---------- */
  var LS_ALBUM = "matbakhy.album.v1";
  function albumLoad() { try { return JSON.parse(localStorage.getItem(LS_ALBUM) || "[]") || []; } catch (e) { return []; } }
  function albumSave(a) { try { localStorage.setItem(LS_ALBUM, JSON.stringify(a)); return true; } catch (e) { window.MB_toast && window.MB_toast("المساحة اتملّت — امسح صورة قديمة الأول."); return false; } }

  function compress(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement("canvas");
        var max = 720;
        var sc = Math.min(1, max / Math.max(img.width, img.height));
        c.width = Math.round(img.width * sc);
        c.height = Math.round(img.height * sc);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = function () { cb(""); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  function albumBlock() {
    var view = document.querySelector("#view-mine");
    if (!view || document.getElementById("albumWrap")) return;
    var wrap = document.createElement("div");
    wrap.id = "albumWrap";
    wrap.className = "album-wrap";
    wrap.innerHTML =
      '<div class="section-head"><h2>ألبوم طبختها</h2>' +
      '<button class="btn btn-sm" id="albumAdd">+ صورة</button></div>' +
      '<div class="album-grid" id="albumGrid"></div>' +
      '<input type="file" id="albumFile" accept="image/*" hidden>';
    var list = document.querySelector("#mineList");
    if (list && list.parentNode) list.parentNode.insertBefore(wrap, list);
    else view.appendChild(wrap);

    document.getElementById("albumAdd").onclick = function () { document.getElementById("albumFile").click(); };
    document.getElementById("albumFile").onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      compress(f, function (data) {
        if (!data) return;
        var a = albumLoad();
        a.unshift({ img: data, date: new Date().toLocaleDateString("ar-EG", { day: "numeric", month: "long" }) });
        if (a.length > 40) a = a.slice(0, 40);
        if (albumSave(a)) renderAlbum();
        e.target.value = "";
      });
    };
    renderAlbum();
  }

  function renderAlbum() {
    var g = document.getElementById("albumGrid");
    if (!g) return;
    var a = albumLoad();
    if (!a.length) {
      g.innerHTML = '<p class="res-sum">صور الأكل اللي عملته بإيدك هتتجمع هنا. اضغط «+ صورة» واختار صورة من موبايلك.</p>';
      return;
    }
    g.innerHTML = a.map(function (it, i) {
      return '<div class="album-item"><img src="' + it.img + '" alt="طبختها"><span>' + it.date +
        '</span><button data-adel="' + i + '">✕</button></div>';
    }).join("");
    $$("[data-adel]", g).forEach(function (b) {
      b.onclick = function () {
        var a2 = albumLoad();
        a2.splice(+b.dataset.adel, 1);
        albumSave(a2);
        renderAlbum();
      };
    });
  }

  function init2() { albumBlock(); setInterval(albumBlock, 1500); }

  function init() {
    register();
    init2();
    addButton();
    setInterval(addButton, 1200);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
