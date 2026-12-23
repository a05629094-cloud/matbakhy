/* مطبخي — وضع الطبخ خطوة بخطوة، المؤقتات، وكارت الأكلة */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var timers = [];
  var wakeLock = null;
  var cur = null; // {r, steps, i}

  /* ---------- صوت التنبيه ---------- */
  function beep(times) {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      var ctx = new C();
      var n = times || 2;
      for (var k = 0; k < n; k++) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = 880;
        o.connect(g); g.connect(ctx.destination);
        var t0 = ctx.currentTime + k * 0.45;
        g.gain.setValueAtTime(0.001, t0);
        g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.35);
        o.start(t0); o.stop(t0 + 0.36);
      }
      setTimeout(function () { ctx.close(); }, 1600);
    } catch (e) {}
    if (navigator.vibrate) { try { navigator.vibrate([200, 100, 200, 100, 200]); } catch (e) {} }
  }

  /* ---------- واجهة الطبخ ---------- */
  function buildCookUI() {
    if ($("#cookOverlay")) return;
    var potMarkup =
      '<div class="pot-wrap cold" id="potWrap" role="button" tabindex="0" aria-label="الحلة — مفيش حاجة على النار">' +
        '<svg class="pot-svg" viewBox="0 0 96 92" aria-hidden="true">' +
          '<g class="pot-flame">' +
            '<path class="fl pot-f1" d="M48 91c-11 0-18-6-18-13 0-7 7-9 7-15 4 4 5 7 5 10 2-4 4-8 4-13 5 5 7 9 7 14 2-2 3-6 3-9 5 5 6 9 6 13 0 7-7 13-14 13z"/>' +
            '<path class="fl pot-f2" d="M48 89c-6 0-10-4-10-8 0-5 5-6 5-10 4 4 5 6 5 9 2-2 3-5 3-8 4 3 6 6 6 9 0 4-4 8-9 8z"/>' +
          '</g>' +
          '<g class="pot-body">' +
            '<path class="pot-shadow" d="M20 42h56a4 4 0 0 1 4 4v10a14 14 0 0 1-14 14H30a14 14 0 0 1-14-14V46a4 4 0 0 1 4-4z"/>' +
            '<rect class="pot-rim" x="16" y="38" width="64" height="7" rx="3.5"/>' +
            '<path class="pot-handle" d="M14 48h-4a4 4 0 0 0 0 8h4M82 48h4a4 4 0 0 1 0 8h-4"/>' +
            '<g class="pot-bubbles">' +
              '<circle class="bb bb1" cx="36" cy="56" r="2.6"/>' +
              '<circle class="bb bb2" cx="48" cy="60" r="3.1"/>' +
              '<circle class="bb bb3" cx="60" cy="56" r="2.3"/>' +
            '</g>' +
            '<path class="pot-lid" d="M22 38c0-9 11-15 26-15s26 6 26 15z"/>' +
            '<circle class="pot-knob" cx="48" cy="21" r="3.2"/>' +
          '</g>' +
        '</svg>' +
      '</div>' +
      '<span class="pot-time" id="potTime" hidden></span>';
    var d = document.createElement("div");
    d.id = "cookOverlay";
    d.className = "cook-overlay";
    d.innerHTML =
      '<div class="cook-top">' +
        '<button class="cook-x" id="cookClose" aria-label="اقفل">✕</button>' +
        '<span class="cook-name" id="cookName"></span>' +
        '<span class="cook-count" id="cookCount"></span>' +
      "</div>" +

      "</div>" +

      '<div class="cook-body">' +
        '<div class="pot-row">' + potMarkup + '</div>' +
        '<div class="cook-step" id="cookStep"></div>' +
        '<div class="cook-timerline" id="cookTimerLine"></div></div>' +
      '<div class="cook-bottom">' +
        '<button class="cook-nav" id="cookPrev">‹ السابق</button>' +
        '<button class="cook-nav cook-main" id="cookNext">التالي ›</button>' +
      "</div>" +
      '<div class="timer-bar" id="timerBar"></div>';
    document.body.appendChild(d);

    var pw = document.getElementById("potWrap");
    if (pw) {
      var showLeft = function () {
        var tt = document.getElementById("potTime");
        if (!tt) return;
        if (!pw.dataset.left) { tt.hidden = true; toast("مفيش حاجة على النار دلوقتي"); return; }
        tt.hidden = false;
        tt.textContent = "فاضل " + pw.dataset.left;
        clearTimeout(pw._t);
        pw._t = setTimeout(function () { tt.hidden = true; }, 3500);
      };
      pw.onclick = showLeft;
      pw.onkeydown = function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showLeft(); } };
    }
    $("#cookClose").onclick = function () { closeCook(); };
    $("#cookPrev").onclick = function () { go(-1); };
    $("#cookNext").onclick = function () { go(1); };
  }

  function openCook(d) {
    var steps = d && d.steps;
    if (!steps || !steps.length) {
      var r0 = (window.RECIPES || []).filter(function (x) { return x.id === (d && d.id); })[0];
      steps = r0 && r0.methods && r0.methods[0] ? r0.methods[0].steps.slice() : [];
      if (r0 && !d.name) d.name = r0.name;
    }
    if (!steps.length) return;
    buildCookUI();
    cur = { r: d, m: {}, steps: steps, i: 0, serv: d.serv };
    $("#cookName").textContent = d.name || "طبخ";
    $("#cookOverlay").classList.add("on");
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    requestWakeLock();
    renderStep();
  }

  function closeCook() {
    var o = $("#cookOverlay");
    if (o) o.classList.remove("on");
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    releaseWakeLock();
  }

  function go(d) {
    if (!cur) return;
    var n = cur.i + d;
    if (n < 0) { closeCook(); return; }
    if (n >= cur.steps.length) {
      cur.i = cur.steps.length - 1;
      toast("خلصت آخر خطوة — بالهنا والشفا 🍽️");
      beep(3);
      return;
    }
    cur.i = n;
    renderStep();
  }

  function renderStep() {
    var s = cur.steps[cur.i];
    $("#cookCount").textContent = (cur.i + 1) + " / " + cur.steps.length;
    $("#cookStep").textContent = s;
    var mins = extractMinutes(s);
    var line = $("#cookTimerLine");
    line.innerHTML = mins
      ? '<button class="cook-timerbtn" id="stepTimer">⏱ ابدأ مؤقت ' + mins + " دقيقة</button>"
      : "";
    if (mins) {
      $("#stepTimer").onclick = function () { addTimer(mins * 60, "خطوة " + (cur.i + 1)); };
    }
    $("#cookPrev").textContent = cur.i === 0 ? "✕ إلغاء" : "‹ السابق";
    $("#cookNext").textContent = cur.i === cur.steps.length - 1 ? "خلصت ✓" : "التالي ›";
    window.scrollTo(0, 0);
  }

  function extractMinutes(txt) {
    var m = txt.match(/(\d+)\s*(?:[-–]\s*(\d+))?\s*(دقيقة|دقايق|دقائق)/);
    if (!m) {
      var h = txt.match(/(\d+)\s*(ساعة|ساعات)/);
      if (h) return Math.min(120, parseInt(h[1], 10) * 60);
      return 0;
    }
    var v = parseInt(m[2] || m[1], 10);
    return v > 0 && v <= 180 ? v : 0;
  }

  /* ---------- المؤقتات المتوازية ---------- */
  function addTimer(seconds, label) {
    var t = { id: "t" + Date.now() + Math.floor(Math.random() * 999), label: label || "مؤقت", end: Date.now() + seconds * 1000, total: seconds };
    timers.push(t);
    renderTimers();
    toast("المؤقت بدأ: " + Math.round(seconds / 60) + " دقيقة");
    return t.id;
  }

  /* ---------- الحلة اللي بتغلي على النار ---------- */
  function updatePot() {
    var w = document.getElementById("potWrap");
    if (!w) return;
    var live = timers.filter(function (t) { return t.end > Date.now(); });
    if (!live.length) {
      w.className = "pot-wrap cold";
      w.setAttribute("aria-label", "الحلة — مفيش حاجة على النار");
      w.dataset.left = "";
      var tt = document.getElementById("potTime");
      if (tt) tt.hidden = true;
      return;
    }
    live.sort(function (a, b) { return a.end - b.end; });
    var t = live[0];
    var left = t.end - Date.now();
    var ratio = Math.max(0, Math.min(1, left / (t.total * 1000)));
    var low = ratio <= 0.25;
    w.className = "pot-wrap hot" + (low ? " low" : "");
    w.dataset.left = fmt(left);
    w.setAttribute("aria-label", "الحلة بتغلي — فاضل " + fmt(left) + (low ? " (نار هادية)" : ""));
  }

  function fmt(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  function renderTimers() {
    var bar = $("#timerBar");
    if (!bar) return;
    if (!timers.length) { bar.classList.remove("on"); bar.innerHTML = ""; updatePot(); return; }
    bar.classList.add("on");
    bar.innerHTML = timers.map(function (t) {
      var left = t.end - Date.now();
      var done = left <= 0;
      return '<div class="tmr' + (done ? " done" : "") + '" data-t="' + t.id + '">' +
        '<span class="tmr-l">' + t.label + "</span>" +
        '<span class="tmr-v">' + (done ? "خلص ✓" : fmt(left)) + "</span>" +
        '<button class="tmr-x" data-del="' + t.id + '">✕</button></div>';
    }).join("");
    Array.prototype.forEach.call(bar.querySelectorAll("[data-del]"), function (b) {
      b.onclick = function () {
        timers = timers.filter(function (x) { return x.id !== b.dataset.del; });
        renderTimers();
      };
    });
  }

  setInterval(function () {
    updatePot();
    if (!timers.length) return;
    var fired = [];
    timers.forEach(function (t) {
      if (!t.rang && t.end - Date.now() <= 0) { t.rang = true; fired.push(t); }
    });
    if (fired.length) {
      beep(3);
      fired.forEach(function (t) { toast("⏱ " + t.label + " خلص"); });
    }
    renderTimers();
  }, 1000);

  /* ---------- Wake Lock ---------- */
  function requestWakeLock() {
    try {
      if ("wakeLock" in navigator && !wakeLock) {
        navigator.wakeLock.request("screen").then(function (w) {
          wakeLock = w;
          w.addEventListener("release", function () { wakeLock = null; });
        }).catch(function () {});
      }
    } catch (e) {}
  }
  function releaseWakeLock() {
    try { if (wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && cur) requestWakeLock();
  });

  /* ---------- كارت الأكلة كصورة ---------- */
  function drawCard(r, serv) {
    if (!r) return null;
    var c = document.createElement("canvas");
    c.width = 1080; c.height = 1080;
    var g = c.getContext("2d");
    g.fillStyle = "#fdf6ec"; g.fillRect(0, 0, 1080, 1080);
    g.fillStyle = "#123f2c"; g.fillRect(0, 0, 1080, 26);
    g.fillRect(0, 1054, 1080, 26);
    g.fillStyle = "#123f2c";
    g.font = "bold 76px system-ui, 'Segoe UI', Tahoma, sans-serif";
    g.textAlign = "center";
    wrapText(g, r.name, 540, 300, 900, 96);
    g.font = "54px system-ui, sans-serif";
    g.fillStyle = "#6b6b5f";
    g.fillText(r.emoji || "🍽️", 540, 470);
    var m = (r.methods && r.methods[0]) || {};
    g.fillStyle = "#123f2c";
    g.font = "44px system-ui, sans-serif";
    g.fillText((m.time || r.time || 0) + " دقيقة · " + (serv || m.serves || 4) + " أفراد", 540, 640);
    if (r.desc) {
      g.fillStyle = "#6b6b5f";
      g.font = "36px system-ui, sans-serif";
      wrapText(g, r.desc.slice(0, 90), 540, 730, 860, 52);
    }
    g.fillStyle = "#123f2c";
    g.font = "bold 40px system-ui, sans-serif";
    g.fillText("مطبخي — أكل البيت بمكونات عندك", 540, 960);
    g.font = "32px system-ui, sans-serif";
    g.fillStyle = "#8a8a7c";
    g.fillText(location.host + "/" + r.id, 540, 1010);
    return c;
  }

  function wrapText(g, text, x, y, maxW, lh) {
    var words = String(text).split(" "), line = "", lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.forEach(function (l, k) { g.fillText(l, x, y + k * lh); });
  }

  function shareCardObj(r, serv) {
    var c = drawCard(r, serv);
    if (!c || !r) return;
    c.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], (r.id || "dish") + ".png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: r.name, text: r.name + " — مطبخي" }).catch(function () {});
      } else {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = (r.id || "dish") + ".png";
        a.click();
        toast("الصورة اتحملت");
      }
    }, "image/png");
  }

  /* ---------- toast بسيط ---------- */
  var toastT;
  function toast(msg) {
    var el = $("#mbToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "mbToast"; el.className = "mb-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove("on"); }, 2200);
  }

  window.MB_CARD = function (id, serv) {
    var r = (window.RECIPES || []).filter(function (x) { return x.id === id; })[0];
    return drawCard(r, serv);
  };
  window.addEventListener("mb-cook", function (e) { openCook(e.detail); });
  window.addEventListener("mb-card", function (e) { shareCardObj(e.detail.r, e.detail.serv); });
})();

