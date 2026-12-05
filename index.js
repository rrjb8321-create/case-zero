/* CASE ZERO - التطبيق الرئيسي (JavaScript Vanilla، بلا أي إطار عمل)
   التخزين: LocalStorage فقط. لا خادم ولا حسابات حقيقية. */
(function () {
  'use strict';

  /* ---------- التخزين ---------- */
  var K_STATE = 'casezero.state.v1', K_CASES = 'casezero.cases.v1';
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v || def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('تعذر الحفظ على هذا المتصفح'); return false; } }
  var S = load(K_STATE, { student: null, cases: {} });
  var CUSTOM = load(K_CASES, { added: [], overrides: {} });
  function saveState() { return save(K_STATE, S); }
  function saveCustom() { return save(K_CASES, CUSTOM); }

  function allCases() {
    return window.CZ_BUILTIN_CASES.map(function (c) { return CUSTOM.overrides[c.id] || c; }).concat(CUSTOM.added);
  }
  function getCase(id) { return allCases().filter(function (c) { return c.id === id; })[0]; }
  function prog(id) {
    if (!S.cases[id]) S.cases[id] = { opened: false, viewed: {}, pinned: {}, steps: {}, solution: null, result: null, quiz: null, learned: false, history: [] };
    return S.cases[id];
  }

  /* ---------- أدوات ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function para(s) { return esc(s).replace(/\n/g, '<br>'); }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function pg(p) { return 'ص ' + ar(p); }
  var $app = document.getElementById('app');
  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function icon(n) {
    var p = {
      scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2zM8 8h8M8 12h8M8 16h5"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
      file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
      pin: '<path d="M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1z"/>',
      check: '<path d="M5 12l5 5 9-10"/>',
      lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'
    }[n] || '';
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ---------- عرض الأدلة ---------- */
  function diagram(kind) {
    if (kind !== 'borders') return '';
    return '<figure style="margin:10px 0"><svg viewBox="0 0 360 240" width="100%" style="max-width:380px;background:#0c1b3b;border:1px solid var(--line);border-radius:12px" role="img" aria-label="رسم تخطيطي مبسط لحدود مصر">' +
      '<rect x="70" y="40" width="180" height="150" rx="6" fill="#16315f" stroke="#22d3ee" stroke-width="2"/>' +
      '<line x1="70" y1="170" x2="250" y2="170" stroke="#f5c451" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<line x1="95" y1="40" x2="95" y2="190" stroke="#f5c451" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<g fill="#eaf1ff" font-size="11" font-family="Cairo,sans-serif" text-anchor="middle">' +
      '<text x="160" y="28">البحر المتوسط (شمالًا)</text>' +
      '<text x="160" y="208" fill="#f5c451">دائرة عرض ٢٢° شمالًا · ١٨٩٩م (السودان)</text>' +
      '<text x="50" y="118" fill="#f5c451" transform="rotate(-90 50 118)">خط طول ٢٥° شرقًا · ١٩٢٥م (ليبيا)</text>' +
      '<text x="305" y="112">البحر الأحمر</text><text x="305" y="128">وفلسطين (١٩٠٦م)</text>' +
      '<text x="170" y="112" fill="#22d3ee" font-size="14">مصر</text></g></svg>' +
      '<figcaption class="muted" style="font-size:.82rem">رسم تخطيطي مبسّط من إعداد المنصة، الأبعاد ليست حقيقية.</figcaption></figure>';
  }
  function evBody(e) {
    var h = '<div class="row" style="margin-bottom:8px"><span class="chip gold">' + esc(e.kind || 'دليل') + '</span></div>';
    if (e.text) h += '<div class="' + (e.quote ? 'quote-text' : 'plain-text') + '">' + esc(e.text) + '</div>';
    if (e.list) h += '<ul class="clean">' + e.list.map(function (t) { return '<li class="quote-text" style="margin:8px 0">' + esc(t) + '</li>'; }).join('') + '</ul>';
    if (e.table) h += '<table class="tbl"><thead><tr>' + e.table.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      e.table.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    if (e.diagram) h += diagram(e.diagram);
    if (e.note) h += '<div class="note cyan" style="margin-top:10px">' + esc(e.note) + '</div>';
    return h;
  }
  function openEvidence(caseId, evId) {
    var cs = getCase(caseId); if (!cs) return;
    var e = (cs.evidence || []).filter(function (x) { return x.id === evId; })[0]; if (!e) return;
    prog(caseId).viewed[evId] = true; saveState();
    var d = document.getElementById('drawer');
    d.innerHTML = '<div class="row spread"><h3 style="margin:0"><span style="color:var(--gold);direction:ltr;display:inline-block">' + esc(e.id) + '</span> · ' + esc(e.title) + '</h3><button class="btn ghost sm" data-act="closedrawer">إغلاق</button></div><hr style="border-color:var(--line)">' + evBody(e);
    d.hidden = false; document.getElementById('drawerBack').hidden = false;
    d.querySelector('button').focus();
  }
  function closeDrawer() { document.getElementById('drawer').hidden = true; document.getElementById('drawerBack').hidden = true; }

  /* ---------- شريط مراحل القضية ---------- */
  function phases(cs) {
    var p = prog(cs.id), steps = cs.steps || [];
    var nv = Object.keys(p.viewed).length, ne = (cs.evidence || []).length;
    var stepsDone = steps.length ? steps.every(function (s) { return p.steps[s.id] && p.steps[s.id].checks > 0; }) : true;
    return [
      { k: 'case', t: 'ملف القضية', done: p.opened },
      { k: 'evidence', t: 'الأدلة', done: ne ? nv >= Math.ceil(ne / 2) : true },
      { k: 'investigate', t: 'التحقيق', done: stepsDone && Object.keys(p.steps).length > 0 },
      { k: 'solve', t: 'الحل', done: !!p.result },
      { k: 'learn', t: 'التعلم', done: !!p.learned, lock: !p.result },
      { k: 'quiz', t: 'الاختبار', done: !!(p.quiz && p.quiz.done), lock: !p.result }
    ];
  }
  function caseBar(cs, active) {
    return '<div class="casebar" role="navigation" aria-label="مراحل القضية">' + phases(cs).map(function (ph) {
      return '<a href="#/' + ph.k + '/' + esc(cs.id) + '" class="' + (ph.k === active ? 'on ' : '') + (ph.done ? 'done ' : '') + (ph.lock ? 'lock' : '') + '">' + (ph.done ? '✓ ' : ph.lock ? '🔒 ' : '') + ph.t + '</a>';
    }).join('') + '</div>';
  }
  function percent(cs) {
    var ph = phases(cs); return Math.round(ph.filter(function (x) { return x.done; }).length / ph.length * 100);
  }
  function nextRoute(cs) {
    var p = prog(cs.id), ph = phases(cs);
    var map = { case: 'case', evidence: 'evidence', investigate: 'investigate', solve: 'solve', learn: 'learn', quiz: 'quiz' };
    for (var i = 0; i < ph.length; i++) { if (!ph[i].done) return '#/' + map[ph[i].k] + '/' + cs.id; }
    return '#/profile';
  }

  /* ---------- الصفحات ---------- */
  function vHome() {
    var cs = allCases()[0];
    return '<section class="hero"><div>' +
      '<div class="eyebrow">منصة تحقيق تعليمية · تانية بكالوريا</div>' +
      '<h1>CASE <b>ZERO</b></h1>' +
      '<div class="slogan">كل درس وراءه لغز، وكل معلومة دليل.</div>' +
      '<p class="muted">لا شرح جاهز في البداية. تفتح ملف قضية، تفحص أدلة من الكتاب نفسه، تختبر فرضياتك، ثم تكتب استنتاجك بكلماتك. بعدها فقط يظهر الشرح.</p>' +
      '<div class="row" style="margin-top:14px"><a class="btn gold" href="' + (S.student ? '#/dashboard' : '#/register') + '">' + (S.student ? 'تابع تحقيقك' : 'ابدأ أول قضية') + '</a><a class="btn ghost" href="#/library">المكتبة</a></div></div>' +
      '<div class="hero-art"><svg viewBox="0 0 400 400" aria-hidden="true"><defs><radialGradient id="g1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient></defs><circle cx="200" cy="200" r="190" fill="url(#g1)"/><circle cx="180" cy="180" r="90" fill="#0e1d40" stroke="#22d3ee" stroke-width="10"/><path d="M248 248l86 86" stroke="#f5c451" stroke-width="18" stroke-linecap="round"/><text x="180" y="205" text-anchor="middle" font-size="80" font-weight="800" fill="#f5c451" font-family="Cairo,sans-serif">٠</text></svg></div></section>' +
      '<h2 style="margin-top:24px">كيف تعمل كل قضية؟</h2><div class="grid g3 steps5" style="margin-top:22px">' +
      [['ملف القضية', 'لغز واضح، وهدف تعليمي، وأسماء المفاهيم المطلوبة.'], ['الأدلة', 'نصوص ووثائق وجداول من الكتاب. تبحث عن مكانها في الكتاب بنفسك، وتظهر أرقام الصفحات في تقرير الحل.'], ['التحقيق', 'فرز الأدلة، مقارنة، اختبار فرضيات، وسلسلة سبب ونتيجة.'], ['الحل', 'تكتب استنتاجك وتختار أدلتك وتشرح اختيارك.'], ['التعلم', 'بعد التقييم: الشرح، القاعدة، الأخطاء الشائعة، واختبار قصير.']].map(function (x) {
        return '<div class="card flat"><h3>' + x[0] + '</h3><p class="muted">' + x[1] + '</p></div>';
      }).join('') + '</div>' +
      '<h2 style="margin-top:34px">القضية المتاحة الآن</h2>' + caseCard(cs) +
      '<div class="note" style="margin-top:22px"><b>بصراحة:</b> هذه نسخة أولية. المتاح قضية واحدة كاملة من الدرس الأول، وبقية الدروس تُضاف بعد وصول صفحاتها. التقدم يُحفظ في متصفحك فقط، ولا يوجد حساب حقيقي ولا قاعدة بيانات سحابية.</div>';
  }
  function caseCard(cs) {
    var pc = percent(cs);
    return '<div class="card"><div class="row spread"><div><div class="eyebrow">الوحدة ' + ar(cs.unit || '') + ' · ' + esc(cs.lessonTitle || '') + ' · ' + esc(cs.sourcePages || '') + '</div><h3 style="margin:.2em 0">' + esc(cs.title) + '</h3><p class="muted" style="margin:0">' + esc(cs.tagline || '') + '</p></div>' +
      '<div style="min-width:200px"><div class="row spread counter"><span>التقدم</span><span>' + ar(pc) + '٪</span></div><div class="bar"><i style="width:' + pc + '%"></i></div>' +
      '<div class="row" style="margin-top:10px"><a class="btn sm" href="#/case/' + esc(cs.id) + '">فتح الملف</a>' + (pc > 0 ? '<a class="btn sm gold" href="' + nextRoute(cs) + '">تابع</a>' : '') + '</div></div></div></div>';
  }

  function vRegister() {
    var st = S.student || {};
    return '<h1>تسجيل الطالب</h1><div class="note cyan">هذا تسجيل محلي: اسمك يُحفظ في متصفح هذا الجهاز فقط ليظهر في تقريرك. لا توجد كلمة مرور ولا حساب على خادم، ولن يراه أحد غيرك.</div>' +
      '<form class="card" style="margin-top:16px" data-form="register" novalidate>' +
      '<label class="f" for="rn">الاسم</label><input type="text" id="rn" name="name" value="' + esc(st.name || '') + '" maxlength="40" required placeholder="اسمك الأول">' +
      '<label class="f" for="rg">الصف</label><select id="rg" name="grade"><option>الصف الثاني الثانوي (تانية بكالوريا)</option></select>' +
      '<label class="f" for="rs">المدرسة (اختياري)</label><input type="text" id="rs" name="school" value="' + esc(st.school || '') + '" maxlength="60">' +
      '<div class="err" id="regErr" hidden>اكتب اسمك أولًا.</div>' +
      '<div class="row" style="margin-top:16px"><button class="btn gold" type="submit">' + (S.student ? 'حفظ التعديل' : 'ابدأ التحقيق') + '</button>' + (S.student ? '<a class="btn ghost" href="#/dashboard">رجوع</a>' : '') + '</div></form>';
  }

  function stats() {
    var cs = allCases(), solved = 0, best = 0, q = [], seen = 0;
    cs.forEach(function (c) {
      var p = prog(c.id);
      if (p.result) { solved++; best = Math.max(best, p.result.total); }
      if (p.quiz && p.quiz.done) q.push(Math.round(p.quiz.score / p.quiz.total * 100));
      seen += Object.keys(p.viewed).length;
    });
    return { solved: solved, best: best, quiz: q.length ? Math.round(q.reduce(function (a, b) { return a + b; }, 0) / q.length) : null, seen: seen };
  }
  function vDashboard() {
    var st = stats(), cs = allCases();
    return '<div class="row spread"><div><div class="eyebrow">لوحة الطالب</div><h1>أهلًا ' + esc(S.student ? S.student.name : 'أيها المحقق') + '</h1></div>' +
      (S.student ? '' : '<a class="btn gold" href="#/register">سجّل اسمك</a>') + '</div>' +
      '<div class="grid g4" style="margin:12px 0 22px">' +
      '<div class="card stat"><b>' + ar(st.solved) + '</b>قضايا محلولة</div>' +
      '<div class="card stat"><b>' + (st.solved ? ar(st.best) : '-') + '</b>أفضل تقييم</div>' +
      '<div class="card stat"><b>' + (st.quiz == null ? '-' : ar(st.quiz) + '٪') + '</b>متوسط الاختبارات</div>' +
      '<div class="card stat"><b>' + ar(st.seen) + '</b>أدلة فُحصت</div></div>' +
      '<h2>قضاياك</h2><div class="grid">' + cs.map(caseCard).join('') + '</div>' +
      '<div class="note" style="margin-top:18px">التقدم محفوظ على هذا الجهاز فقط. لو مسحت بيانات المتصفح أو غيّرت الجهاز، سيبدأ التقدم من الصفر. يمكنك تصدير نسخة من صفحة «ملفي».</div>';
  }

  function vLibrary() {
    return '<h1>مكتبة المواد الدراسية</h1><p class="muted">كل مادة تُضاف بعد قراءة ملف المنهج نفسه وبناء فهرسها.</p><div class="grid g2">' +
      window.CZ_SUBJECTS.map(function (s) {
        var lessons = 0, withCase = 0;
        s.units.forEach(function (u) { u.lessons.forEach(function (l) { lessons++; if (l.caseId && getCase(l.caseId)) withCase++; }); });
        return '<div class="card"><div class="row">' + icon(s.icon) + '<h3 style="margin:0">' + esc(s.title) + '</h3></div><p class="muted">' + esc(s.book) + '</p>' +
          '<div class="row"><span class="chip cyan">' + ar(s.units.length) + ' وحدات</span><span class="chip">' + ar(lessons) + ' دروس</span><span class="chip gold">' + ar(withCase) + ' قضية جاهزة</span></div>' +
          '<div style="margin-top:14px"><a class="btn" href="#/units/' + esc(s.id) + '">الوحدات والدروس</a></div></div>';
      }).join('') +
      '<div class="card locked"><div class="row">' + icon('lock') + '<h3 style="margin:0">مواد أخرى</h3></div><p class="muted">تُضاف عند وصول ملفات المناهج. لن أُنشئ محتوى لمادة لم تصل صفحاتها.</p><span class="badge-soon">قريبًا</span></div></div>';
  }
  function vUnits(id) {
    var s = window.CZ_SUBJECTS.filter(function (x) { return x.id === id; })[0] || window.CZ_SUBJECTS[0];
    return '<div class="muted"><a href="#/library">المكتبة</a> / ' + esc(s.title) + '</div><h1>' + esc(s.title) + '</h1><p class="muted">الفهرس مأخوذ من صفحة «محتوى الكتاب» المطبوعة.</p>' +
      s.units.map(function (u) {
        return '<div class="card" style="margin-bottom:16px"><div class="eyebrow">الوحدة ' + ar(u.n) + '</div><h3>' + esc(u.title) + '</h3><ul class="clean">' +
          u.lessons.map(function (l) {
            var cs = l.caseId && getCase(l.caseId);
            return '<li class="row spread"><span>' + ar(l.n) + '. ' + esc(l.title) + ' <span class="muted">· ' + pg(l.page) + '</span></span>' +
              (cs ? '<span class="row"><span class="chip ok">' + ar(percent(cs)) + '٪</span><a class="btn sm" href="#/case/' + esc(cs.id) + '">افتح القضية</a></span>' : '<span class="badge-soon">قيد الإعداد</span>') + '</li>';
          }).join('') + '</ul></div>';
      }).join('') +
      '<div class="note">القضايا الكبرى للوحدات (تجمع عدة دروس) تُبنى بعد اكتمال قضايا الدروس، لأنها تحتاج صفحات كل درس.</div>';
  }

  function needCase(id) { var c = getCase(id); return c || null; }
  function notFound() { return '<div class="card lock-box"><h2>لم نجد هذه القضية</h2><a class="btn" href="#/library">المكتبة</a></div>'; }

  function vCase(id) {
    var cs = needCase(id); if (!cs) return notFound();
    var p = prog(id); p.opened = true; saveState();
    return caseBar(cs, 'case') +
      '<div class="eyebrow">ملف القضية · ' + esc(cs.lessonTitle || '') + ' · ' + esc(cs.sourcePages || '') + '</div><h1>' + esc(cs.title) + '</h1>' +
      '<div class="card"><h3>المهمة</h3>' + (cs.brief || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
      '<div class="note"><b>السؤال المحوري:</b> ' + esc(cs.question) + '<div class="src">' + esc(cs.questionSource || '') + '</div></div></div>' +
      (cs.suspects && cs.suspects.length ? '<div class="card" style="margin-top:16px"><h3>التفسيرات المشتبه بها</h3><ul class="clean">' + cs.suspects.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>الهدف التعليمي</h3><ul class="clean">' + (cs.objectives || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><div class="src">' + esc(cs.objectivesSource || '') + '</div></div>' +
      '<div class="card"><h3>المفاهيم المطلوبة لحل القضية</h3><div class="row">' + (cs.concepts || []).map(function (t) { return '<span class="chip cyan">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<p class="muted" style="margin-top:12px">هذه أسماء المفاهيم فقط. تفسيرها ستكتشفه من الأدلة.</p></div></div>' +
      '<div class="row" style="margin-top:20px"><a class="btn gold" href="#/evidence/' + esc(id) + '">افتح غرفة الأدلة</a><a class="btn ghost" href="#/units/' + esc(cs.subjectId || 'history-national') + '">الدروس</a></div>';
  }

  function vEvidence(id) {
    var cs = needCase(id); if (!cs) return notFound();
    var p = prog(id), ev = cs.evidence || [];
    var kinds = {}; ev.forEach(function (e) { kinds[e.kind] = 1; });
    return caseBar(cs, 'evidence') + '<h1>غرفة الأدلة</h1><p class="muted">افتح كل دليل واقرأه. ثبّت (★) الأدلة التي تراها مهمة لتجدها بسرعة في الحل. فُحص ' + ar(Object.keys(p.viewed).length) + ' من ' + ar(ev.length) + '.</p>' +
      '<div class="grid g3">' + ev.map(function (e) {
        var snip = e.text || (e.list && e.list[0]) || (e.table && e.table.head.join(' · ')) || '';
        return '<article class="card ev ' + (p.viewed[e.id] ? 'viewed' : '') + '"><span class="id">' + esc(e.id) + '</span>' +
          '<div class="row"><span class="chip gold">' + esc(e.kind) + '</span></div><h3 style="margin:.2em 0">' + esc(e.title) + '</h3>' +
          '<div class="snip">' + esc(snip.slice(0, 120)) + '…</div>' +
          '<div class="row spread" style="margin-top:auto"><button class="btn sm" data-act="openev" data-id="' + esc(e.id) + '">' + (p.viewed[e.id] ? 'اقرأ مرة أخرى' : 'افتح الدليل') + '</button>' +
          '<button class="pin ' + (p.pinned[e.id] ? 'on' : '') + '" data-act="pin" data-id="' + esc(e.id) + '" aria-pressed="' + (!!p.pinned[e.id]) + '" aria-label="تثبيت الدليل ' + esc(e.id) + '">★</button></div></article>';
      }).join('') + '</div>' +
      '<div class="row" style="margin-top:20px"><a class="btn gold" href="#/investigate/' + esc(id) + '">ابدأ التحقيق</a><a class="btn ghost" href="#/case/' + esc(id) + '">ملف القضية</a></div>';
  }

  /* ---------- التحقيق ---------- */
  function initOrder(step) {
    var ids = step.items.map(function (i) { return i.id; });
    if (ids.length === 5) return [2, 4, 0, 3, 1].map(function (i) { return ids[i]; });
    return ids.slice().reverse();
  }
  function stepState(cs, step) {
    var p = prog(cs.id);
    if (!p.steps[step.id]) {
      p.steps[step.id] = { answers: {}, checks: 0, correct: 0, total: 0, firstCorrect: null, hints: 0, revealed: false, detail: {} };
      if (step.type === 'order') p.steps[step.id].answers.order = initOrder(step);
    }
    return p.steps[step.id];
  }
  function grade(step, a) {
    var d = {}, c = 0, t = 0;
    if (step.type === 'classify') {
      step.items.forEach(function (it) { var ok = a[it.id] === it.answer; d[it.id] = ok; t++; if (ok) c++; });
    } else if (step.type === 'order') {
      var ord = a.order || [];
      step.order.forEach(function (id, i) { var ok = ord[i] === id; d[id] = ok; t++; if (ok) c++; });
    } else if (step.type === 'verdict') {
      step.hypotheses.forEach(function (h) { var ok = (a.v || {})[h.id] === h.answer; d[h.id] = ok; t++; if (ok) c++; });
    }
    return { detail: d, correct: c, total: t };
  }
  function complete(step, a) {
    if (step.type === 'classify') return step.items.every(function (i) { return a[i.id]; });
    if (step.type === 'verdict') return step.hypotheses.every(function (h) { return a.v && a.v[h.id] && a.e && a.e[h.id] && a.e[h.id].length; });
    return true;
  }
  function refChips(cs, ref) {
    if (!ref) return '';
    return ref.split(',').map(function (r) { r = r.trim(); return r ? '<button class="chip cyan" data-act="openev" data-id="' + esc(r) + '">' + esc(r) + '</button>' : ''; }).join('');
  }
  function stepBody(cs, step, ss) {
    var a = ss.answers, checked = ss.checks > 0, h = '';
    h += '<p>' + esc(step.intro || '') + '</p>';
    if (step.type === 'classify') {
      step.items.forEach(function (it) {
        var dv = ss.detail[it.id], cls = checked && dv !== undefined ? (dv ? 'right' : 'wrong') : '';
        h += '<div class="item ' + cls + '"><div class="row spread"><span>' + esc(it.text) + '</span><span>' + refChips(cs, it.ref) + '</span></div><div class="opt" style="margin-top:8px">' +
          step.categories.map(function (c) { return '<button data-act="assign" data-step="' + step.id + '" data-item="' + it.id + '" data-val="' + esc(c) + '" class="' + (a[it.id] === c ? 'sel' : '') + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
          (checked && dv !== undefined ? (dv ? '<div class="fb ok">✓ صحيح. ' + esc(it.why) + '</div>' : '<div class="fb bad">✗ راجع الدليل المرتبط بهذا البند وأعد المحاولة.' + (ss.revealed ? ' <br>الجواب: ' + esc(it.answer) + '. ' + esc(it.why) : '') + '</div>') : '') + '</div>';
      });
    } else if (step.type === 'order') {
      var ord = a.order, byId = {}; step.items.forEach(function (i) { byId[i.id] = i; });
      ord.forEach(function (id, idx) {
        var it = byId[id], cls = checked ? (ss.detail[step.order[idx]] === undefined ? '' : (ord[idx] === step.order[idx] ? 'right' : 'wrong')) : '';
        h += '<div class="item order-row ' + cls + '"><span class="n">' + ar(idx + 1) + '</span><div class="t">' + esc(it.text) + ' ' + refChips(cs, it.ref) + '</div><div class="mv"><button data-act="move" data-step="' + step.id + '" data-idx="' + idx + '" data-dir="-1" aria-label="أعلى" ' + (idx === 0 ? 'disabled' : '') + '>▲</button><button data-act="move" data-step="' + step.id + '" data-idx="' + idx + '" data-dir="1" aria-label="أسفل" ' + (idx === ord.length - 1 ? 'disabled' : '') + '>▼</button></div></div>';
      });
      if (checked && Object.keys(ss.detail).length) h += '<div class="fb ' + (ss.correct === ss.total ? 'ok' : 'bad') + '">' + (ss.correct === ss.total ? '✓ الترتيب صحيح. ' + esc(step.why || '') : '✗ ' + ar(ss.correct) + ' من ' + ar(ss.total) + ' في مكانها الصحيح. عدّل الترتيب وأعد المحاولة.' + (ss.revealed ? '<br>' + esc(step.why || '') : '')) + '</div>';
    } else if (step.type === 'verdict') {
      var ev = cs.evidence || [];
      step.hypotheses.forEach(function (hy) {
        var dh = ss.detail[hy.id], cls = checked && dh !== undefined ? (dh ? 'right' : 'wrong') : '', vv = (a.v || {})[hy.id], ee = (a.e || {})[hy.id] || [];
        h += '<div class="item ' + cls + '"><p style="margin:0 0 8px"><b>' + esc(hy.text) + '</b></p><div class="opt">' +
          [['accept', 'أقبل الفرضية'], ['reject', 'أرفضها']].map(function (o) { return '<button data-act="verdict" data-step="' + step.id + '" data-h="' + hy.id + '" data-val="' + o[0] + '" class="' + (vv === o[0] ? 'sel' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
          '<div class="muted counter" style="margin:10px 0 4px">الأدلة التي بنيت عليها حكمك (واحد على الأقل):</div><div class="opt">' +
          ev.map(function (e) { return '<button data-act="vev" data-step="' + step.id + '" data-h="' + hy.id + '" data-val="' + esc(e.id) + '" class="' + (ee.indexOf(e.id) !== -1 ? 'sel' : '') + '" title="' + esc(e.title) + '" style="direction:ltr">' + esc(e.id) + '</button>'; }).join('') + '</div>' +
          (checked && dh !== undefined ? (dh ? '<div class="fb ok">✓ حكم صحيح. ' + esc(hy.why) + '</div>' : '<div class="fb bad">✗ أعد النظر في الأدلة.' + (ss.revealed ? '<br>' + esc(hy.why) : '') + '</div>') : '') + '</div>';
      });
    }
    return h;
  }
  function vInvestigate(id, stepId) {
    var cs = needCase(id); if (!cs) return notFound();
    var steps = cs.steps || [];
    if (!steps.length) return caseBar(cs, 'investigate') + '<div class="card lock-box"><h2>لا توجد مراحل تحقيق لهذه القضية بعد</h2><a class="btn" href="#/solve/' + esc(id) + '">انتقل إلى الحل</a></div>';
    var cur = steps.filter(function (s) { return s.id === stepId; })[0] || steps[0];
    var idx = steps.indexOf(cur), ss = stepState(cs, cur), p = prog(id);
    var allDone = steps.every(function (s) { return p.steps[s.id] && p.steps[s.id].checks > 0; });
    var done = ss.checks > 0 && ss.correct === ss.total;
    return caseBar(cs, 'investigate') + '<h1>غرفة التحقيق</h1>' +
      '<div class="stepper">' + steps.map(function (s, i) { var st = p.steps[s.id]; return '<button class="' + (s === cur ? 'on ' : '') + (st && st.checks && st.correct === st.total ? 'done' : '') + '" data-act="gostep" data-step="' + s.id + '">' + ar(i + 1) + '. ' + (st && st.checks && st.correct === st.total ? '✓' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="card"><h2>' + esc(cur.title) + '</h2>' + stepBody(cs, cur, ss) +
      '<div class="row" style="margin-top:14px"><button class="btn gold" data-act="check" data-step="' + cur.id + '">تحقق من إجابتي</button>' +
      '<button class="btn ghost" data-act="hint" data-step="' + cur.id + '">تلميح</button>' +
      (ss.checks >= 2 && !done && !ss.revealed ? '<button class="btn ghost" data-act="reveal" data-step="' + cur.id + '">اعرض الإجابات (سيُحتسب أداؤك الأول)</button>' : '') + '</div>' +
      '<div id="hintBox" class="note" style="margin-top:12px" ' + (ss.hints ? '' : 'hidden') + '>' + esc(cur.hint || '') + '</div>' +
      (ss.checks > 0 ? '<div class="note cyan" style="margin-top:12px">النتيجة الحالية: ' + ar(ss.correct) + ' من ' + ar(ss.total) + ' (المحاولة الأولى: ' + ar(ss.firstCorrect) + ').</div>' : '') +
      '</div><div class="row spread" style="margin-top:16px">' +
      (idx > 0 ? '<button class="btn ghost" data-act="gostep" data-step="' + steps[idx - 1].id + '">السابق</button>' : '<span></span>') +
      (idx < steps.length - 1 ? '<button class="btn" data-act="gostep" data-step="' + steps[idx + 1].id + '">المرحلة التالية</button>' : '<a class="btn gold ' + (allDone ? '' : 'disabled') + '" href="#/solve/' + esc(id) + '">انتقل إلى الحل</a>') + '</div>' +
      (!allDone && idx === steps.length - 1 ? '<div class="muted counter" style="margin-top:8px">يمكنك الانتقال إلى الحل، لكن يفضل إنهاء التحقق من كل المراحل ليُحتسب تحقيقك في التقييم.</div>' : '');
  }

  /* ---------- الحل والتقييم ---------- */
  function wc(s) { return (s || '').trim() ? (s || '').trim().split(/\s+/).length : 0; }
  function vSolve(id) {
    var cs = needCase(id); if (!cs) return notFound();
    var p = prog(id);
    if (p.result && !p.editing) return vResult(cs, p);
    var sv = cs.solve || {}, d = p.draft || p.solution || { conclusion: '', evidence: [], explain: '', apply: '' };
    var ev = cs.evidence || [];
    return caseBar(cs, 'solve') + '<h1>صفحة الحل النهائي</h1><p class="muted">اكتب بكلماتك. التقييم يقرأ جودة الاستنتاج والأدلة والربط والتفسير والتطبيق، لا الجواب النهائي وحده.</p>' +
      '<form class="card" data-form="solve" novalidate>' +
      '<label class="f" for="sc">١. استنتاجك</label><p class="muted" style="margin:0">' + esc(sv.conclusionPrompt || '') + '</p><textarea id="sc" name="conclusion">' + esc(d.conclusion) + '</textarea><div class="counter" id="cc">' + ar(wc(d.conclusion)) + ' كلمة (الحد الأدنى ' + ar(sv.minConclusionWords || 10) + ')</div>' +
      '<label class="f">٢. الأدلة التي اعتمدت عليها (اختر ' + ar(sv.minEvidence || 2) + ' على الأقل)</label><div class="checks">' + ev.map(function (e) {
        return '<label><input type="checkbox" name="ev" value="' + esc(e.id) + '" ' + ((d.evidence || []).indexOf(e.id) !== -1 ? 'checked' : '') + '><span><b style="direction:ltr;display:inline-block;color:var(--gold)">' + esc(e.id) + '</b> ' + esc(e.title) + '' + (p.pinned[e.id] ? ' ★' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<label class="f" for="sx">٣. لماذا اخترت هذه الأدلة؟ اشرح تفكيرك</label><p class="muted" style="margin:0">' + esc(sv.explainPrompt || '') + '</p><textarea id="sx" name="explain">' + esc(d.explain) + '</textarea><div class="counter" id="xc">' + ar(wc(d.explain)) + ' كلمة</div>' +
      '<label class="f" for="sa">٤. تطبيق في موقف جديد</label><p class="muted" style="margin:0">' + esc(sv.applyPrompt || '') + '</p><textarea id="sa" name="apply" style="min-height:90px">' + esc(d.apply) + '</textarea>' +
      '<div class="err" id="solveErr" hidden></div>' +
      '<div class="row" style="margin-top:16px"><button class="btn gold" type="submit">قدّم الحل واعرض التقييم</button><a class="btn ghost" href="#/evidence/' + esc(id) + '">أعد فتح الأدلة</a>' + (p.editing ? '<button type="button" class="btn ghost" data-act="canceledit">إلغاء</button>' : '') + '</div>' +
      '<div class="muted counter" style="margin-top:10px">مسودتك تُحفظ تلقائيًا في هذا المتصفح.</div></form>';
  }
  function ring(total) {
    var C = 2 * Math.PI * 90, off = C * (1 - total / 100);
    return '<div class="ring"><svg width="210" height="210" viewBox="0 0 210 210" aria-hidden="true"><circle cx="105" cy="105" r="90" fill="none" stroke="#0b1936" stroke-width="16"/><circle cx="105" cy="105" r="90" fill="none" stroke="url(#rg)" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/><defs><linearGradient id="rg"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#f5c451"/></linearGradient></defs></svg><div class="v"><div><b>' + ar(total) + '</b><div class="muted">من ١٠٠</div></div></div></div>';
  }
  function vResult(cs, p) {
    var r = p.result, id = cs.id;
    return caseBar(cs, 'solve') + '<h1>تقرير التحقيق</h1>' +
      '<div class="card"><div class="score-top">' + ring(r.total) + '<div><div class="eyebrow">تصنيفك</div><h2 style="margin:.1em 0">' + esc(r.level) + (S.student ? ' ' + esc(S.student.name) : '') + '</h2>' +
      '<p class="muted">تم التقييم بقواعد آلية تقرأ الكلمات المفتاحية ودقة مراحل التحقيق وأدلتك المختارة. ليس تقييم معلم، فاعتبره مؤشرًا للمراجعة.</p>' +
      (p.history.length > 1 ? '<div class="chip">محاولاتك: ' + p.history.map(function (h) { return ar(h.total); }).join(' ← ') + '</div>' : '') + '</div></div></div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h3>تفصيل الدرجات</h3>' + r.dims.map(function (d) {
        return '<div class="dim"><div class="h"><span>' + esc(d.label) + '</span><span>حصلت على ' + ar(d.score) + ' من ' + ar(d.max) + '</span></div><div class="bar"><i style="width:' + Math.round(d.score / d.max * 100) + '%"></i></div><div class="n">' + esc(d.note) + '</div></div>';
      }).join('') + '</div><div>' +
      '<div class="card"><h3>نقاط القوة</h3>' + (r.strengths.length ? '<ul class="clean">' + r.strengths.map(function (s) { return '<li class="ok-i">' + esc(s) + '</li>'; }).join('') + '</ul>' : '<p class="muted">لم تظهر نقاط قوة واضحة بعد. جرّب كتابة استنتاج أطول يذكر المفاهيم بأسمائها.</p>') + '</div>' +
      '<div class="card" style="margin-top:16px"><h3>أين تجد كل دليل في الكتاب</h3><ul class="clean">' + (cs.evidence || []).map(function (e) { return '<li><b style="direction:ltr;display:inline-block;color:var(--gold)">' + esc(e.id) + '</b> ' + esc(e.title) + ' <span class="src">(' + pg(e.page) + ')</span></li>'; }).join('') + '</ul></div>' +
      '<div class="card" style="margin-top:16px"><h3>مفاهيم تحتاج إلى مراجعة</h3>' + (r.review.length ? '<ul class="clean">' + r.review.map(function (x) { return '<li class="rev-i"><b>' + esc(x.concept) + '</b>' + (x.info ? ': ' + esc(x.info.text) + (x.info.page ? ' <span class="src">(ص ' + esc(x.info.page) + ')</span>' : '') : '') + '</li>'; }).join('') + '</ul>' : '<p class="muted">لا توجد مفاهيم تحتاج إلى مراجعة في هذه المحاولة.</p>') + '</div></div></div>' +
      '<div class="card" style="margin-top:16px"><h3>ما كتبته</h3><p><b>الاستنتاج:</b> ' + para(p.solution.conclusion) + '</p><p><b>الأدلة:</b> ' + (p.solution.evidence || []).map(function (e) { return '<span class="chip gold" style="direction:ltr">' + esc(e) + '</span>'; }).join(' ') + '</p><p><b>الشرح:</b> ' + para(p.solution.explain) + '</p><p><b>التطبيق:</b> ' + para(p.solution.apply) + '</p></div>' +
      '<div class="row" style="margin-top:18px"><a class="btn gold" href="#/learn/' + esc(id) + '">افتح صفحة الشرح</a><button class="btn ghost" data-act="editsol">عدّل الحل وأعد التقييم</button><a class="btn ghost" href="#/quiz/' + esc(id) + '">الاختبار</a></div>';
  }

  /* ---------- التعلم والاختبار ---------- */
  function lockBox(cs, active, what) {
    return caseBar(cs, active) + '<div class="card lock-box">' + icon('lock') + '<h2>' + what + ' يفتح بعد تسليم الحل</h2><p class="muted">الفكرة أن تحاول بنفسك أولًا، ثم ترى الشرح.</p><a class="btn gold" href="#/solve/' + esc(cs.id) + '">اذهب إلى الحل</a></div>';
  }
  function vLearn(id) {
    var cs = needCase(id); if (!cs) return notFound(); var p = prog(id);
    if (!p.result) return lockBox(cs, 'learn', 'الشرح');
    p.learned = true; saveState();
    var L = cs.learn || {};
    var h = caseBar(cs, 'learn') + '<h1>صفحة الشرح التعليمي</h1><p class="muted">' + esc(L.intro || '') + '</p>';
    (L.sections || []).forEach(function (s) {
      h += '<div class="card sect"><div class="row spread"><h2 style="margin:0">' + esc(s.h) + '</h2><span class="src">' + esc(s.page ? 'ص ' + s.page : '') + '</span></div>' +
        (s.p || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
        (s.items ? '<div class="kv">' + s.items.map(function (i) { return '<div><b>' + esc(i[0]) + '</b><br>' + esc(i[1]) + '</div>'; }).join('') + '</div>' : '') + '</div>';
    });
    if (L.rule) h += '<div class="rule sect"><h2 style="margin-top:0;color:var(--gold)">' + esc(L.rule.title) + '</h2><ul class="clean">' + L.rule.lines.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    if ((L.mistakes || []).length) h += '<div class="card sect"><h2>الأخطاء الشائعة</h2><p class="muted">مستنتجة من نص الكتاب نفسه.</p>' + L.mistakes.map(function (m) { return '<div class="mistake"><div class="w"><b>خطأ:</b> ' + esc(m.wrong) + '</div><div class="r"><b>الصواب:</b> ' + esc(m.right) + '</div></div>'; }).join('') + '</div>';
    if ((L.examples || []).length) h += '<div class="card sect"><h2>أمثلة تطبيقية جديدة</h2>' + L.examples.map(function (e, i) { return '<div class="item"><span class="chip gold">' + esc(e.tag) + '</span><p style="margin:.5em 0"><b>' + esc(e.q) + '</b></p><button class="btn sm ghost" data-act="toggleans" data-i="' + i + '">أظهر الإجابة</button><div class="fb ok" id="ans' + i + '" hidden>' + esc(e.a) + '</div></div>'; }).join('') + '</div>';
    return h + '<div class="row"><a class="btn gold" href="#/quiz/' + esc(id) + '">اختبر فهمك</a><a class="btn ghost" href="#/profile">ملفي</a></div>';
  }
  function vQuiz(id) {
    var cs = needCase(id); if (!cs) return notFound(); var p = prog(id);
    if (!p.result) return lockBox(cs, 'quiz', 'الاختبار');
    var Q = cs.quiz || [];
    if (!Q.length) return caseBar(cs, 'quiz') + '<div class="card lock-box"><h2>لا يوجد اختبار لهذه القضية بعد</h2></div>';
    var qz = p.quiz || { answers: [], done: false }, done = qz.done;
    return caseBar(cs, 'quiz') + '<h1>اختبار قصير</h1><p class="muted">لقياس الفهم بعد الشرح. كل سؤال مرتبط بصفحة من الكتاب.</p>' +
      (done ? '<div class="card" style="margin-bottom:16px"><div class="row spread"><h2 style="margin:0">نتيجتك: ' + ar(qz.score) + ' من ' + ar(Q.length) + '</h2><button class="btn ghost" data-act="retake">أعد الاختبار</button></div></div>' : '') +
      Q.map(function (q, i) {
        var a = qz.answers[i];
        return '<div class="item ' + (done ? (a === q.answer ? 'right' : 'wrong') : '') + '"><p style="margin:0 0 8px"><b>' + ar(i + 1) + '. ' + esc(q.q) + '</b></p><div class="opt">' + q.options.map(function (o, k) {
          return '<button data-act="qans" data-q="' + i + '" data-v="' + k + '" class="' + (a === k ? 'sel' : '') + '" ' + (done ? 'disabled' : '') + '>' + esc(o) + '</button>';
        }).join('') + '</div>' + (done ? '<div class="fb ' + (a === q.answer ? 'ok' : 'bad') + '">' + (a === q.answer ? '✓ صحيح. ' : '✗ الصحيح: ' + esc(q.options[q.answer]) + '. ') + esc(q.why) + '</div>' : '') + '</div>';
      }).join('') +
      (done ? '' : '<div class="err" id="quizErr" hidden>أجب عن كل الأسئلة أولًا.</div><button class="btn gold" data-act="submitquiz">تسليم الاختبار</button>');
  }

  /* ---------- الملف الشخصي ---------- */
  function vProfile() {
    var st = stats(), cs = allCases();
    var rows = [];
    cs.forEach(function (c) { prog(c.id).history.forEach(function (h) { rows.push({ c: c, h: h }); }); });
    rows.sort(function (a, b) { return b.h.ts - a.h.ts; });
    return '<h1>ملف الطالب وسجل التقدم</h1>' +
      '<div class="card"><div class="row spread"><div class="row">' + icon('user') + '<div><h3 style="margin:0">' + esc(S.student ? S.student.name : 'غير مسجل') + '</h3><div class="muted">' + esc(S.student ? (S.student.grade + (S.student.school ? ' · ' + S.student.school : '')) : 'لم تسجل اسمك بعد') + '</div></div></div><a class="btn sm" href="#/register">' + (S.student ? 'تعديل' : 'سجّل اسمك') + '</a></div>' +
      '<div class="note" style="margin-top:12px">هذا الملف محفوظ في LocalStorage داخل متصفح هذا الجهاز فقط. لا يوجد حساب سحابي، ولا يُرسل شيء إلى أي خادم.</div></div>' +
      '<div class="grid g4" style="margin:16px 0"><div class="card stat"><b>' + ar(st.solved) + '</b>قضايا محلولة</div><div class="card stat"><b>' + (st.solved ? ar(st.best) : '-') + '</b>أفضل تقييم</div><div class="card stat"><b>' + (st.quiz == null ? '-' : ar(st.quiz) + '٪') + '</b>متوسط الاختبارات</div><div class="card stat"><b>' + ar(st.seen) + '</b>أدلة فُحصت</div></div>' +
      '<div class="card"><h3>سجل المحاولات</h3>' + (rows.length ? '<table class="tbl"><thead><tr><th>القضية</th><th>التاريخ</th><th>الدرجة</th><th>التصنيف</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r.c.title) + '</td><td>' + esc(new Date(r.h.ts).toLocaleString('ar-EG')) + '</td><td>' + ar(r.h.total) + '</td><td>' + esc(r.h.level) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">لا توجد محاولات بعد. ابدأ من <a href="#/dashboard">لوحتك</a>.</p>') + '</div>' +
      '<div class="card" style="margin-top:16px"><h3>بياناتك</h3><div class="row"><button class="btn ghost" data-act="export">تصدير نسخة (JSON)</button><button class="btn danger" data-act="reset">مسح كل تقدمي</button></div></div>';
  }

  /* ---------- الإدارة ---------- */
  var ADM = null;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function newCase() {
    var t = Date.now().toString(36);
    return { id: 'custom-' + t, subjectId: 'history-national', unit: 1, lesson: 1, lessonTitle: '', sourcePages: '', title: 'قضية جديدة', tagline: '', question: '', questionSource: '', brief: [''], suspects: [], objectives: [], concepts: [],
      evidence: [{ id: 'E1', kind: 'نص', title: 'الدليل الأول', page: 1, rel: 'key', text: '', quote: true }],
      steps: [], solve: { conclusionPrompt: 'اكتب استنتاجك.', explainPrompt: 'اشرح كيف وصلت إليه.', applyPrompt: 'طبّق المفهوم على موقف جديد.', minConclusionWords: 10, minEvidence: 2 },
      rubric: { pillars: [], integration: [], connectors: ['لان', 'بسبب', 'نتيجه', 'وبالتالي', 'لذلك'], keyEvidence: ['E1'], apply: { sovereignty: [], effect: [] }, reviewMap: {} },
      learn: { intro: '', sections: [], rule: { title: 'القاعدة المستنتجة', lines: [] }, mistakes: [], examples: [] }, quiz: [] };
  }
  function advanced(c) { return JSON.stringify({ steps: c.steps || [], solve: c.solve || {}, rubric: c.rubric || {}, learn: c.learn || {}, quiz: c.quiz || [] }, null, 2); }
  function vAdmin(sub) {
    if (sub === 'edit' && ADM) return vAdminEdit();
    var cs = allCases();
    return '<div class="eyebrow">لوحة المسؤول</div><h1>إدارة القضايا</h1>' +
      '<div class="note bad">هذه الصفحة بلا حماية بكلمة مرور لأن النسخة الأولية بلا خادم. أي تعديل يُحفظ في هذا المتصفح فقط. لنشر قضية للجميع تُضاف إلى ملف <code>data/cases.js</code> في المشروع.</div>' +
      '<div class="row" style="margin:16px 0"><button class="btn gold" data-act="admnew">+ قضية جديدة</button><button class="btn ghost" data-act="admexport">تصدير القضايا (JSON)</button><label class="btn ghost" style="cursor:pointer">استيراد قضايا<input type="file" id="admImport" accept="application/json" hidden></label></div>' +
      '<div class="grid">' + cs.map(function (c) {
        var mod = c.builtin && CUSTOM.overrides[c.id];
        return '<div class="card admin-case"><div><h3 style="margin:0">' + esc(c.title) + '</h3><div class="muted">' + esc(c.id) + ' · ' + ar((c.evidence || []).length) + ' أدلة · ' + ar((c.steps || []).length) + ' مراحل تحقيق ' + (c.builtin ? '<span class="chip">أساسية</span>' : '<span class="chip cyan">مضافة</span>') + (mod ? ' <span class="chip gold">معدّلة محليًا</span>' : '') + '</div></div>' +
          '<div class="row"><a class="btn sm ghost" href="#/case/' + esc(c.id) + '">عرض</a><button class="btn sm" data-act="admedit" data-id="' + esc(c.id) + '">تعديل</button>' +
          (mod ? '<button class="btn sm ghost" data-act="admrestore" data-id="' + esc(c.id) + '">استعادة الأصل</button>' : '') +
          (!c.builtin ? '<button class="btn sm danger" data-act="admdel" data-id="' + esc(c.id) + '">حذف</button>' : '') + '</div></div>';
      }).join('') + '</div>';
  }
  function vAdminEdit() {
    var c = ADM.draft;
    function inp(name, label, val) { return '<label class="f">' + label + '</label><input type="text" data-f="' + name + '" value="' + esc(val == null ? '' : val) + '">'; }
    function ta(name, label, val, min) { return '<label class="f">' + label + '</label><textarea data-f="' + name + '" style="min-height:' + (min || 80) + 'px">' + esc(val) + '</textarea>'; }
    return '<div class="muted"><a href="#/admin">الإدارة</a> / ' + (ADM.isNew ? 'قضية جديدة' : 'تعديل') + '</div><h1>' + (ADM.isNew ? 'قضية جديدة' : 'تعديل: ' + esc(c.title)) + '</h1>' +
      '<form data-form="admin" novalidate><div class="card"><h2>بيانات القضية</h2>' +
      inp('title', 'العنوان', c.title) + inp('tagline', 'العبارة التعريفية', c.tagline) + inp('lessonTitle', 'عنوان الدرس', c.lessonTitle) + inp('sourcePages', 'صفحات المصدر (مثال: ص ٩ إلى ص ٢٠)', c.sourcePages) +
      inp('question', 'السؤال المحوري', c.question) + inp('questionSource', 'مصدر السؤال', c.questionSource) +
      ta('brief', 'وصف المشكلة (فقرة في كل سطر)', (c.brief || []).join('\n'), 100) + ta('objectives', 'الأهداف التعليمية (هدف في كل سطر)', (c.objectives || []).join('\n'), 100) + inp('concepts', 'المفاهيم المطلوبة (افصل بينها بفاصلة)', (c.concepts || []).join('، ')) + '</div>' +
      '<div class="card" style="margin-top:16px"><div class="row spread"><h2 style="margin:0">الأدلة (' + ar((c.evidence || []).length) + ')</h2><button type="button" class="btn sm" data-act="admaddev">+ دليل</button></div><p class="muted">كل دليل يجب أن يحمل رقم صفحته في المصدر. الجداول والقوائم الموجودة في الأدلة الأساسية تبقى كما هي.</p>' +
      (c.evidence || []).map(function (e, i) {
        return '<details class="ev-edit" ' + (ADM.open === i ? 'open' : '') + ' data-ev="' + i + '"><summary>' + esc(e.id) + ' · ' + esc(e.title) + '</summary><div class="in">' +
          '<label class="f">المعرّف</label><input type="text" data-e="id" value="' + esc(e.id) + '">' +
          '<label class="f">النوع</label><input type="text" data-e="kind" value="' + esc(e.kind) + '">' +
          '<label class="f">العنوان</label><input type="text" data-e="title" value="' + esc(e.title) + '">' +
          '<label class="f">رقم الصفحة</label><input type="number" data-e="page" value="' + esc(e.page) + '">' +
          '<label class="f">الأهمية في التقييم</label><select data-e="rel"><option value="key" ' + (e.rel === 'key' ? 'selected' : '') + '>محوري</option><option value="support" ' + (e.rel === 'support' ? 'selected' : '') + '>داعم</option></select>' +
          '<label class="f">النص</label><textarea data-e="text">' + esc(e.text || '') + '</textarea>' +
          '<label class="f">ملاحظة للطالب (اختياري)</label><input type="text" data-e="note" value="' + esc(e.note || '') + '">' +
          '<label class="f"><input type="checkbox" data-e="quote" ' + (e.quote ? 'checked' : '') + ' style="width:auto"> نص منقول حرفيًا من الكتاب</label>' +
          '<button type="button" class="btn sm danger" data-act="admdelev" data-i="' + i + '">حذف الدليل</button></div></details>';
      }).join('') + '</div>' +
      '<div class="card" style="margin-top:16px"><h2>متقدم: مراحل التحقيق والتقييم والشرح والاختبار (JSON)</h2><p class="muted">أنواع المراحل المدعومة: classify وorder وverdict. انظر القضية الأساسية كمثال، فهي مكتوبة بالبنية نفسها. تُفحص البنية عند الحفظ.</p><textarea class="code" data-f="advanced">' + esc(ADM.adv) + '</textarea></div>' +
      '<div class="err" id="admErr" hidden></div><div class="row" style="margin-top:16px"><button class="btn gold" type="submit">حفظ القضية</button><a class="btn ghost" href="#/admin">إلغاء</a></div></form>';
  }
  function syncAdmin() {
    if (!ADM) return;
    var f = document.querySelector('form[data-form="admin"]'); if (!f) return;
    var c = ADM.draft;
    function val(n) { var el = f.querySelector('[data-f="' + n + '"]'); return el ? el.value : ''; }
    c.title = val('title').trim(); c.tagline = val('tagline'); c.lessonTitle = val('lessonTitle'); c.sourcePages = val('sourcePages'); c.question = val('question'); c.questionSource = val('questionSource');
    c.brief = val('brief').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    c.objectives = val('objectives').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    c.concepts = val('concepts').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    ADM.adv = val('advanced');
    f.querySelectorAll('details[data-ev]').forEach(function (d) {
      var i = +d.getAttribute('data-ev'), e = c.evidence[i]; if (!e) return;
      d.querySelectorAll('[data-e]').forEach(function (el) {
        var k = el.getAttribute('data-e');
        if (k === 'quote') e.quote = el.checked; else if (k === 'page') e.page = +el.value || 0; else e[k] = el.value;
      });
    });
  }
  function validateCase(c) {
    var errs = [];
    if (!c.title) errs.push('العنوان مطلوب.');
    if (!c.question) errs.push('السؤال المحوري مطلوب.');
    if (!c.evidence || !c.evidence.length) errs.push('أضف دليلًا واحدًا على الأقل.');
    var ids = {};
    (c.evidence || []).forEach(function (e) {
      if (!e.id) errs.push('دليل بلا معرّف.'); else if (ids[e.id]) errs.push('معرّف مكرر: ' + e.id); ids[e.id] = 1;
      if (!e.title) errs.push('دليل بلا عنوان: ' + e.id);
      if (!e.page) errs.push('الدليل ' + e.id + ' بلا رقم صفحة. كل دليل يحتاج مصدرًا.');
      if (!e.text && !e.list && !e.table) errs.push('الدليل ' + e.id + ' بلا نص.');
    });
    ((c.rubric || {}).keyEvidence || []).forEach(function (k) { if (!ids[k]) errs.push('الدليل المحوري ' + k + ' غير موجود في الأدلة.'); });
    (c.steps || []).forEach(function (s, i) {
      if (['classify', 'order', 'verdict'].indexOf(s.type) === -1) errs.push('المرحلة ' + (i + 1) + ': نوع غير مدعوم.');
      if (!s.id) errs.push('المرحلة ' + (i + 1) + ' بلا id.');
      if (s.type === 'classify') (s.items || []).forEach(function (it) { if ((s.categories || []).indexOf(it.answer) === -1) errs.push('المرحلة ' + (i + 1) + ': إجابة خارج التصنيفات (' + it.id + ').'); });
      if (s.type === 'order' && (!s.order || s.order.length !== (s.items || []).length)) errs.push('المرحلة ' + (i + 1) + ': ترتيب غير مطابق للعناصر.');
      if (s.type === 'verdict' && !(s.hypotheses || []).length) errs.push('المرحلة ' + (i + 1) + ': لا فرضيات.');
    });
    (c.quiz || []).forEach(function (q, i) { if (!q.options || typeof q.answer !== 'number' || q.answer >= q.options.length) errs.push('سؤال الاختبار ' + (i + 1) + ' غير صالح.'); });
    return errs;
  }

  /* ---------- التوجيه ---------- */
  var routes = {
    '': vHome, register: vRegister, dashboard: vDashboard, library: vLibrary, units: vUnits, 'case': vCase, evidence: vEvidence,
    investigate: vInvestigate, solve: vSolve, learn: vLearn, quiz: vQuiz, profile: vProfile, admin: vAdmin
  };
  var navMap = { '': 'home', register: 'dashboard', dashboard: 'dashboard', library: 'library', units: 'library', 'case': 'library', evidence: 'library', investigate: 'library', solve: 'library', learn: 'library', quiz: 'library', profile: 'profile', admin: 'admin' };
  function render() {
    closeDrawer();
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var name = parts[0] || '', fn = routes[name] || vHome;
    var html;
    try { html = fn(parts[1], parts[2]); } catch (e) { console.error(e); html = '<div class="card lock-box"><h2>حدث خطأ غير متوقع</h2><p class="muted">' + esc(e.message) + '</p><a class="btn" href="#/">الرئيسية</a></div>'; }
    $app.innerHTML = '<div class="view">' + html + '</div>';
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === (navMap[name] || 'home')); });
    document.getElementById('nav').classList.remove('open');
    document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
    var t = { '': 'CASE ZERO', register: 'تسجيل الطالب', dashboard: 'لوحتي', library: 'المكتبة', units: 'الوحدات والدروس', 'case': 'ملف القضية', evidence: 'غرفة الأدلة', investigate: 'غرفة التحقيق', solve: 'الحل', learn: 'الشرح', quiz: 'الاختبار', profile: 'ملفي', admin: 'الإدارة' }[name] || 'CASE ZERO';
    document.title = t + ' | CASE ZERO';
    window.scrollTo(0, 0);
    if (name === 'admin' && parts[1] !== 'edit') ADM = null;
    var imp = document.getElementById('admImport');
    if (imp) imp.addEventListener('change', importCases);
  }
  window.addEventListener('hashchange', render);

  /* ---------- الأحداث ---------- */
  function download(name, obj) {
    var b = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function importCases(ev) {
    var f = ev.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var data = JSON.parse(r.result); if (!Array.isArray(data)) data = [data];
        var n = 0;
        data.forEach(function (c) {
          var errs = validateCase(c); if (errs.length) throw new Error(errs[0]);
          var ix = -1; CUSTOM.added.forEach(function (x, i) { if (x.id === c.id) ix = i; });
          if (window.CZ_BUILTIN_CASES.some(function (b) { return b.id === c.id; })) CUSTOM.overrides[c.id] = c; else if (ix >= 0) CUSTOM.added[ix] = c; else CUSTOM.added.push(c);
          n++;
        });
        saveCustom(); toast('تم استيراد ' + ar(n) + ' قضية'); render();
      } catch (e) { toast('ملف غير صالح: ' + e.message); }
    };
    r.readAsText(f);
  }
  function stepDef(btn) { var cs = getCase(location.hash.split('/')[2]); if (!cs) return {}; var id = btn.getAttribute('data-step'); return { cs: cs, step: (cs.steps || []).filter(function (s) { return s.id === id; })[0] }; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); 
    if (e.target.id === 'drawerBack') { closeDrawer(); return; }
    if (e.target.closest('#menuBtn')) { var n = document.getElementById('nav'); var o = n.classList.toggle('open'); document.getElementById('menuBtn').setAttribute('aria-expanded', String(o)); return; }
    if (!b) return;
    var act = b.getAttribute('data-act'), caseId = location.hash.split('/')[2];
    if (act === 'closedrawer') return closeDrawer();
    if (act === 'openev') return openEvidence(caseId, b.getAttribute('data-id'));
    if (act === 'pin') { var p = prog(caseId), k = b.getAttribute('data-id'); if (p.pinned[k]) delete p.pinned[k]; else p.pinned[k] = true; saveState(); b.classList.toggle('on'); b.setAttribute('aria-pressed', String(!!p.pinned[k])); return; }
    if (act === 'toggleans') { var el = document.getElementById('ans' + b.getAttribute('data-i')); el.hidden = !el.hidden; b.textContent = el.hidden ? 'أظهر الإجابة' : 'أخفِ الإجابة'; return; }
    /* التحقيق */
    if (['assign', 'move', 'verdict', 'vev', 'check', 'hint', 'reveal', 'gostep'].indexOf(act) !== -1) {
      var d = stepDef(b), cs = d.cs, step = d.step; if (!step) return;
      var ss = stepState(cs, step), a = ss.answers, h = '#/investigate/' + cs.id;
      if (act === 'gostep') { go(h + '/' + step.id); return; }
      if (act === 'assign') { a[b.getAttribute('data-item')] = b.getAttribute('data-val'); delete ss.detail[b.getAttribute('data-item')]; refreshStep(cs, step); return; }
      if (act === 'move') { var i = +b.getAttribute('data-idx'), dir = +b.getAttribute('data-dir'), o = a.order, j = i + dir; if (j < 0 || j >= o.length) return; var t = o[i]; o[i] = o[j]; o[j] = t; ss.detail = {}; refreshStep(cs, step); return; }
      if (act === 'verdict') { a.v = a.v || {}; a.v[b.getAttribute('data-h')] = b.getAttribute('data-val'); delete ss.detail[b.getAttribute('data-h')]; refreshStep(cs, step); return; }
      if (act === 'vev') { a.e = a.e || {}; var hh = b.getAttribute('data-h'), v = b.getAttribute('data-val'); a.e[hh] = a.e[hh] || []; var ix = a.e[hh].indexOf(v); if (ix === -1) a.e[hh].push(v); else a.e[hh].splice(ix, 1); delete ss.detail[hh]; refreshStep(cs, step); return; }
      if (act === 'hint') { ss.hints++; saveState(); var hb = document.getElementById('hintBox'); hb.hidden = false; hb.textContent = step.hint || 'راجع الأدلة المذكورة.'; return; }
      if (act === 'reveal') { ss.revealed = true; ss.correct = ss.firstCorrect; refreshStep(cs, step); return; }
      if (act === 'check') {
        if (!complete(step, a)) { toast(step.type === 'verdict' ? 'احكم على كل فرضية واختر دليلًا واحدًا على الأقل لكل حكم' : 'أجب عن كل البنود أولًا'); return; }
        var g = grade(step, a); ss.checks++; ss.detail = g.detail; ss.total = g.total;
        if (ss.firstCorrect === null) { ss.firstCorrect = g.correct; ss.correct = g.correct; }
        else if (!ss.revealed) ss.correct = g.correct;
        refreshStep(cs, step); toast(g.correct === g.total ? 'أحسنت، كل البنود صحيحة' : ar(g.correct) + ' من ' + ar(g.total) + ' صحيحة');
        return;
      }
    }
    if (act === 'qans') { var cs2 = getCase(caseId), p2 = prog(caseId); p2.quiz = p2.quiz || { answers: [], done: false }; if (p2.quiz.done) return; p2.quiz.answers[+b.getAttribute('data-q')] = +b.getAttribute('data-v'); saveState(); b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); return; }
    if (act === 'submitquiz') {
      var cq = getCase(caseId), pq = prog(caseId), Q = cq.quiz || [];
      pq.quiz = pq.quiz || { answers: [], done: false };
      for (var qi = 0; qi < Q.length; qi++) { if (pq.quiz.answers[qi] === undefined || pq.quiz.answers[qi] === null) { document.getElementById('quizErr').hidden = false; return; } }
      pq.quiz.score = Q.filter(function (q, i) { return pq.quiz.answers[i] === q.answer; }).length; pq.quiz.total = Q.length; pq.quiz.done = true; saveState(); render(); return;
    }
    if (act === 'retake') { prog(caseId).quiz = { answers: [], done: false }; saveState(); render(); return; }
    if (act === 'editsol') { var pe = prog(caseId); pe.editing = true; pe.draft = clone(pe.solution); saveState(); render(); return; }
    if (act === 'canceledit') { var pc = prog(caseId); pc.editing = false; saveState(); render(); return; }
    if (act === 'export') return download('casezero-progress.json', { student: S.student, cases: S.cases });
    if (act === 'reset') { if (confirm('سيُمسح كل تقدمك وتسجيلك من هذا المتصفح. متأكد؟')) { S = { student: null, cases: {} }; saveState(); toast('تم مسح التقدم'); go('#/'); } return; }
    /* الإدارة */
    if (act === 'admnew') { var nc = newCase(); ADM = { draft: nc, isNew: true, adv: advanced(nc), open: 0 }; go('#/admin/edit'); return; }
    if (act === 'admedit') { var oc = clone(getCase(b.getAttribute('data-id'))); ADM = { draft: oc, isNew: false, adv: advanced(oc), open: -1 }; go('#/admin/edit'); return; }
    if (act === 'admaddev') { syncAdmin(); var ev = ADM.draft.evidence, n = ev.length + 1; while (ev.some(function (x) { return x.id === 'E' + n; })) n++; ev.push({ id: 'E' + n, kind: 'نص', title: 'دليل جديد', page: 1, rel: 'support', text: '', quote: true }); ADM.open = ev.length - 1; render(); return; }
    if (act === 'admdelev') { syncAdmin(); ADM.draft.evidence.splice(+b.getAttribute('data-i'), 1); ADM.open = -1; render(); return; }
    if (act === 'admdel') { if (confirm('حذف هذه القضية من هذا المتصفح؟')) { var did = b.getAttribute('data-id'); CUSTOM.added = CUSTOM.added.filter(function (c) { return c.id !== did; }); delete S.cases[did]; saveCustom(); saveState(); toast('تم الحذف'); render(); } return; }
    if (act === 'admrestore') { delete CUSTOM.overrides[b.getAttribute('data-id')]; saveCustom(); toast('تمت استعادة النسخة الأصلية'); render(); return; }
    if (act === 'admexport') return download('casezero-cases.json', allCases());
  });
  function refreshStep(cs, step) { saveState(); var sc = window.scrollY; render(); window.scrollTo(0, sc); }

  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.form || t.form.getAttribute('data-form') !== 'solve') return;
    var f = t.form, id = location.hash.split('/')[2], p = prog(id);
    p.draft = { conclusion: f.conclusion.value, explain: f.explain.value, apply: f.apply.value, evidence: Array.prototype.map.call(f.querySelectorAll('input[name=ev]:checked'), function (x) { return x.value; }) };
    saveState();
    var cc = document.getElementById('cc'), xc = document.getElementById('xc'), cs = getCase(id), mn = (cs.solve || {}).minConclusionWords || 10;
    if (cc) cc.textContent = ar(wc(f.conclusion.value)) + ' كلمة (الحد الأدنى ' + ar(mn) + ')';
    if (xc) xc.textContent = ar(wc(f.explain.value)) + ' كلمة';
  });

  document.addEventListener('submit', function (e) {
    var f = e.target, kind = f.getAttribute('data-form'); if (!kind) return;
    e.preventDefault();
    if (kind === 'register') {
      var name = f.name.value.trim();
      if (!name) { document.getElementById('regErr').hidden = false; f.name.focus(); return; }
      S.student = { name: name, grade: f.grade.value, school: f.school.value.trim(), since: (S.student && S.student.since) || Date.now() };
      saveState(); toast('تم الحفظ على هذا الجهاز'); go('#/dashboard'); return;
    }
    if (kind === 'solve') {
      var id = location.hash.split('/')[2], cs = getCase(id), p = prog(id), sv = cs.solve || {};
      var sol = { conclusion: f.conclusion.value.trim(), explain: f.explain.value.trim(), apply: f.apply.value.trim(), evidence: Array.prototype.map.call(f.querySelectorAll('input[name=ev]:checked'), function (x) { return x.value; }) };
      var er = document.getElementById('solveErr'), msg = '';
      if (wc(sol.conclusion) < (sv.minConclusionWords || 10)) msg = 'اكتب استنتاجًا لا يقل عن ' + ar(sv.minConclusionWords || 10) + ' كلمة.';
      else if (sol.evidence.length < (sv.minEvidence || 2)) msg = 'اختر ' + ar(sv.minEvidence || 2) + ' أدلة على الأقل.';
      else if (wc(sol.explain) < 5) msg = 'اشرح لماذا اخترت هذه الأدلة (٥ كلمات على الأقل).';
      if (msg) { er.textContent = msg; er.hidden = false; return; }
      var sp = {}; Object.keys(p.steps).forEach(function (k) { var s = p.steps[k]; sp[k] = { correct: s.revealed ? (s.firstCorrect || 0) : s.correct, total: s.total }; });
      var res = window.CZScore.evaluate(cs, sol, sp);
      p.solution = sol; p.result = res; p.editing = false; p.draft = null; p.history.push({ ts: res.ts, total: res.total, level: res.level });
      saveState(); render(); toast('تم تقييم حلك'); return;
    }
    if (kind === 'admin') {
      syncAdmin();
      var c = ADM.draft, errBox = document.getElementById('admErr');
      try {
        var adv = JSON.parse(ADM.adv);
        c.steps = adv.steps || []; c.solve = adv.solve || {}; c.rubric = adv.rubric || {}; c.learn = adv.learn || {}; c.quiz = adv.quiz || [];
      } catch (ex) { errBox.textContent = 'JSON غير صالح في القسم المتقدم: ' + ex.message; errBox.hidden = false; return; }
      var errs = validateCase(c);
      if (errs.length) { errBox.innerHTML = errs.slice(0, 6).map(esc).join('<br>'); errBox.hidden = false; return; }
      if (c.builtin) CUSTOM.overrides[c.id] = c;
      else { var ix = -1; CUSTOM.added.forEach(function (x, i) { if (x.id === c.id) ix = i; }); if (ix >= 0) CUSTOM.added[ix] = c; else CUSTOM.added.push(c); }
      saveCustom(); toast('تم حفظ القضية في هذا المتصفح'); ADM = null; go('#/admin');
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  render();
})();
