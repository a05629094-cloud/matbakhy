/* سلامة الطعام: درجات الاستواء الداخلية + تنقية البدائل
   المرجع: USDA / foodsafety.gov — Safe Minimum Internal Temperatures
   https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures */
(function (w) {
  var RECIPES = w.RECIPES || [];

  // بروتين نيء محتاج استواء كامل
  var RAW = {
    chicken: { t: 74, n: "الفراخ" },
    pigeon: { t: 74, n: "الحمام" },
    meat: { t: 63, n: "اللحمة" },
    veal: { t: 63, n: "البتلو" },
    lamb: { t: 63, n: "الضاني" },
    minced: { t: 71, n: "اللحمة المفرومة" },
    liver: { t: 71, n: "الكبدة" },
    sausage: { t: 74, n: "السجق" },
    hotdog: { t: 74, n: "الهوت دوج" },
    fish: { t: 63, n: "السمك" },
    fishfillet: { t: 63, n: "فيليه السمك" },
    seabream: { t: 63, n: "الدنيس" },
    mullet: { t: 63, n: "البوري" },
    shrimp: { t: 63, n: "الجمبري" },
    squid: { t: 63, n: "الكاليماري" },
    sardines: { t: 63, n: "السردين" },
    eggs: { t: 71, n: "البيض" }
  };

  // تصنيفات للكلام الاحتياطي: اللحوم والدواجن لازم ترمومتر، والسمك ليه علامة شكلية كمان
  var SEA = { fish: 1, fishfillet: 1, seabream: 1, mullet: 1, shrimp: 1, squid: 1, sardines: 1 };
  var POULTRY = { chicken: 1, pigeon: 1 };
  var MEAT = { meat: 1, veal: 1, lamb: 1, minced: 1, liver: 1, sausage: 1, hotdog: 1 };

  function fallbackText(ids, n, t) {
    var hasMeat = ids.some(function (id) { return POULTRY[id] || MEAT[id]; });
    var hasSea = ids.some(function (id) { return SEA[id]; });
    var out = "قبل ما تاكل، درجة حرارة " + n + " من جوه لازم توصل " + t + "°م، وده اللي بيتقاس بترمومتر مطبخ (الوقت اللي فوق تقديري مش ضمان).";
    if (hasMeat) {
      out += " الترمومتر هو الطريقة الوحيدة اللي تضمن الاستواء من جوه، ولو مفيش عندك واحد لازم تجيبه، هو رخيص ومفيش بديل عنه.";
    }
    if (hasSea) {
      out += " ولو مفيش ترمومتر للسمك: لازم يتفتت بالشوكة ويبقى لونه معتم من جوه.";
    }
    return out;
  }

  // مكونات جاهزة للأكل — بدائلها ما تنفعش تتبدل ببروتين نيء (والعكس)
  var READY = { tuna: 1, herring: 1, basturma: 1, cheese: 1, roumi: 1, mozzarella: 1, cheddar: 1, parmesan: 1, labneh: 1, yogurt: 1, milk: 1, cream: 1 };

  function worst(list) {
    var out = null;
    list.forEach(function (id) {
      var r = RAW[id];
      if (!r) return;
      if (!out || r.t > out.t) out = { t: r.t, n: r.n };
    });
    return out;
  }

  function stepsFor(rec) {
    var ids = (rec.ing || []).map(function (i) { return i.id; });
    var risk = worst(ids);
    if (!risk) return null;
    var hasEggs = ids.indexOf("eggs") >= 0;
    var onlyEggs = hasEggs && !ids.some(function (id) { return RAW[id] && id !== "eggs"; });
    if (onlyEggs) {
      return {
        t: 71, name: "البيض",
        step: "تأكد إن البيض استوى كويس: البياض يتماسك والصفار يتماسك (٧١°م من جوه لو بتستخدم ترمومتر مطبخ). الوقت اللي فوق تقديري — اللي يقرر هو الاستواء."
      };
    }
    var t = Math.max(risk.t, hasEggs ? 71 : 0);
    if (rec.cats && rec.cats.indexOf("غدا") >= 0 && t < 74 && (ids.indexOf("pasta") >= 0 || ids.indexOf("rice") >= 0)) t = Math.max(t, 71);
    return {
      t: t, name: risk.n,
      step: fallbackText(ids, risk.n, t)
    };
  }

  w.SAFETY = { raw: RAW, worst: worst };

  RECIPES.forEach(function (r) {
    if (r.__lite) return; // الوصفات الجديدة بتيجي بخطواتها وحسبة السلامة جاهزة
    if (!r.methods || !r.methods.length) {
      r.methods = [{ name: "الطريقة الأساسية", time: r.time, serves: r.serves, steps: (r.steps || []).slice() }];
    }
    var s = stepsFor(r);
    if (!s) return;
    r.safety = { temp: s.t, name: s.name };
    (r.methods || []).forEach(function (m) {
      m.steps = m.steps || [];
      var last = m.steps[m.steps.length - 1] || "";
      if (last.indexOf("°م") < 0) m.steps.push(s.step);
    });
  });

  // تنقية البدائل: ممنوع تبديل بروتين نيء بمكوّن جاهز للأكل أو العكس
  var SUBS = w.SUBS || {};
  Object.keys(SUBS).forEach(function (id) {
    var s = SUBS[id];
    if (!s || !s.subs) return;
    var isRaw = !!RAW[id];
    var isReady = !!READY[id];
    if (!isRaw && !isReady) return;
    s.subs = s.subs.filter(function (alt) {
      if (isRaw) return !!RAW[alt];      // البروتين النيء يتبدل ببروتين نيء بس
      return !RAW[alt] || alt === "eggs" ? true : false;
    });
    if (isRaw && !s.subs.length && s.omit === 0) s.omit = 0; // يفضل «مهم»
  });
})(window);
