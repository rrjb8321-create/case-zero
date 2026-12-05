/* CASE ZERO - محرك التقييم
   تقييم قاعدي: يقرأ الكلمات المفتاحية في كتابة الطالب ويقارنها بمفاهيم القضية، ويحسب الأدلة وسلسلة الاستدلال.
   هو ليس ذكاءً اصطناعيًا ولا يفهم الجمل بعمق، ولهذا تُعرض للطالب تفاصيل كل بند. */
(function () {
  'use strict';

  function norm(s) {
    return String(s || '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛.,:!؟?()«»"'\-\u2013\u2014\/]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function words(s) { var t = norm(s); return t ? t.split(' ') : []; }
  function hasStem(text, stems) {
    for (var i = 0; i < (stems || []).length; i++) { if (text.indexOf(stems[i]) !== -1) return true; }
    return false;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function distinctConnectors(text, list) {
    var n = 0;
    (list || []).forEach(function (c) {
      var re = new RegExp('(^|\\s)[وف]?' + esc(c));
      if (re.test(text)) n++;
    });
    return n;
  }
  function round1(x) { return Math.round(x * 10) / 10; }

  function stepAccuracy(steps) {
    var c = 0, t = 0;
    Object.keys(steps || {}).forEach(function (k) {
      var s = steps[k];
      if (s && typeof s.total === 'number') { c += s.correct || 0; t += s.total; }
    });
    return t ? c / t : 0;
  }

  function evaluate(cs, sol, stepProgress) {
    var rub = cs.rubric || {};
    var conclusion = norm(sol.conclusion), explain = norm(sol.explain), apply = norm(sol.apply);
    var both = conclusion + ' ' + explain;
    var dims = [], strengths = [], review = [];

    // 1) صحة الاستنتاج (30)
    var pillars = rub.pillars || [];
    var found = [], missing = [];
    pillars.forEach(function (p) { (hasStem(conclusion, p.re) ? found : missing).push(p.name); });
    var per = pillars.length ? 20 / pillars.length : 0;
    var integ = hasStem(conclusion, rub.integration) ? 10 : (hasStem(explain, rub.integration) ? 5 : 0);
    var s1 = pillars.length ? found.length * per + integ : Math.min(30, words(sol.conclusion).length);
    dims.push({ key: 'conclusion', label: 'صحة الاستنتاج', max: 30, score: round1(Math.min(30, s1)),
      note: pillars.length ? ('ذكرت ' + found.length + ' من ' + pillars.length + ' مفاهيم أساسية' + (found.length ? ': ' + found.join('، ') : '') + (integ === 10 ? '، وأشرت إلى ترابطها.' : integ === 5 ? '، وأشرت إلى الترابط في الشرح فقط.' : '، ولم تذكر ترابطها صراحة في الاستنتاج.')) : 'قُيّم الاستنتاج بطوله.' });
    if (found.length === pillars.length && pillars.length) strengths.push('استنتاجك غطّى كل المفاهيم الأساسية في القضية (' + found.join('، ') + ').');
    else if (found.length) strengths.push('ذكرت من المفاهيم الأساسية: ' + found.join('، ') + '.');
    missing.forEach(function (m) { review.push({ concept: m, info: (rub.reviewMap || {})[m] }); });
    if (integ === 0 && pillars.length) review.push({ concept: 'الترابط', info: (rub.reviewMap || {})['الترابط'] });
    else if (integ >= 5) strengths.push('أدركت أن العوامل تتكامل ولا يكفي واحد منها.');

    // 2) الأدلة (25)
    var key = rub.keyEvidence || [];
    var chosen = sol.evidence || [];
    var evMap = {}; (cs.evidence || []).forEach(function (e) { evMap[e.id] = e; });
    var keyHit = chosen.filter(function (id) { return key.indexOf(id) !== -1; });
    var supHit = chosen.filter(function (id) { return evMap[id] && evMap[id].rel === 'support'; });
    var s2 = (key.length ? 20 * keyHit.length / key.length : 0) + Math.min(supHit.length, 3) * (5 / 3);
    if (!key.length) s2 = Math.min(25, chosen.length * 5);
    dims.push({ key: 'evidence', label: 'استخدام الأدلة الصحيحة', max: 25, score: round1(Math.min(25, s2)),
      note: key.length ? ('اعتمدت على ' + keyHit.length + ' من ' + key.length + ' أدلة محورية، و' + supHit.length + ' من الأدلة الداعمة.') : 'قُيّمت الأدلة بعددها.' });
    var missKey = key.filter(function (id) { return chosen.indexOf(id) === -1; });
    if (keyHit.length === key.length && key.length) strengths.push('اعتمدت على كل الأدلة المحورية.');
    else if (keyHit.length >= Math.ceil(key.length * 0.6)) strengths.push('اختيارك للأدلة جيد ويغطي معظم ما يلزم.');
    if (missKey.length) review.push({ concept: 'أدلة لم تستخدمها', info: { page: '', text: 'لم تعتمد على: ' + missKey.map(function (id) { return id + ' (' + (evMap[id] ? evMap[id].title : '') + ')'; }).join('، ') + '.' } });

    // 3) الربط (20)
    var acc = stepAccuracy(stepProgress);
    var conn = distinctConnectors(both, rub.connectors);
    var s3 = 10 * acc + 10 * Math.min(1, conn / 3);
    dims.push({ key: 'link', label: 'الربط بين المعلومات', max: 20, score: round1(s3),
      note: 'دقة مراحل التحقيق ' + Math.round(acc * 100) + '٪، وأدوات الربط السببي في كتابتك: ' + conn + ' (المطلوب ٣ فأكثر).' });
    if (acc >= 0.85) strengths.push('أنهيت مراحل التحقيق بدقة عالية.');
    if (conn >= 3) strengths.push('كتبت بأسلوب سببي واضح (لأن، بسبب، نتيجة...).');
    else review.push({ concept: 'الربط السببي', info: { page: '', text: 'استخدم عبارات مثل «لأن» و«بسبب» و«ونتيجة لذلك» لتربط الدليل بالاستنتاج.' } });
    if (acc < 0.6) review.push({ concept: 'مراحل التحقيق', info: { page: '', text: 'أعد مراحل التحقيق وراجع الأدلة المذكورة بجانب كل بند.' } });

    // 4) التفسير (15)
    var wc = words(sol.explain).length;
    var a = Math.min(5, wc / 25 * 5);
    var refs = (String(sol.explain || '') + ' ' + String(sol.conclusion || '')).match(/(E\s?\d+|ص\s?\d+|ص\s?[\u0660-\u0669]+|صفح|دليل|الادله|الأدلة|المادة|مادة|الجدول|النص)/g) || [];
    var b = Math.min(5, refs.length * 2.5);
    var c = hasStem(explain, ['وحده', 'وحيد', 'عامل واحد', 'ليس', 'لا يكفي', 'رفض', 'مجرد', 'فقط']) ? 5 : 0;
    dims.push({ key: 'explain', label: 'تفسير الإجابة', max: 15, score: round1(a + b + c),
      note: 'طول الشرح ' + wc + ' كلمة، والإشارات إلى الأدلة ' + refs.length + '، ' + (c ? 'وناقشت لماذا لا يكفي عامل واحد.' : 'ولم تناقش لماذا لا يكفي عامل واحد.') });
    if (wc >= 25 && refs.length >= 2) strengths.push('شرحك مفصّل ويشير إلى الأدلة بالاسم أو برقم الصفحة.');
    if (!c) { var mo = rub.mono || { concept: 'مناقشة التفسيرات الأحادية', page: '١٥', text: 'اشرح لماذا لا يكفي النيل وحده أو الجيش وحده، فالدول تنشأ بتضافر مقومات.' }; review.push({ concept: mo.concept, info: { page: mo.page, text: mo.text } }); }
    if (refs.length < 2) review.push({ concept: 'الإشارة إلى الأدلة', info: { page: '', text: 'اذكر اسم الدليل أو رقم الصفحة (مثل E7) عند كل معلومة.' } });

    // 5) التطبيق (10)
    var ap = rub.apply || {};
    var d1 = hasStem(apply, ap.sovereignty) ? 5 : 0;
    var d2 = hasStem(apply, ap.effect) ? 5 : 0;
    dims.push({ key: 'apply', label: 'تطبيق المفهوم في موقف جديد', max: 10, score: d1 + d2,
      note: (d1 ? (ap.okA || 'حددت الركن الغائب (السيادة). ') : (ap.noA || 'لم تحدد الركن الغائب. ')) + (d2 ? (ap.okB || 'وذكرت أثر غيابه.') : (ap.noB || 'ولم تذكر أثر غيابه.')) });
    if (d1 && d2) strengths.push('طبّقت المفهوم على موقف جديد بشكل صحيح.');
    else review.push({ concept: ap.reviewKey || 'السيادة', info: (rub.reviewMap || {})[ap.reviewKey || 'السيادة'] });

    // تقريب كل محور إلى عدد صحيح بحيث يساوي مجموع المحاور الدرجة الكلية تمامًا
    var rawSum = dims.reduce(function (s, d) { return s + d.score; }, 0);
    var total = Math.round(rawSum);
    var ints = dims.map(function (d) { return Math.floor(d.score + 1e-9); });
    var rest = total - ints.reduce(function (a, b) { return a + b; }, 0);
    dims.map(function (d, i) { return { i: i, f: d.score - ints[i] }; }).sort(function (a, b) { return b.f - a.f; }).forEach(function (o) {
      if (rest > 0 && ints[o.i] < dims[o.i].max) { ints[o.i]++; rest--; }
    });
    dims.forEach(function (d, i) { d.score = ints[i]; });
    var level = total >= 85 ? 'محقق متميز' : total >= 70 ? 'محقق متمكن' : total >= 50 ? 'محقق واعد' : 'محقق مبتدئ';
    // إزالة التكرار في المراجعة
    var seen = {}; review = review.filter(function (r) { if (!r.concept || seen[r.concept]) return false; seen[r.concept] = 1; return true; });
    return { total: total, level: level, dims: dims, strengths: strengths, review: review, ts: Date.now() };
  }

  window.CZScore = { evaluate: evaluate, norm: norm };
})();