/* ---------- بحث بالصوت + تثبيت التطبيق ---------- */
(function () {
  "use strict";
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function wireMic(micId, inputId) {
    var mic = document.getElementById(micId);
    var input = document.getElementById(inputId);
    if (!mic || !input) return;
    mic.onclick = function () {
      if (!SR) {
        window.MB_toast && window.MB_toast("المتصفح ده مش بيدعم البحث بالصوت. جرّب Chrome أو Safari.");
        return;
      }
      var rec = new SR();
      rec.lang = "ar-EG";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      mic.classList.add("listening");
      rec.onresult = function (e) {
        var txt = e.results[0][0].transcript || "";
        input.value = txt;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };
      rec.onerror = function () { mic.classList.remove("listening"); };
      rec.onend = function () { mic.classList.remove("listening"); };
      try { rec.start(); } catch (err) { mic.classList.remove("listening"); }
    };
  }
  wireMic("micIng", "ingSearch");
  wireMic("micRec", "recSearch");
  /* install prompt */
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    var b = document.getElementById("installBtn");
    if (b) b.hidden = false;
  });
  document.addEventListener("DOMContentLoaded", function () {});
  setTimeout(function () {
    var b = document.getElementById("installBtn");
    if (!b) return;
    b.onclick = function () {
      if (deferred) { deferred.prompt(); deferred = null; b.hidden = true; }
      else {
        alert("لتثبيت مطبخي: من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».");
      }
    };
  }, 500);
})();
