/* Quality (voize-internal, reached from the demo menu). Three questions:
   1 · Is the agent good?  — agent versions with golden-set results and metrics, coverage, live monitoring
   2 · Did the latest version break anything? — cases that passed before and fail now (regression), by severity
   3 · Test cases — the admin creates, edits, duplicates and deletes golden and regression cases; feedback becomes cases
   State is kept in the browser (Store key "qual2"); Reset demo clears it. Shown in English. */
(function () {
  'use strict';
  var S = window.Store, D = window.DATA, Q = D.quality, I = window.I18N, view = null, tab = 'good', running = false;
  var LATEST = Q.versions[Q.versions.length - 1].id, PREV = Q.versions[Q.versions.length - 2].id;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tip(text) { return ' tabindex="0" data-tip="' + esc(text) + '"'; }
  function info(text) { return '<span class="info"' + tip(text) + ' role="note" aria-label="' + esc(text) + '">i</span>'; }
  function st() {
    var s = S.get('qual2', null);
    if (!s) s = { cases: JSON.parse(JSON.stringify(Q.cases)), fb: {}, sel: LATEST, f: {}, seqG: 10, seqR: 400 };
    s.f = s.f || {}; s.fb = s.fb || {};
    return s;
  }
  function save(s) { S.set('qual2', s); }
  function sevBadge(id) { var x = Q.severities.filter(function (v) { return v.id === id; })[0] || Q.severities[2]; return '<span class="sev-b sev-' + x.id + '"' + tip(x.tip) + '>' + esc(x.label) + '</span>'; }
  function res(c, v) { return c.results && c.results[v]; }
  function mark(r) { return !r ? '<span class="muted">not run</span>' : r.pass ? '<span class="su-ok">✓ pass</span>' : '<span class="su-no">✕ fail</span>'; }
  function ruleName(id) { var r = D.rules.filter(function (x) { return x.id === id; })[0]; return r ? I.pick(r.name, 'en') : ''; }

  /* ── 1 · Is the agent good? ── */
  function good(s) {
    var golden = s.cases.filter(function (c) { return c.set === 'golden' && c.status === 'approved'; });
    var score = function (v) { var ran = golden.filter(function (c) { return res(c, v); }); return [ran.filter(function (c) { return res(c, v).pass; }).length, ran.length]; };
    var h = '<section class="panel"><h2>Agent versions ' + info('Each version is run on the golden set: real, de-identified situations with the answer care experts expect. Same data, pinned versions: same input, same output.') + '</h2>' +
      '<table class="su-t q-ver-t"><thead><tr><th></th><th>Version</th><th>What changed</th><th>Golden set ' + info('Approved golden cases the version answered as expected.') + '</th><th>Safety recall ' + info('Share of safety-critical items found. Must never drop.') + '</th><th>Precision ' + info('Share of flags experts agree with.') + '</th><th>Groundedness ' + info('Share of claims backed by a source note. Must be 100 %.') + '</th></tr></thead><tbody>' +
      Q.versions.slice().reverse().map(function (v) {
        var sc = score(v.id), on = s.sel === v.id;
        return '<tr class="' + (on ? 'q-sel' : '') + '"><td><input type="radio" name="qver" data-qsel="' + v.id + '"' + (on ? ' checked' : '') + ' aria-label="Show ' + v.id + '"></td>' +
          '<td><b>' + esc(v.id) + '</b>' + (v.id === LATEST ? ' <span class="badge layer">latest</span>' : '') + '<div class="muted small">' + esc(v.date) + '</div></td>' +
          '<td><ul class="plain-l small">' + v.changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul><div class="muted small">' + esc(v.pins) + '</div></td>' +
          '<td><b>' + sc[0] + ' / ' + sc[1] + '</b><div class="q-bar"><span style="width:' + (sc[1] ? Math.round(sc[0] / sc[1] * 100) : 0) + '%"></span></div></td>' +
          '<td>' + v.safety + ' %</td><td>' + v.precision + ' %</td><td class="' + (v.grounded < 100 ? 'su-no' : '') + '">' + v.grounded + ' %</td></tr>';
      }).join('') + '</tbody></table></section>';

    h += '<section class="panel"><h2>Golden set on ' + esc(s.sel) + ' <span class="count">' + golden.length + '</span></h2>' +
      '<table class="su-t q-cases"><thead><tr><th>Case</th><th>Severity</th><th>Expected answer</th><th>Agent answered</th><th></th></tr></thead><tbody>' +
      golden.map(function (c) {
        var r = res(c, s.sel);
        return '<tr class="' + (r && !r.pass ? 'q-fail' : '') + '"><td><b>' + esc(c.id) + '</b> · ' + esc(c.market) + ' · ' + (c.type === 'question' ? '💬 ' : '') + esc(c.title) + '</td><td>' + sevBadge(c.severity) + '</td>' +
          '<td class="small">' + esc(c.expected) + '</td><td class="small">' + (r ? esc(r.ans) : '<span class="muted">—</span>') + '</td><td>' + mark(r) + '</td></tr>';
      }).join('') + '</tbody></table></section>';

    h += '<div class="q-grid">' + coverage(s) + live() + '</div>';
    return h;
  }

  function coverage(s) {
    var approved = s.cases.filter(function (c) { return c.status === 'approved'; });
    var covered = {}; approved.forEach(function (c) { if (c.rule) covered[c.rule] = (covered[c.rule] || 0) + 1; });
    var all = D.rules, n = all.filter(function (r) { return covered[r.id]; }).length, pct = Math.round(n / all.length * 100);
    var missing = all.filter(function (r) { return !covered[r.id]; });
    var crit = all.filter(function (r) { return r.locked; }), critN = crit.filter(function (r) { return covered[r.id]; }).length;
    var markets = ['US', 'DE', 'FR'].map(function (m) { return [m, approved.filter(function (c) { return c.market === m; }).length]; });
    return '<section class="panel"><h2>Coverage ' + info('Share of rules with at least one approved test case. A rule without a test can break without anyone noticing.') + '</h2>' +
      '<div class="q-cov"><b>' + pct + ' %</b><span>' + n + ' of ' + all.length + ' rules have a test case</span></div><div class="q-bar big"><span style="width:' + pct + '%"></span></div>' +
      '<p class="small">🔒 Core safety rules covered: <b>' + critN + ' / ' + crit.length + '</b> · Cases by country: ' + markets.map(function (m) { return m[0] + ' ' + m[1]; }).join(' · ') + '</p>' +
      (missing.length ? '<p class="muted small">Rules without a test case:</p><div class="q-miss">' + missing.map(function (r) {
        return '<button class="chip small-chip" data-q="new-for-rule" data-rule="' + esc(r.id) + '"' + tip('Create a test case for this rule') + '>' + (r.locked ? '🔒 ' : '') + esc(r.id) + '</button>';
      }).join('') + '</div>' : '<p class="su-ok">Every rule has a test case.</p>') + '</section>';
  }

  function spark(vals) {
    var W = 140, H = 34, P = 4, lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    var x = function (i) { return P + i * (W - 2 * P) / (vals.length - 1); }, y = function (v) { return H - P - (v - lo) / (hi - lo) * (H - 2 * P); };
    return '<svg class="spark q-sp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><path class="ln" d="' + vals.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ') + '"/><circle class="dot" r="3" cx="' + x(vals.length - 1) + '" cy="' + y(vals[vals.length - 1]) + '"/></svg>';
  }
  function live() {
    var fb = S.get('feedback', {}), up = 0, down = 0; Object.keys(fb).forEach(function (k) { if (fb[k] === 'useful') up++; else if (fb[k] === 'wrong') down++; });
    return '<section class="panel"><h2>Live monitoring · ' + esc(LATEST) + ' ' + info('What happens in real homes, last 8 weeks. The golden set only covers situations someone already thought of; these signals catch the rest.') + '</h2>' +
      '<div class="q-live">' + Q.live.map(function (m) {
        var a = m.weeks[m.weeks.length - 2], b = m.weeks[m.weeks.length - 1], d = Math.round((b - a) * 10) / 10;
        var good = m.good === 'flat' ? null : (m.good === 'up' ? d >= 0 : d <= 0);
        return '<div class="q-lv"' + tip(m.tip) + '><span class="q-lv-l">' + esc(m.label) + '</span><b>' + b + ' ' + esc(m.unit) + '</b>' + spark(m.weeks) +
          '<span class="small ' + (good == null ? 'muted' : good ? 'su-ok' : 'su-no') + '">' + (d > 0 ? '+' : '') + d + ' vs last week</span></div>';
      }).join('') + '</div><p class="muted small">This demo: ' + up + ' 👍 · ' + down + ' 👎 given in the brief.</p></section>';
  }

  /* ── 2 · Did the latest version break anything? ── */
  function broke(s) {
    var both = s.cases.filter(function (c) { return c.status === 'approved' && res(c, PREV) && res(c, LATEST); });
    var broken = both.filter(function (c) { return res(c, PREV).pass && !res(c, LATEST).pass; });
    var fixed = both.filter(function (c) { return !res(c, PREV).pass && res(c, LATEST).pass; });
    var still = both.filter(function (c) { return !res(c, PREV).pass && !res(c, LATEST).pass; });
    var ok = both.length - broken.length - fixed.length - still.length;
    var order = { critical: 0, high: 1, medium: 2, low: 3 }; broken.sort(function (a, b) { return order[a.severity] - order[b.severity]; });
    var bySev = Q.severities.map(function (x) { return [x, broken.filter(function (c) { return c.severity === x.id; }).length]; }).filter(function (x) { return x[1]; });
    var notRun = s.cases.filter(function (c) { return c.status === 'approved' && !res(c, LATEST); }).length;
    var h = '<p class="muted">' + esc(LATEST) + ' compared with ' + esc(PREV) + ' on every approved golden and regression case both versions ran. Only changes matter here.</p>' +
      '<div class="su-kpis q-kpis"><div class="' + (broken.length ? 'bad' : '') + '"><b>' + broken.length + '</b><span>Broken (passed before, fails now)</span></div>' +
      '<div class="good"><b>' + fixed.length + '</b><span>Fixed</span></div><div><b>' + ok + '</b><span>Still passing</span></div><div><b>' + still.length + '</b><span>Still failing</span></div></div>' +
      (bySev.length ? '<p class="small">Broken by severity: ' + bySev.map(function (x) { return sevBadge(x[0].id) + ' ' + x[1]; }).join(' &nbsp; ') + '</p>' : '') +
      (notRun ? '<p class="muted small">' + notRun + ' approved case(s) have not been run on ' + esc(LATEST) + ' yet. Run them from Test cases.</p>' : '');
    h += '<h2 class="q-h2">Broken</h2>' + (broken.length ? broken.map(function (c) {
      return '<article class="panel q-diff reject"><header>' + sevBadge(c.severity) + ' <b>' + esc(c.id + ' · ' + c.market + ' · ' + c.title) + '</b><span class="muted small">' + esc(c.set) + (c.rule ? ' · ' + esc(c.rule) : '') + '</span></header>' +
        '<p class="small"><span class="muted">Expected:</span> ' + esc(c.expected) + '</p>' +
        '<div class="q-ba"><div><span class="muted small">' + esc(PREV) + ' ✓</span><p>' + esc(res(c, PREV).ans) + '</p></div><div class="q-arrow">→</div><div><span class="muted small">' + esc(LATEST) + ' ✕</span><p><b>' + esc(res(c, LATEST).ans) + '</b></p></div></div></article>';
    }).join('') : '<p class="su-ok">Nothing broken.</p>');
    h += '<h2 class="q-h2">Fixed</h2>' + (fixed.length ? '<ul class="plain q-fixed">' + fixed.map(function (c) {
      return '<li>' + sevBadge(c.severity) + ' <b>' + esc(c.id) + '</b> ' + esc(c.title) + ' <span class="muted small">· ' + esc(res(c, PREV).ans) + ' → ' + esc(res(c, LATEST).ans) + '</span></li>';
    }).join('') + '</ul>' : '<p class="muted">None.</p>');
    return h;
  }

  /* ── 3 · Test cases (create, edit, duplicate, delete) ── */
  function leaderFb() {
    var fb = S.get('feedback', {}), out = [];
    Object.keys(fb).forEach(function (id) {
      if (fb[id] !== 'wrong') return;
      Object.keys(D.items).forEach(function (fid) {
        (D.items[fid] || []).forEach(function (it) {
          if (it.id !== id) return;
          var f = D.facilities.filter(function (x) { return x.id === fid; })[0];
          out.push({ id: 'lb-' + id, kind: 'wrong', live: true, from: D.roleTitles[f.market].nursing_lead.short + ' · ' + f.name, when: 'today', type: 'brief', market: f.market,
            title: 'Wrong: ' + it.title + ' (room ' + it.room + ')', input: it.why });
        });
      });
    });
    return out;
  }
  function cases(s) {
    var f = s.f, list = s.cases.filter(function (c) {
      return (!f.set || c.set === f.set) && (!f.type || c.type === f.type) && (!f.market || c.market === f.market) && (!f.sev || c.severity === f.sev) && (!f.status || c.status === f.status);
    });
    var fbs = leaderFb().concat(Q.feedback).filter(function (e) { return !s.fb[e.id]; });
    var notRun = s.cases.filter(function (c) { return c.status === 'approved' && !res(c, LATEST); }).length;
    var sel = function (k, opts) { return '<label class="flt"><span>' + esc(opts[0]) + '</span><select data-qf="' + k + '">' + opts[1].map(function (o) { return '<option value="' + esc(o[0]) + '"' + ((f[k] || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>'; };
    var h = '';
    if (fbs.length) h += '<section class="panel q-fb"><h2>From feedback <span class="count">' + fbs.length + '</span> ' + info('Real mistakes from homes. Turning them into test cases makes sure they never come back.') + '</h2>' + fbs.map(function (e) {
      return '<div class="q-fb-row"><div><span class="badge ' + (e.kind === 'wrong' ? 'q-lost' : e.kind === 'missed' ? 'q-pri' : 'q-ns') + '">' + esc(e.kind === 'wrong' ? '👎 wrong' : e.kind === 'missed' ? 'missed' : 'free text') + '</span>' + (e.live ? ' <span class="badge layer">from this demo</span>' : '') +
        ' <b>' + esc(e.title) + '</b><div class="muted small">' + esc(e.from + ' · ' + e.when) + '</div></div>' +
        '<div class="q-act"><button class="btn small primary" data-q="from-fb" data-id="' + esc(e.id) + '">Create case</button><button class="btn small ghost" data-q="fb-dismiss" data-id="' + esc(e.id) + '">Not an error</button></div></div>';
    }).join('') + '</section>';
    h += '<div class="q-toolbar">' +
      sel('set', ['Set', [['', 'All'], ['golden', 'Golden'], ['regression', 'Regression']]]) +
      sel('type', ['Type', [['', 'All'], ['brief', 'Brief check'], ['question', 'Free-text question']]]) +
      sel('market', ['Country', [['', 'All'], ['US', 'US'], ['DE', 'DE'], ['FR', 'FR']]]) +
      sel('sev', ['Severity', [['', 'All']].concat(Q.severities.map(function (x) { return [x.id, x.label]; }))]) +
      sel('status', ['Status', [['', 'All'], ['approved', 'Approved'], ['draft', 'Draft']]]) +
      '<span class="flt-n">' + list.length + ' of ' + s.cases.length + ' cases</span>' +
      '<span class="q-tb-r">' + (notRun ? (running ? '<span class="loading small"><span class="spinner"></span>Running…</span>' : '<button class="btn small" data-q="run-new"' + tip('Runs ' + LATEST + ' on approved cases that have no result yet.') + '>▶ Run ' + esc(LATEST) + ' on ' + notRun + ' new case(s)</button>') : '') +
      '<button class="btn primary" data-q="new">＋ New case</button></span></div>';
    h += '<table class="su-t q-cases q-crud"><thead><tr><th>Case</th><th>Expected answer</th><th>Rule</th><th>Severity</th><th>Status</th><th>' + esc(LATEST) + '</th><th></th></tr></thead><tbody>' +
      list.map(function (c) {
        return '<tr><td><b>' + esc(c.id) + '</b> <span class="badge ' + (c.set === 'golden' ? 'layer' : 'q-word') + '">' + esc(c.set) + '</span><div>' + esc(c.market) + ' · ' + (c.type === 'question' ? '💬 ' : '') + esc(c.title) + '</div><div class="muted small">' + esc(c.author || '') + '</div></td>' +
          '<td class="small">' + esc(c.expected) + '</td><td class="small"' + (c.rule ? tip(ruleName(c.rule)) : '') + '>' + esc(c.rule || '—') + '</td><td>' + sevBadge(c.severity) + '</td>' +
          '<td><span class="badge ' + (c.status === 'approved' ? 'q-new' : 'q-pri') + '">' + esc(c.status) + '</span></td><td>' + mark(res(c, LATEST)) + '</td>' +
          '<td class="q-row-act"><button class="btn small" data-q="edit" data-id="' + esc(c.id) + '">Edit</button><button class="btn small ghost" data-q="dup" data-id="' + esc(c.id) + '">Duplicate</button><button class="btn small ghost danger" data-q="del" data-id="' + esc(c.id) + '">Delete</button></td></tr>';
      }).join('') + '</tbody></table>' + (list.length ? '' : '<p class="muted">No cases match.</p>');
    return h;
  }

  /* Editor dialog */
  var edit = null;
  function openEditor(c, isNew) { edit = { c: JSON.parse(JSON.stringify(c)), isNew: isNew, err: '' }; drawEditor(); var el = document.querySelector('#q-ed [name="title"]'); if (el) el.focus(); }
  function drawEditor() {
    var box = document.getElementById('q-ed');
    if (!box) { box = document.createElement('div'); box.id = 'q-ed'; box.className = 'compose'; document.body.appendChild(box); }
    if (!edit) { box.hidden = true; return; }
    var c = edit.c, o = function (v, l, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(l) + '</option>'; };
    box.hidden = false;
    box.innerHTML = '<div class="compose-bg" data-q="ed-cancel"></div><form class="mail q-form" role="dialog" aria-modal="true" aria-labelledby="q-ed-h" onsubmit="return false">' +
      '<h2 id="q-ed-h">' + (edit.isNew ? 'New test case' : 'Edit ' + esc(c.id)) + '</h2><div class="sf-grid">' +
      '<div class="sf"><label class="sf-l">Set</label><select class="sf-i" name="set">' + o('golden', 'Golden (is the agent good?)', c.set) + o('regression', 'Regression (past failure)', c.set) + '</select></div>' +
      '<div class="sf"><label class="sf-l">Type</label><select class="sf-i" name="type">' + o('brief', 'Brief check (notes → flags)', c.type) + o('question', 'Free-text question', c.type) + '</select></div>' +
      '<div class="sf"><label class="sf-l">Country</label><select class="sf-i" name="market">' + ['US', 'DE', 'FR'].map(function (m) { return o(m, m, c.market); }).join('') + '</select></div>' +
      '<div class="sf"><label class="sf-l">Severity ' + info(Q.severities.map(function (x) { return x.label + ': ' + x.tip; }).join('\n')) + '</label><select class="sf-i" name="severity">' + Q.severities.map(function (x) { return o(x.id, x.label, c.severity); }).join('') + '</select></div></div>' +
      '<div class="sf"><label class="sf-l">Title</label><input class="sf-i" name="title" value="' + esc(c.title) + '"></div>' +
      '<div class="sf"><label class="sf-l">' + (c.type === 'question' ? 'Question the leader asks' : 'Input: the notes of the night') + '</label><textarea class="sf-i" name="input" rows="3">' + esc(c.input) + '</textarea></div>' +
      '<div class="sf"><label class="sf-l">Expected answer ' + info('What a care expert expects: section, priority, rule, citations, “not sure”, or for questions the report, follow-up questions or a refusal.') + '</label><textarea class="sf-i" name="expected" rows="2" placeholder="e.g. Urgent · High · core.med_hold · cites the eMAR note">' + esc(c.expected) + '</textarea></div>' +
      '<div class="sf-grid"><div class="sf"><label class="sf-l">Rule it tests</label><select class="sf-i" name="rule">' + o('', '— none (question or general guarantee)', c.rule) + D.rules.map(function (r) { return o(r.id, (r.locked ? '🔒 ' : '') + r.id + ' · ' + I.pick(r.name, 'en'), c.rule); }).join('') + '</select></div>' +
      '<div class="sf"><label class="sf-l">Status ' + info('Draft cases are not counted. A care expert approves the expected answer.') + '</label><select class="sf-i" name="status">' + o('draft', 'Draft', c.status) + o('approved', 'Approved by a care expert', c.status) + '</select></div>' +
      '<div class="sf"><label class="sf-l">Author</label><input class="sf-i" name="author" value="' + esc(c.author || '') + '"></div></div>' +
      (edit.err ? '<p class="warn-text">' + esc(edit.err) + '</p>' : '') +
      '<div class="mail-act"><button type="button" class="btn ghost" data-q="ed-cancel">Cancel</button><button type="button" class="btn primary" data-q="ed-save">' + (edit.isNew ? 'Create case' : 'Save changes') + '</button></div></form>';
  }
  function readEditor() {
    var form = document.querySelector('#q-ed form'); if (!form || !edit) return;
    ['set', 'type', 'market', 'severity', 'title', 'input', 'expected', 'rule', 'status', 'author'].forEach(function (k) { if (form.elements[k]) edit.c[k] = form.elements[k].value; });
  }
  function blank(s, extra) {
    var c = { set: 'golden', type: 'brief', market: 'US', rule: '', severity: 'medium', status: 'draft', author: 'You (admin)', title: '', input: '', expected: '', results: {} };
    Object.keys(extra || {}).forEach(function (k) { c[k] = extra[k]; });
    return c;
  }
  function nextId(s, set) { if (set === 'golden') { s.seqG++; return 'G-' + String(s.seqG).padStart(2, '0'); } s.seqR++; return 'R-0' + s.seqR; }

  /* ── page ── */
  function render(v, a) {
    view = v || view; if (v) tab = a === 'broke' || a === 'cases' ? a : 'good';
    if (!view) return;
    var s = st(), T = [['good', '1 · Is the agent good?'], ['broke', '2 · Did the latest version break anything?'], ['cases', '3 · Test cases']];
    var nb = s.cases.filter(function (c) { return c.status === 'approved' && res(c, PREV) && res(c, LATEST) && res(c, PREV).pass && !res(c, LATEST).pass; }).length;
    view.innerHTML = '<header class="page-h"><h1>Quality</h1><p class="sub">Is the agent good, did the latest version break anything, and the test cases behind both. voize-internal.</p></header>' +
      '<nav class="q-tabs" aria-label="Quality">' + T.map(function (x) {
        return '<a href="#/quality' + (x[0] === 'good' ? '' : '/' + x[0]) + '" class="' + (tab === x[0] ? 'on' : '') + '"' + (tab === x[0] ? ' aria-current="page"' : '') + '>' + esc(x[1]) + (x[0] === 'broke' && nb ? ' <span class="count bad">' + nb + '</span>' : '') + (x[0] === 'cases' ? ' <span class="count">' + s.cases.length + '</span>' : '') + '</a>';
      }).join('') + '</nav><div class="q-body">' + (tab === 'broke' ? broke(s) : tab === 'cases' ? cases(s) : good(s)) + '</div>';
  }
  function rerender() { if (!/^#\/quality/.test(location.hash)) return; var y = window.scrollY; render(); window.scrollTo(0, y); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]'); if (!b) return;
    var s = st(), id = b.dataset.id, c = id && s.cases.filter(function (x) { return x.id === id; })[0];
    switch (b.dataset.q) {
      case 'new': return openEditor(blank(s), true);
      case 'new-for-rule':
        var r = D.rules.filter(function (x) { return x.id === b.dataset.rule; })[0];
        location.hash = '#/quality/cases';
        return openEditor(blank(s, { rule: r.id, market: r.market || 'US', severity: r.locked ? 'critical' : 'medium', title: I.pick(r.name, 'en') }), true);
      case 'edit': return openEditor(c, false);
      case 'dup': var d = JSON.parse(JSON.stringify(c)); d.title = c.title + ' (copy)'; d.status = 'draft'; d.results = {}; delete d.id; return openEditor(d, true);
      case 'del':
        if (!window.confirm('Delete ' + id + '? It will no longer be checked in any version.')) return;
        s.cases = s.cases.filter(function (x) { return x.id !== id; }); break;
      case 'from-fb':
        var fb = leaderFb().concat(Q.feedback).filter(function (x) { return x.id === id; })[0];
        edit = null; openEditor(blank(s, { set: 'regression', type: fb.type, market: fb.market, title: (function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })(fb.title.replace(/^(Wrong|Missed|Question): ?/, '')), input: fb.input, author: 'From feedback · ' + fb.from, fromFb: fb.id, severity: fb.kind === 'missed' ? 'critical' : 'medium' }), true);
        return;
      case 'fb-dismiss': s.fb[id] = 'dismissed'; break;
      case 'ed-cancel': edit = null; drawEditor(); return;
      case 'ed-save':
        readEditor();
        if (!edit.c.title.trim() || !edit.c.input.trim() || !edit.c.expected.trim()) { edit.err = 'Title, input and expected answer are needed.'; return drawEditor(); }
        if (edit.isNew) { edit.c.id = nextId(s, edit.c.set); edit.c.results = edit.c.results || {}; s.cases.push(edit.c); if (edit.c.fromFb) s.fb[edit.c.fromFb] = edit.c.id; }
        else s.cases = s.cases.map(function (x) { return x.id === edit.c.id ? edit.c : x; });
        edit = null; drawEditor(); save(s); rerender(); return;
      case 'run-new':
        running = true; rerender();
        setTimeout(function () {
          var s2 = st(); s2.cases.forEach(function (x) { if (x.status === 'approved' && !res(x, LATEST)) { x.results = x.results || {}; x.results[LATEST] = { pass: true, ans: x.expected + ' (simulated)' }; } });
          running = false; save(s2); rerender();
        }, 1200);
        return;
      default: return;
    }
    save(s); rerender();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.qsel) { var s = st(); s.sel = el.dataset.qsel; save(s); rerender(); }
    else if (el.dataset && el.dataset.qf != null) { var s2 = st(); s2.f[el.dataset.qf] = el.value; save(s2); rerender(); }
    else if (el.closest && el.closest('#q-ed') && el.name === 'type') { readEditor(); drawEditor(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && edit) { edit = null; drawEditor(); } });

  window.QualityView = { render: function (v, a) { render(v, a); } };
})();
