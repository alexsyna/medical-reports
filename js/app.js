/* App: routing, rendering, UI state, guided demo. Talks to window.Agent only. */
(function () {
  'use strict';
  var A = window.Agent, S = window.Store, D = window.DATA, I = window.I18N;

  /* ── State ── */
  var token = 0;              // guards against stale async renders
  var lastBrief = null, lastEv = null, lastMeeting = null, lastRules = null;
  var draft = null, previewState = null, saveMsg = null;
  var editingRule = null, ruleMsg = {};
  var menuOpen = false;

  /* ── Helpers ── */
  function fid() { var id = S.get('facility', 'us'); return D.facilities.some(function (f) { return f.id === id; }) ? id : 'us'; }
  function F() { var id = fid(); return D.facilities.filter(function (f) { return f.id === id; })[0]; }
  function t(k, v) { return I.t(F().lang, k, v); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function missing() { return !!S.get('missing', false); }
  function role(fn) { return A.local.roleTitle(fid(), fn); }
  function $(s, r) { return (r || document).querySelector(s); }
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var p = h.split('/');
    return { name: p[0] || 'today', arg: p[1] ? decodeURIComponent(p[1]) : null };
  }
  function longDate(f) {
    return new Date(f.date + 'T12:00:00').toLocaleDateString(f.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function loading(el, small) {
    el.innerHTML = '<div class="loading' + (small ? ' small' : '') + '" role="status"><span class="spinner"></span>' + esc(t('agent_working')) + '</div>';
  }
  function busy(el, on) { if (!el) return; el.classList.toggle('busy', on); el.disabled = on; }
  var toastTimer;
  function toast(msg, undoId) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (undoId ? '<button class="toast-undo" data-action="undo" data-id="' + esc(undoId) + '">' + esc(t('act_undo')) + '</button>' : '');
    el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, undoId ? 6000 : 2600);
  }
  /* Tooltips: any element with data-tip shows a small bubble on hover or keyboard focus.
     info(text) renders an ⓘ next to a label; its text is also read by screen readers. */
  function tipAttr(text) { return ' data-tip="' + esc(text) + '"'; }
  function info(text) { return '<span class="info" tabindex="0" role="note" aria-label="' + esc(text) + '"' + tipAttr(text) + '>i</span>'; }
  function badge(cls, text) { return '<span class="badge ' + cls + '">' + esc(text) + '</span>'; }
  function sevBadge(s) { var tip = t('tip_priority').split('\n')[{ high: 0, medium: 1, low: 2 }[s]] || t('sev_tip'); return '<span class="badge sev-' + s + '" tabindex="0" data-tip="' + esc(tip) + '">' + esc(t('sev_' + s)) + '</span>'; }
  /* Confidence is not a badge: it is a labelled line, so it can't be mistaken for priority */
  function confLine(it) {
    var n = (it.notes || []).length + (it.genNote ? 1 : 0), q = (it.notSure || []).length;
    return it.conf === 'not_sure'
      ? '<span class="conf conf-no" tabindex="0" data-tip="' + esc(t('conf_tip')) + '">? ' + esc(t(q === 1 ? 'conf_not_sure_line1' : 'conf_not_sure_line', { n: q })) + '</span>'
      : '<span class="conf conf-yes" tabindex="0" data-tip="' + esc(t('conf_tip')) + '">✓ ' + esc(t('conf_sure_line', { n: n })) + '</span>';
  }
  /* Two separate actions: send by email now, or bring it to the morning meeting. No name is pre-filled on the card. */
  function sendButton(it) {
    var sent = A.local.sentTo(fid(), it.id);
    return '<button class="btn send" data-action="compose" data-id="' + esc(it.id) + '">✉ ' + esc(sent ? t('send_again') : t('send_to')) + '</button>';
  }
  function meetButton(it) {
    var ag = A.local.onAgenda(fid(), it.id);
    return '<button class="btn to-meeting' + (ag ? ' on' : '') + '" data-action="meet-open" data-id="' + esc(it.id) + '">' +
      (ag ? '✓ ' + esc(t('in_meeting')) : '＋ ' + esc(t('to_meeting'))) + '</button>';
  }
  function recipientLine(it) {
    var sent = A.local.sentTo(fid(), it.id), ag = A.local.onAgenda(fid(), it.id), out = '';
    if (ag) out += '<span class="meet-line">🗓 ' + esc(t('meeting_line', { time: F().meeting, name: ag.person.name })) + '</span>';
    if (sent) out += '<span class="sent-line">✉ ' + esc(t('sent_line', { name: sent.name, title: sent.title })) + '</span>';
    return out;
  }
  function fbButtons(it) {
    var fb = S.get('feedback', {})[it.id];
    return '<span class="fb">' +
      '<button class="icon' + (fb === 'useful' ? ' on' : '') + '" data-action="fb" data-v="useful" data-id="' + esc(it.id) + '" title="' + esc(t('fb_useful')) + '" aria-label="' + esc(t('fb_useful')) + '" aria-pressed="' + (fb === 'useful') + '">👍</button>' +
      '<button class="icon' + (fb === 'wrong' ? ' on bad' : '') + '" data-action="fb" data-v="wrong" data-id="' + esc(it.id) + '" title="' + esc(t('fb_wrong')) + '" aria-label="' + esc(t('fb_wrong')) + '" aria-pressed="' + (fb === 'wrong') + '">👎</button></span>';
  }
  /* When the brief found a gap, the agent asked the nurse in voize. Shown with the question, the answer (or that it is pending) and what it changed. */
  function askedBlock(it, full) {
    var a = it.asked; if (!a) return '';
    return '<div class="asked ' + (a.status === 'answered' ? 'ans' : 'wait') + '">' +
      '<div class="ask-h">💬 ' + esc(t('asked_h', { to: a.to, at: a.at })) + (a.status === 'answered' ? '' : ' · <span class="ask-wait">' + esc(t('asked_wait')) + '</span>') + '</div>' +
      '<p class="ask-q">“' + esc(a.q) + '”</p>' +
      (a.status === 'answered' ? '<p class="ask-a"><b>' + esc(t('asked_ans', { at: a.aAt })) + '</b> “' + esc(a.a) + '”</p>' : '') +
      (a.effect && full !== false ? '<p class="ask-eff">→ ' + esc(a.effect) + '</p>' : '') + '</div>';
  }
  function itemBadges(it) {
    return (CAT_ORDER.indexOf(it.section) >= 0 ? '<span class="cat cat-' + it.section + '">' + esc(t('cat_' + it.section)) + '</span>' : '') + sevBadge(it.sev) +
      (it.voizeOnly ? badge('voize', t('only_voize')) : '') + (it.asked ? badge('voize asked-b', '💬 ' + t('asked_badge')) : '');
  }

  /* ── Shell ── */
  function renderShell() {
    var f = F(), r = route();
    document.documentElement.lang = f.lang;
    var miss = missing();
    $('#app-header').innerHTML =
      '<div class="fac-name"><b>' + esc(f.name) + '</b><small>' + esc(f.kind) + '</small></div>' +
      '<div class="data-status' + (miss ? ' warn' : '') + '" tabindex="0" data-tip="' + esc(miss ? t('missing_banner', { time: f.lastReceived }) : t('data_complete')) + '">' +
        '<span>' + esc(t('data_ok', { time: miss ? f.lastReceived : f.loadedAt })) + '</span>' +
        (miss ? '<span class="miss">⚠ ' + esc(t('data_missing', { time: f.lastReceived })) + '</span>' : '') + '</div>' +
      '<div class="user"><b>' + esc(f.user.name) + '</b><small>' + esc(role(f.user.fn)) + ' · ' + esc(t('gfn_' + f.user.fn)) + '</small></div>' +
      '<div class="menu-wrap"><button class="burger" data-action="menu" aria-label="' + esc(t('demo_menu')) + '" aria-haspopup="true" aria-expanded="' + menuOpen + '" aria-controls="demo-menu">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
        '<div id="demo-menu" class="demo-menu" role="menu"' + (menuOpen ? '' : ' hidden') + '>' +
          '<div class="dm-h"><b>' + esc(t('demo_menu')) + '</b><small>' + esc(t('demo_note')) + '</small></div>' +
          '<button class="dm-item" role="menuitem" data-action="play"><span class="dm-ic" aria-hidden="true">▶</span>' + esc(t('play_demo')) + '</button>' +
          '<label class="dm-item dm-switch" role="menuitemcheckbox" aria-checked="' + miss + '"><span><span class="dm-t">' + esc(t('simulate_missing')) + '</span><small>' + esc(t('missing_hint', { time: f.lastReceived })) + '</small></span>' +
            '<input type="checkbox" id="missing-toggle"' + (miss ? ' checked' : '') + '><span class="sw" aria-hidden="true"></span></label>' +
          '<div class="dm-sec"><span class="dm-label">' + esc(t('demo_market')) + '</span><div class="dm-seg" role="group" aria-label="' + esc(t('demo_market')) + '">' +
            D.facilities.map(function (x) {
              return '<button type="button" class="' + (x.id === f.id ? 'on' : '') + '" data-action="market" data-fac="' + x.id + '" aria-pressed="' + (x.id === f.id) + '" title="' + esc(x.name) + '">' + esc(x.market) + '</button>';
            }).join('') + '</div><small>' + esc(t('demo_market_hint')) + '</small></div>' +
          '<a class="dm-item" role="menuitem" href="#/quality" data-action="close-menu"><span class="dm-ic" aria-hidden="true">✓</span><span><span class="dm-t">' + esc(t('demo_quality')) + '</span><small>' + esc(t('demo_quality_hint')) + '</small></span></a>' +
          '<a class="dm-item" role="menuitem" href="#/setup" data-action="close-menu"><span class="dm-ic" aria-hidden="true">⚙</span><span><span class="dm-t">' + esc(t('demo_setup')) + '</span><small>' + esc(t('demo_setup_hint')) + '</small></span></a>' +
          '<button class="dm-item dm-reset" role="menuitem" data-action="reset"><span class="dm-ic" aria-hidden="true">↺</span>' + esc(t('reset_demo')) + '</button>' +
        '</div></div>';
    var tabs = [['today', 'nav_today'], ['reports', 'nav_reports'], ['meeting', 'nav_meeting'], ['week', 'nav_week'], ['rules', 'nav_rules']];
    var active = r.name === 'evidence' ? 'today' : r.name;  /* setup is reached from the demo menu only */
    $('#nav').innerHTML = tabs.map(function (x) {
      return '<a href="#/' + x[0] + '"' + (active === x[0] ? ' class="active" aria-current="page"' : '') + '>' + esc(t(x[1])) + (x[0] === 'week' || x[0] === 'meeting' ? ' <span class="beta">beta</span>' : '') + '</a>';
    }).join('');
  }

  function render() {
    renderShell();
    var r = route(), tok = ++token, view = $('#view');
    window.scrollTo(0, 0);
    switch (r.name) {
      case 'today': return viewToday(tok, view);
      case 'evidence': return viewEvidence(tok, view, r.arg);
      case 'meeting': return viewMeeting(tok, view);
      case 'week': return viewWeek(tok, view, r.arg);
      case 'reports': return viewReports(view, r.arg);
      case 'rules': return viewRules(tok, view);
      case 'setup': return window.SetupView.render(view, r.arg);
      case 'quality': return window.QualityView.render(view, r.arg);
      default:
        view.innerHTML = '<div class="empty-page"><h1>' + esc(t('not_found')) + '</h1><a class="btn" href="#/today">' + esc(t('go_today')) + '</a></div>';
    }
  }

  /* ── Today ── */
  function viewToday(tok, view) {
    /* no spinner: the page opens with the agent's prepared results */
    var f = F();
    return A.getBrief(f.id, f.date, { missing: missing() }).then(function (b) {
      if (tok !== token) return;
      lastBrief = b; drawBrief();
    });
  }

  /* ── Today: date panel, the assistant's morning summary with chips, then one list sorted by urgency ── */
  var CAT_ORDER = ['urgent', 'contradictions', 'followups', 'revenue', 'inspection'];
  var asTyped = {};  /* the assistant types its message once per home and page load */
  function drawBrief() {
    var b = lastBrief, f = F(), view = $('#view');
    if (!b || b.facilityId !== f.id) return;
    var done = S.get('done', {}), fl = filters();
    var reps = (b.sections.filter(function (x) { return x.id === 'myreports'; })[0] || {}).reports || [];
    /* up to 5 of the leader's saved reports, most used first, offered as chips */
    var use = S.get('repUse', {});
    var topReps = reps.slice().sort(function (x, y) { return (use[y.id] || 0) - (use[x.id] || 0) || (y.id > x.id ? 1 : -1); }).slice(0, 5);
    if (fl.cat.indexOf('rep:') === 0 && !topReps.some(function (r) { return 'rep:' + r.id === fl.cat; })) fl.cat = 'all';
    var all = [];
    b.sections.forEach(function (s) { if (s.items && CAT_ORDER.indexOf(s.id) >= 0) all = all.concat(s.items.filter(function (i) { return !done[i.id]; })); });
    all.sort(function (x, y) { return SEVN[x.sev] - SEVN[y.sev] || CAT_ORDER.indexOf(x.section) - CAT_ORDER.indexOf(y.section); });
    var inCat = function (i, c) { return c === 'all' || (c === 'voize' ? !!(i.voizeOnly || i.asked) : c === 'not_sure' ? i.conf === 'not_sure' : i.section === c); };
    var match = function (i) { return inCat(i, fl.cat) && (fl.sev === 'all' || i.sev === fl.sev) && (fl.room === 'all' || i.room === fl.room); };
    var list = all.filter(match), active = fl.cat !== 'all' || fl.sev !== 'all' || fl.room !== 'all';
    var showChanges = fl.cat === 'changes', showRep = fl.cat.indexOf('rep:') === 0;
    var n = function (c) { return all.filter(function (i) { return inCat(i, c); }).length; };

    /* Date panel: the date, when the brief was built (right), what changed overnight, and the leader's reports */
    var chSec = b.sections.filter(function (x) { return x.id === 'changes'; })[0], ch = (chSec && chSec.changes) || {};
    var h = '<section id="brief-head" class="brief-head">' +
      '<div class="bh-top"><h1>' + esc(longDate(f)) + '</h1><p class="gen">' + esc(t('generated', { time: b.generatedAt, meeting: f.meeting })) + '</p></div>' +
 '</section>';
    if (!b.dataStatus.complete) h += '<div class="alert warn" role="alert">⚠ ' + esc(t('missing_banner', { time: b.dataStatus.lastReceived })) + '</div>';

    /* Assistant: a short summary, typed out, then chips that filter the list */
    var cnt = function (k) { return (ch[k] || []).length; };
    var nAsk = all.filter(function (i) { return i.asked; }).length, nAns = all.filter(function (i) { return i.asked && i.asked.status === 'answered'; }).length;
    var over = ['admissions', 'discharges', 'transfers', 'falls'].filter(function (k) { return cnt(k); }).map(function (k) { return t('as_' + k + (cnt(k) === 1 ? '1' : ''), { n: cnt(k) }); });
    if (over.length > 1) over = [over.slice(0, -1).join(', ') + ' ' + t('as_and') + ' ' + over[over.length - 1]];
    var msg = t('as_hello', { name: f.user.name.split(' ')[0] }) + ' ' +
      (over.length ? t('as_over', { list: over.join(', ') }) + ' ' : '') +
      (all.length ? t('as_items', { n: all.length, u: n('urgent'), q: n('not_sure'), v: all.filter(function (i) { return i.voizeOnly; }).length }) + ' ' +
        (nAsk ? t('as_asked', { n: nAsk, a: nAns }) + ' ' : '') + t('as_q') : t('as_none'));
    var nChg = ['admissions', 'discharges', 'transfers', 'falls'].reduce(function (a, k) { return a + cnt(k); }, 0);
    var chips = [['all', t('chip_all'), all.length], ['voize', '✦ ' + t('only_voize'), n('voize')]]
      .concat(CAT_ORDER.map(function (c) { return [c, t('chip_' + c), n(c)]; }))
      .concat([['not_sure', '? ' + t('conf_not_sure'), n('not_sure')], ['changes', '↻ ' + t('chip_changes'), nChg]])
      .filter(function (c) { return c[0] === 'all' || c[2] > 0; })
      .concat(topReps.map(function (r) { return ['rep:' + r.id, '📄 ' + r.def.name, r.preview && r.preview.count != null ? r.preview.count : '']; }));
    var typed = !!asTyped[f.id] || reduceMotion();
    h += '<section class="assistant" id="assistant" aria-label="' + esc(t('as_label')) + '"><div class="as-avatar" aria-hidden="true">✦</div><div class="as-body">' +
      '<div class="as-name">' + esc(t('as_label')) + '</div><p class="as-text" data-full="' + esc(msg) + '">' + (typed ? esc(msg) : '<span class="as-caret"></span>') + '</p>' +
      '<div class="as-chips' + (typed ? ' show' : '') + '" role="group" aria-label="' + esc(t('flt_label')) + '">' + chips.map(function (c, i) {
        var on = fl.cat === c[0];
        return '<button type="button" class="as-chip' + (c[0] === 'voize' ? ' vz' : '') + (c[0] === 'urgent' ? ' urg' : '') + (c[0].indexOf('rep:') === 0 ? ' rep' : '') + (on ? ' on' : '') + '" style="--i:' + i + '" data-action="chip" data-cat="' + c[0] + '" aria-pressed="' + on + '">' +
          esc(c[1]) + (c[2] !== '' ? ' <span class="as-n">' + c[2] + '</span>' : '') + '</button>';
      }).join('') + '</div></div></section>';

    /* Priority filter (with what each level means), result count, clear */
    var rooms = all.map(function (i) { return i.room; }).filter(function (r, k, arr) { return arr.indexOf(r) === k; })
      .sort(function (x, y) { return x.localeCompare(y, undefined, { numeric: true }); });
    if (fl.room !== 'all' && rooms.indexOf(fl.room) < 0) rooms.push(fl.room);
    var roomName = function (r) { var it = all.filter(function (i) { return i.room === r; })[0]; return it ? it.name : ''; };
    if (!showChanges && !showRep) h += '<div class="filters" id="filters" role="group" aria-label="' + esc(t('flt_label')) + '">' +
      '<label class="flt"><span>' + esc(t('flt_room')) + '</span><select data-filter="room">' +
        '<option value="all">' + esc(t('room_all')) + '</option>' + rooms.map(function (r) {
          return '<option value="' + esc(r) + '"' + (fl.room === r ? ' selected' : '') + '>' + esc(r + (roomName(r) ? ' · ' + roomName(r) : '')) + '</option>';
        }).join('') + '</select></label>' +
      '<label class="flt"><span>' + esc(t('flt_sev')) + ' ' + info(t('tip_priority')) + '</span><select data-filter="sev">' +
        [['all', t('flt_all')], ['high', t('lvl_high')], ['medium', t('lvl_medium')], ['low', t('lvl_low')]].map(function (o) {
          return '<option value="' + o[0] + '"' + (fl.sev === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
        }).join('') + '</select></label>' +
      '<span class="flt-n">' + esc(active ? t('flt_showing', { n: list.length, total: all.length }) : t('flt_items', { n: all.length })) + '</span>' +
      (active ? '<button class="btn small ghost" data-action="clear-filters">' + esc(t('flt_clear')) + '</button>' : '') +
      (fl.cat === 'voize' ? '<p class="vz-note">' + esc(t('vz_note')) + '</p>' : '') + '</div>';

    /* One list, most urgent first. Done items leave it. The changes chip shows the overnight changes instead. */
    if (showRep) {
      var rep = topReps.filter(function (r) { return 'rep:' + r.id === fl.cat; })[0];
      h += '<section class="sec" id="item-list"><div class="panel"><header class="card-h"><span class="rname">📄 ' + esc(rep.def.name) + '</span><span class="badges">' + layerBadge(rep) + '</span></header>' +
        '<p class="muted small">' + esc(A.local.describeDefinition(rep.def, fid())) + '</p><div class="preview">' + reportResult(rep.preview, false) + '</div>' +
        '<p class="muted small"><a href="#/reports/saved">' + esc(t('rep_open_list')) + ' →</a></p></div></section>';
    } else if (showChanges) {
      h += '<section class="sec" id="item-list"><div class="panel">' + reportResult(changesResult(ch, 24), false) +
        '<p class="muted small">' + esc(t('chg_as_report')) + ' <a href="#/reports/templates">' + esc(t('sub_tpl')) + ' →</a></p></div></section>';
    } else {
      h += '<section class="sec" id="item-list"><div class="cards">' + list.map(card).join('') + '</div>' +
        (!list.length ? '<p class="empty">' + esc(active ? t('flt_none') : t('all_done')) + '</p>' : '') + '</section>';
    }
    view.innerHTML = h;
    if (!typed) typeAssistant(f.id);
  }
  var SEVN = { high: 0, medium: 1, low: 2 };
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function typeAssistant(fid0) {
    var p = $('#assistant .as-text'); if (!p) return;
    var full = p.getAttribute('data-full'), i = 0, chipsEl = $('#assistant .as-chips');
    var finish = function () { asTyped[fid0] = true; p.textContent = full; if (chipsEl) chipsEl.classList.add('show'); };
    p.setAttribute('aria-label', full);
    (function step() {
      if (!document.body.contains(p)) { return; }
      if (asTyped[fid0]) return finish();
      i += 2;
      p.innerHTML = esc(full.slice(0, i)) + '<span class="as-caret"></span>';
      if (i >= full.length) return finish();
      setTimeout(step, 22);
    })();
    var skip = function () { asTyped[fid0] = true; };
    $('#assistant').addEventListener('click', skip, { once: true });
  }
  function filters() { var f = S.get('filters', {}); return { sev: f.sev || 'all', cat: f.cat || 'all', room: f.room || 'all' }; }
  function changesResult(ch, win) {
    var groups = ['admissions', 'discharges', 'transfers', 'falls'].map(function (k) { return { id: k, lines: ch[k] || [] }; });
    return { kind: 'changes', groups: groups, count: groups.reduce(function (a, g) { return a + g.lines.length; }, 0), win: win };
  }

  function card(it) {
    return '<article class="card sev-' + it.sev + (it.voizeOnly ? ' voize-only' : '') + '" data-item="' + esc(it.id) + '">' +
      '<header class="card-h"><span class="room">' + esc(t('room')) + ' ' + esc(it.room) + '</span><span class="rname">' + esc(it.name) + '</span>' +
      '<span class="badges">' + itemBadges(it) + '</span></header>' +
      '<h3>' + esc(it.title) + '</h3>' +
      '<p class="why"><b>' + esc(t('why_matters')) + ':</b> ' + esc(it.why) + '</p>' +
      (it.impact ? '<p class="impact">' + esc(it.impact) + '</p>' : '') + askedBlock(it) +
      '<p class="card-meta">' + confLine(it) + '<span>' + esc(t('rule_from')) + ': ' + esc(it.ruleLabel) + '</span>' + recipientLine(it) + '</p>' +
      '<div class="card-actions"><a class="btn" href="#/evidence/' + encodeURIComponent(it.id) + '">' + esc(t('act_evidence')) + ' →</a>' +
        meetButton(it) + sendButton(it) +
        '<button class="btn ghost" data-action="done" data-id="' + esc(it.id) + '">✓ ' + esc(t('act_done')) + '</button>' +
        fbButtons(it) + '</div></article>';
  }

  function layerBadge(r) {
    var label = r.layer === 'operator' ? t('scope_group') + (r.status === 'pending' ? ' · ' + t('pending_qm') : '') :
      r.layer === 'facility' ? t('scope_facility') : t('scope_personal');
    return badge('layer layer-' + r.layer, label);
  }
  function reportCard(r) {
    return '<article class="card report"><header class="card-h"><span class="rname">' + esc(r.def.name) + '</span><span class="badges">' + layerBadge(r) + '</span></header>' +
      '<p class="muted">' + esc(A.local.describeDefinition(r.def, fid())) + '</p>' + reportResult(r.preview, true) + '</article>';
  }

  /* ── Evidence ── */
  function viewEvidence(tok, view, id) {
    /* no spinner: the page opens with the agent's prepared results */
    return A.getEvidence(id, { missing: missing(), facilityId: fid() }).then(function (ev) {
      if (tok !== token) return;
      lastEv = ev; drawEvidence();
    });
  }

  function highlight(text, hl) {
    var s = esc(text);
    if (hl) { var e = esc(hl); s = s.split(e).join('<mark>' + e + '</mark>'); }
    return s;
  }

  function drawEvidence() {
    var ev = lastEv, view = $('#view');
    if (!ev) {
      view.innerHTML = '<a class="back" href="#/today">' + esc(t('back')) + '</a><div class="empty-page"><p>' + esc(t('ev_not_found')) + '</p></div>';
      return;
    }
    var it = ev.item, done = S.get('done', {})[it.id];
    var h = '<a class="back" href="#/today">' + esc(t('back')) + '</a>' +
      '<section class="card ev-head sev-' + it.sev + '" data-item="' + esc(it.id) + '">' +
      '<header class="card-h"><span class="room">' + esc(t('room')) + ' ' + esc(it.room) + '</span><span class="rname">' + esc(it.name) + ' · ' + esc(it.unit) + '</span><span class="badges">' + itemBadges(it) + '</span></header>' +
      '<h1>' + esc(it.title) + '</h1><p class="card-meta">' + confLine(it) + recipientLine(it) + '</p><p class="why"><b>' + esc(t('why_matters')) + ':</b> ' + esc(it.why) + '</p>' +
      (it.impact ? '<p class="impact"><b>' + esc(t('ev_impact')) + ':</b> ' + esc(it.impact) + '</p>' : '') +
      '<div class="card-actions">' + meetButton(it) + sendButton(it) +
      (done ? '<button class="btn ghost" data-action="undo" data-id="' + esc(it.id) + '">' + esc(t('act_undo')) + '</button>'
            : '<button class="btn ghost" data-action="done" data-id="' + esc(it.id) + '">✓ ' + esc(t('act_done')) + '</button>') +
      fbButtons(it) + '</div></section>';

    h += '<div class="ev-grid"><section id="ev-sources" class="panel">' + (it.asked ? '<h2>' + esc(t('ev_asked')) + '</h2>' + askedBlock(it) : '') +
      '<h2>' + esc(t('ev_sources')) + ' <span class="count">' + ev.notes.length + '</span></h2>' +
      ev.notes.map(function (n) {
        return '<blockquote class="note ' + n.sys + '"><div class="nmeta">' + badge('sys-' + n.sys, n.sys === 'voize' ? t('ev_voize') : t('ev_ehr')) +
          '<span>' + esc(n.time) + '</span><span>' + esc(n.author) + '</span><span class="muted">' + esc(n.kind) + '</span></div>' +
          '<p>' + highlight(n.text, n.highlight) + '</p>' +
          (n.tags && n.tags.length ? '<div class="tags">' + n.tags.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</div>' : '') +
          '</blockquote>';
      }).join('') +
      '<button class="btn ghost" data-action="open-ehr" data-room="' + esc(it.room) + '">' + esc(t('open_ehr')) + '</button></section>';

    h += '<div class="ev-side"><section id="ev-why" class="panel"><h2>' + esc(t('ev_why')) + '</h2>' +
      ev.rules.map(function (r) {
        return '<div class="ev-rule' + (r.locked ? ' locked' : '') + '"><p class="rname">' + (r.locked ? '🔒 ' : '') + esc(r.name) + '</p>' +
          '<p>' + esc(r.plain) + '</p><dl>' +
          '<dt>' + esc(t('ev_layer')) + '</dt><dd>' + esc(r.layerName) + '</dd>' +
          '<dt>' + esc(t('value')) + '</dt><dd>' + esc(r.value) + (r.src !== r.layer ? ' <span class="muted">(' + esc(t('changed_at', { layer: t('layer_' + r.src), at: r.at })) + ')</span>' : '') + '</dd>' +
          '<dt>' + esc(t('ev_version')) + '</dt><dd>' + esc(r.version) + (r.ref ? ' · ' + esc(r.ref) : '') + '</dd>' +
          '<dt>' + esc(t('ev_start')) + '</dt><dd>' + esc(r.start) + '</dd>' +
          '<dt>' + esc(t('ev_owner')) + '</dt><dd>' + esc(r.owner) + '</dd></dl>' +
          '<p class="lockline">' + esc(r.locked ? t('ev_locked') : t('ev_editable')) + '</p></div>';
      }).join('') + '</section>' +
      '<section class="panel"><h2>' + esc(t('ev_checked')) + '</h2><ul class="checks">' +
        ev.checked.map(function (c) { return '<li><span>' + esc(c.q) + '</span><b>' + esc(c.a) + '</b></li>'; }).join('') + '</ul></section>' +
      /* "Not sure" only appears when the agent has doubts; a confirmed item already says so in its badge */
      (ev.notSure.length ? '<section class="panel notsure" id="ev-notsure"><h2>' + esc(t('ev_notsure')) + '</h2><ul>' +
        ev.notSure.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>' : '') +
      (it.incomplete ? '<section class="panel notsure"><p class="warn-text">⚠ ' + esc(t('ev_missing', { time: F().lastReceived })) + '</p></section>' : '') +
      '</div></div>';
    view.innerHTML = h;
  }

  /* ── Meeting ── */
  function viewMeeting(tok, view, quiet) {
    /* no spinner: the page opens with the agent's prepared results */
    return A.getMeetingView(fid(), { missing: missing() }).then(function (m) {
      if (tok !== token) return;
      lastMeeting = m; drawMeeting();
    });
  }
  function drawMeeting() {
    var m = lastMeeting, view = $('#view'), f = F();
    var people = ['team'].concat(D.assignable.filter(function (fn) { return fn !== f.user.fn; }));
    var moveSel = function (it) {
      return '<select data-change="agenda-fn" data-id="' + esc(it.id) + '" aria-label="' + esc(t('meet_move')) + '" title="' + esc(t('meet_move')) + '">' + people.map(function (fn) {
        var p = A.local.person(fid(), fn);
        return '<option value="' + fn + '"' + (fn === it.agenda.fn ? ' selected' : '') + '>' + esc(p.name + (p.title ? ' · ' + p.title : '')) + '</option>';
      }).join('') + '</select>';
    };
    var h = '<header class="page-h"><h1>' + esc(t('meet_title', { time: m.meeting })) + ' <span class="beta">beta</span></h1><p class="sub">' + esc(t('meet_sub')) + '</p></header>' +
      (m.dataStatus && !m.dataStatus.complete ? '<div class="alert warn" role="alert">⚠ ' + esc(t('missing_banner', { time: m.dataStatus.lastReceived })) + '</div>' : '') +
      '<section class="panel rec" id="rec"></section>' +
      '<div class="meeting"><div id="meeting-grid" class="agenda">' +
      (m.groups.length ? '' : '<p class="empty panel">' + esc(t('meet_empty')) + '</p>') +
      m.groups.map(function (g) {
        return '<section class="ag-group"><h2>' + esc(g.fn === 'team' ? g.person.name : t('meet_with', { name: g.person.name })) +
          (g.person.title ? ' <small>' + esc(g.person.title) + '</small>' : '') + ' <span class="count">' + g.items.length + '</span></h2>' +
          g.items.map(function (it) {
            var d = it.agenda.discussed;
            return '<div class="mitem' + (d ? ' discussed' : '') + (it.agenda.auto ? ' auto' : '') + '" data-item="' + esc(it.id) + '"><div class="mtop"><b>' + esc(it.room) + '</b> <span>' + esc(it.name) + '</span>' +
              sevBadge(it.sev) + (it.voizeOnly ? badge('voize', t('only_voize')) : '') + (it.conf === 'not_sure' ? '<span class="conf conf-no">? ' + esc(t('conf_short')) + '</span>' : '') +
              (it.agenda.auto ? '<span class="auto-tag"' + tipAttr(t('auto_tag_tip')) + '>✦ ' + esc(t('auto_tag')) + '</span>' : '') + '</div>' +
              '<p>' + esc(it.title) + '</p><div class="mact">' +
              '<button class="btn small' + (d ? ' done-on' : '') + '" data-action="discussed" data-id="' + esc(it.id) + '" aria-pressed="' + d + '">' + (d ? '✓ ' + esc(t('meet_discussed')) : esc(t('meet_mark'))) + '</button>' +
              moveSel(it) +
              '<button class="btn small" data-action="compose" data-id="' + esc(it.id) + '">✉ ' + esc(it.sent ? t('send_again') : t('send_to')) + '</button>' +
              '<a href="#/evidence/' + encodeURIComponent(it.id) + '">' + esc(t('act_evidence')) + ' →</a>' +
              '<button class="icon-x" data-action="meet-remove" data-id="' + esc(it.id) + '" title="' + esc(t('meet_remove')) + '" aria-label="' + esc(t('meet_remove')) + '">✕</button></div></div>';
          }).join('') + '</section>';
      }).join('') + '</div>' +
      '<aside class="mside"><section class="panel" id="not-yet"><h2>' + esc(t('meet_not_yet')) + ' <span class="count">' + m.others.length + '</span></h2>' +
        (m.others.length ? '<button class="btn small auto-btn" data-action="auto-assign"' + tipAttr(t('auto_tip')) + '>✦ ' + esc(t('auto_assign')) + ' <span class="beta">beta</span></button>' : '') +
        '<ul class="plain not-yet">' +
        m.others.map(function (it) {
          return '<li class="sev-' + it.sev + '"><div><b>' + esc(it.room) + '</b> ' + esc(it.title) + '<div>' + sevBadge(it.sev) + (it.voizeOnly ? ' ' + badge('voize', t('only_voize')) : '') + '</div></div>' +
            '<button class="btn small" data-action="meet-open" data-id="' + esc(it.id) + '">' + esc(t('meet_add_short')) + '</button></li>';
        }).join('') + '</ul></section>' +
      '<section class="panel" id="carried"><h2>' + esc(t('carried')) + ' <span class="count">' + m.carried.length + '</span></h2><ul class="plain">' +
        m.carried.map(function (c) {
          return '<li><b>' + esc(c.room) + '</b> ' + esc(c.text) + '<div class="muted">' + esc(c.fnTitle) + ' · ' + esc(t('open_days', { n: c.days })) + '</div></li>';
        }).join('') + '</ul></section>' +
      '<section class="panel" id="calls"><h2>' + esc(t('calls')) + ' <span class="count">' + m.calls.length + '</span></h2><ul class="plain calls">' +
        m.calls.map(function (c) {
          return '<li><span class="phone" aria-hidden="true">☎</span><div><b>' + esc(c.who) + '</b> <span class="muted">· ' + esc(c.room) + '</span><div>' + esc(c.why) + '</div>' +
            '<div class="muted">' + esc(c.fnTitle) + (c.item ? ' · <a href="#/evidence/' + encodeURIComponent(c.item) + '">' + esc(t('act_evidence')) + ' →</a>' : '') + '</div></div></li>';
        }).join('') + '</ul></section></aside></div>';
    view.innerHTML = h;
    drawRec();
  }

  /* ── AI meeting recorder: live transcript → tasks voize extracts → the leader confirms → voize Calendar ── */
  var rec = { state: 'idle', lines: [], shown: 0, tasks: [], keep: {}, fid: null, n: 0 };
  function mmss(sec) { return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  function drawRec() {
    var el = $('#rec'); if (!el) return;
    if (rec.fid && rec.fid !== fid()) rec = { state: 'idle', lines: [], shown: 0, tasks: [], keep: {}, fid: null, n: 0 };
    var head = '<header class="rec-h"><div><h2>' + esc(t('rec_title')) + '</h2><p class="muted small">' + esc(t('rec_sub')) + '</p></div>';
    var line = function (l) {
      return '<li class="' + (l.task != null ? 'has-task' : '') + '"><span class="rec-t">' + mmss(l.t) + '</span><b>' + esc(l.speaker.name) + '</b> <span class="muted small">' + esc(l.speaker.title) + '</span>' +
        '<p>' + esc(l.text) + (l.task != null ? ' <span class="rec-tag">✦ ' + esc(t('rec_task_hint')) + '</span>' : '') + '</p></li>';
    };
    if (rec.state === 'idle') {
      el.innerHTML = head + '<button class="btn rec-btn" data-action="rec-start">● ' + esc(t('rec_start')) + '</button></header>';
      return;
    }
    if (rec.state === 'recording') {
      var last = rec.lines[rec.shown - 1];
      el.innerHTML = head + '<div class="rec-live"><span class="rec-dot" aria-hidden="true"></span>' + esc(t('rec_live')) + ' · ' + mmss(last ? last.t : 0) +
        '<button class="btn rec-btn stop" data-action="rec-stop">■ ' + esc(t('rec_stop')) + '</button></div></header>' +
        '<ol class="rec-lines" aria-live="polite">' + rec.lines.slice(0, rec.shown).map(line).join('') + '</ol>' +
        (rec.shown >= rec.lines.length ? '<p class="muted small">' + esc(t('rec_wait')) + '</p>' : '');
      var ol = el.querySelector('.rec-lines'); if (ol) ol.scrollTop = ol.scrollHeight;
      return;
    }
    var transcript = '<details class="rec-tr"><summary>' + esc(t('rec_transcript', { n: rec.lines.length })) + '</summary><ol class="rec-lines">' + rec.lines.map(line).join('') + '</ol></details>';
    if (rec.state === 'extracting') { el.innerHTML = head + '</header>' + transcript + '<div class="loading small" role="status"><span class="spinner"></span>' + esc(t('rec_extracting')) + '</div>'; return; }
    if (rec.state === 'review') {
      var people = D.assignable;
      var nSel = rec.tasks.filter(function (x) { return rec.keep[x.key] !== false; }).length;
      el.innerHTML = head + '</header>' + transcript + '<h3 class="rec-found">✦ ' + esc(t('rec_found', { n: rec.tasks.length })) + '</h3>' +
        '<table class="su-t rec-tasks"><thead><tr><th></th><th>' + esc(t('rec_what')) + '</th><th>' + esc(t('rec_owner')) + '</th><th>' + esc(t('rec_due')) + '</th></tr></thead><tbody>' +
        rec.tasks.map(function (x) {
          var on = rec.keep[x.key] !== false;
          return '<tr class="' + (on ? '' : 'off') + '"><td><input type="checkbox" data-rec-keep="' + x.key + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(t('rec_keep')) + '"></td>' +
            '<td><input class="sf-i" data-rec-text="' + x.key + '" value="' + esc(x.text) + '"><div class="muted small">' + esc(t('room')) + ' ' + esc(x.room) + '</div></td>' +
            '<td><select class="sf-i" data-rec-fn="' + x.key + '">' + people.map(function (fn) { var p = A.local.person(fid(), fn); return '<option value="' + fn + '"' + (fn === x.fn ? ' selected' : '') + '>' + esc(p.name + ' · ' + p.title) + '</option>'; }).join('') + '</select></td>' +
            '<td><input class="sf-i" type="date" data-rec-due="' + x.key + '" value="' + esc(x.due) + '">' + (x.time ? '<div class="muted small">' + esc(x.time) + '</div>' : '') + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="rec-act"><button class="btn ghost" data-action="rec-reset">' + esc(t('mail_cancel')) + '</button><button class="btn primary" data-action="rec-add"' + (nSel ? '' : ' disabled') + '>' + esc(t('rec_add', { n: nSel })) + '</button></div>';
      return;
    }
    el.innerHTML = head + '<button class="btn small ghost" data-action="rec-reset">' + esc(t('rec_again')) + '</button></header>' + transcript +
      '<p class="ok-text">✓ ' + esc(t('rec_added', { n: rec.n })) + ' <a href="#/week/tasks">' + esc(t('rec_open_cal')) + ' →</a></p>';
  }
  function recTick() {
    if (rec.state !== 'recording' || !$('#rec')) return;
    if (rec.shown < rec.lines.length) { rec.shown++; drawRec(); setTimeout(recTick, 1100); }
  }

  /* ── Week ahead: a 7-day calendar starting today, with what still needs sorting out ── */
  var weekPage = 0, lastWeek = null, weekSub = 'week';
  function viewWeek(tok, view, arg) {
    weekSub = arg === 'tasks' ? 'tasks' : 'week';
    return A.getWeek(fid()).then(function (w) { if (tok !== token) return; lastWeek = w; drawWeek(); });
  }
  function isoDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function calHeader(w) {
    var open = w.tasks.filter(function (x) { return !x.done; }).length;
    return '<header class="page-h"><h1>' + esc(t('week_title')) + ' <span class="beta">beta</span></h1><p class="sub">' + esc(t('cal_sub')) + '</p></header>' +
      '<nav class="q-tabs sub-tabs" aria-label="' + esc(t('week_title')) + '">' + [['week', t('sub_week'), null, '#/week'], ['tasks', t('sub_tasks'), open, '#/week/tasks']].map(function (x) {
        return '<a href="' + x[3] + '" class="' + (weekSub === x[0] ? 'on' : '') + '"' + (weekSub === x[0] ? ' aria-current="page"' : '') + '>' + esc(x[1]) + (x[2] != null ? ' <span class="count">' + x[2] + '</span>' : '') + '</a>';
      }).join('') + '</nav>';
  }
  function taskRow(x, f) {
    var due = new Date(x.due + 'T12:00:00').toLocaleDateString(f.locale, { weekday: 'short', day: 'numeric', month: 'short' });
    return '<li class="task' + (x.done ? ' done' : '') + '"><button class="task-chk" data-action="task-done" data-id="' + esc(x.id) + '" aria-pressed="' + x.done + '" aria-label="' + esc(t('task_mark')) + '">' + (x.done ? '✓' : '') + '</button>' +
      '<div class="task-body"><p>' + esc(x.text) + '</p><div class="muted small">' + esc(x.owner.name + ' · ' + x.owner.title) + ' · ' + esc(due + (x.time ? ' ' + x.time : '')) + ' · ' + esc(x.source) +
      (x.item ? ' · <a href="#/evidence/' + encodeURIComponent(x.item) + '">' + esc(t('room')) + ' ' + esc(x.room) + ' →</a>' : x.room ? ' · ' + esc(t('room')) + ' ' + esc(x.room) : '') + '</div></div></li>';
  }
  function drawWeek() {
    var w = lastWeek, f = F(), view = $('#view'); if (!w) return;
    if (weekSub === 'tasks') {
      var g = { overdue: [], today: [], next: [], done: [] };
      w.tasks.forEach(function (x) { if (x.done) g.done.push(x); else if (x.due < w.today) g.overdue.push(x); else if (x.due === w.today) g.today.push(x); else g.next.push(x); });
      var h = calHeader(w);
      if (!w.tasks.length) h += '<p class="empty panel">' + esc(t('tasks_empty')) + ' <a href="#/meeting">' + esc(t('nav_meeting')) + ' →</a></p>';
      ['overdue', 'today', 'next', 'done'].forEach(function (k) {
        if (!g[k].length) return;
        h += '<section class="panel task-g task-' + k + '"><h2>' + esc(t('task_' + k)) + ' <span class="count">' + g[k].length + '</span></h2><ul class="plain tasks">' + g[k].map(function (x) { return taskRow(x, f); }).join('') + '</ul></section>';
      });
      view.innerHTML = h; return;
    }
    var start = new Date(w.today + 'T12:00:00'); start.setDate(start.getDate() + weekPage * 7);
    var days = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = new Date(start); d.setDate(d.getDate() + i); return d; });
    var fmt = function (d, o) { return d.toLocaleDateString(f.locale, o); };
    var range = fmt(days[0], { day: 'numeric', month: 'short' }) + ' – ' + fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' }) + (weekPage < 0 ? ' · ' + t('week_past') : '');
    var kinds = ['appt', 'lab', 'transport', 'task'];
    var ev = function (e) {
      return '<li class="cal-ev k-' + e.kind + (e.warn ? ' warn' : '') + (e.date < w.today ? ' past' : '') + '"><span class="cal-k">' + esc(t('k_' + e.kind)) + '</span>' +
        '<b>' + esc(e.room) + (e.name ? ' · ' + esc(e.name) : '') + '</b><span>' + esc(e.text) + '</span>' +
        (e.warn ? '<span class="cal-warn">⚠ ' + esc(e.warn) + '</span>' : '') + '</li>';
    };
    var tk = function (x) {
      var late = !x.done && x.due < w.today;
      return '<li class="cal-ev k-task' + (x.done ? ' done' : '') + (late ? ' late' : '') + '"><div class="cal-task">' +
        '<button class="task-chk sm" data-action="task-done" data-id="' + esc(x.id) + '" aria-pressed="' + x.done + '" aria-label="' + esc(x.done ? t('task_undo') : t('task_mark')) + '"' + tipAttr(x.done ? t('task_undo') : t('task_mark')) + '>' + (x.done ? '✓' : '') + '</button>' +
        '<div><span class="cal-k">' + esc(t('k_task')) + (x.time ? ' · ' + esc(x.time) : '') + (late ? ' · ' + esc(t('task_overdue')) : '') + '</span>' +
        '<b>' + esc(x.owner.name) + '</b><span>' + esc(x.text) + '</span></div></div></li>';
    };
    var todo = w.events.filter(function (e) { return e.warn && e.date >= w.today; });
    var h2 = calHeader(w) + '<div class="week-head"><div class="week-nav"><button class="btn small" data-action="week-nav" data-d="-1" aria-label="' + esc(t('week_prev')) + '">‹</button>' +
      '<span class="week-range">' + esc(range) + '</span>' +
      '<button class="btn small" data-action="week-nav" data-d="1" aria-label="' + esc(t('week_next')) + '">›</button>' +
      (weekPage ? '<button class="btn small ghost" data-action="week-nav" data-d="0">' + esc(t('week_today')) + '</button>' : '') + '</div></div>';
    if (todo.length) {
      h2 += '<section class="panel week-todo"><h2>⚠ ' + esc(t('week_todo_title')) + ' <span class="count">' + todo.length + '</span></h2><ul class="plain">' + todo.map(function (e) {
        return '<li><b>' + esc(fmt(new Date(e.date + 'T12:00:00'), { weekday: 'short', day: 'numeric', month: 'short' })) + '</b> · ' + esc(e.room) + (e.name ? ' ' + esc(e.name) : '') + ' · ' + esc(e.text) + ' <span class="badge warn">' + esc(e.warn) + '</span></li>';
      }).join('') + '</ul></section>';
    }
    h2 += '<div class="cal" role="grid" aria-label="' + esc(range) + '">' + days.map(function (d) {
      var key = isoDay(d), list = w.events.filter(function (e) { return e.date === key; }), tl = w.tasks.filter(function (x) { return x.due === key; }), today = key === w.today;
      var we = d.getDay() === 0 || d.getDay() === 6;
      return '<section class="cal-day' + (today ? ' today' : '') + (we ? ' weekend' : '') + '" role="gridcell" aria-label="' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })) + '">' +
        '<header><span class="cal-wd">' + esc(fmt(d, { weekday: 'short' })) + '</span><span class="cal-d">' + d.getDate() + '</span>' + (today ? '<span class="cal-today">' + esc(t('week_today')) + '</span>' : '') + '</header>' +
        (list.length || tl.length ? '<ul class="cal-list">' + tl.map(tk).join('') + list.map(ev).join('') + '</ul>' : '<p class="cal-none">' + esc(t('week_none')) + '</p>') + '</section>';
    }).join('') + '</div>' +
      '<p class="cal-legend">' + kinds.map(function (k) { return '<span class="cal-k k-' + k + '">' + esc(t('k_' + k)) + '</span>'; }).join(' ') + '</p>';
    view.innerHTML = h2;
  }

  /* ── Reports: start from a template, change its dimensions, preview, save ── */
  var RECIPIENTS = ['nursing_lead', 'unit_lead', 'medical_lead', 'quality_lead', 'facility_director', 'dietitian'];
  /* Ask voize › Saved reports and Templates: each saved report can be run now or edited; any template can be run once without saving.
     The builder (template → dimensions → live preview → save) has its own page: #/reports/new, #/reports/<id> to edit. */
  var runs = {}, pendingTpl = null, editingId = null, justSaved = null;
  function viewReports(view, arg) {
    if (arg === 'new' || (arg && /^r\d+$/.test(arg))) return viewBuilder(view, arg);
    editingId = null;
    /* Ask voize: the assistant is the page; saved reports and templates are secondary sub-pages */
    var sub = arg === 'saved' ? 'saved' : arg === 'templates' ? 'templates' : 'ask';
    var f = F(), reps = A.local.listReports(fid());
    var nTpl = D.templates.filter(function (x) { return x.layer !== 'market' || x.market === f.market; }).length;
    var h = '<header class="page-h ask-head"><h1>' + esc(t('rep_title')) + '</h1>' + (sub === 'ask' ? '' : '<p class="sub">' + esc(t(sub === 'saved' ? 'rep_sub_saved' : 'rep_sub_tpl')) + '</p>') + '</header>' +
      '<nav class="q-tabs sub-tabs" aria-label="' + esc(t('rep_title')) + '">' + [['ask', '✦ ' + t('sub_ask'), null, '#/reports'], ['saved', t('sub_saved'), reps.length, '#/reports/saved'], ['templates', t('sub_tpl'), nTpl, '#/reports/templates']].map(function (x) {
        return '<a href="' + x[3] + '" class="' + (sub === x[0] ? 'on' : '') + '"' + (sub === x[0] ? ' aria-current="page"' : '') + '>' + esc(x[1]) + (x[2] != null ? ' <span class="count">' + x[2] + '</span>' : '') + '</a>';
      }).join('') + '</nav>';
    if (sub === 'ask') {
      view.innerHTML = h + '<section class="panel ask-panel" id="ask-panel"></section>';
      drawAsk(); var inp = $('#ask-input'); if (inp && !chat.busy) inp.focus({ preventScroll: true });
      return;
    }
    if (sub === 'saved') {
      view.innerHTML = h + '<div class="rep-h2"><a class="btn primary" href="#/reports/new" data-action="new-report">＋ ' + esc(t('rep_new')) + '</a></div>' +
        '<section id="saved-list" class="rep-list">' + (reps.length ? reps.map(savedCard).join('') :
          '<div class="panel rep-empty"><h3>' + esc(t('rep_empty')) + '</h3><p class="muted">' + esc(t('rep_empty_sub')) + '</p></div>') + '</section>';
      return;
    }
    view.innerHTML = h + '<section class="panel tpl-once" id="templates-once"><p class="muted">' + esc(t('tip_templates')) + '</p><div id="tpl-grid" class="tpl-grid"></div></section>';
    var fAtStart = fid();
    A.getTemplates(fAtStart).then(function (list) {
      if (fAtStart !== fid() || !$('#tpl-grid')) return;
      $('#tpl-grid').innerHTML = list.map(function (x) {
        var k = 'tpl:' + x.id;
        return '<article class="tcard' + (runs[k] ? ' has-run' : '') + '" data-tpl="' + esc(x.id) + '"><header><b>' + esc(x.name) + '</b><span class="badge layer">' + esc(t('layer_' + x.layer)) + '</span></header>' +
          '<p class="muted small">' + esc(x.desc) + '</p><div class="tcard-act">' +
          '<button class="btn small primary" data-action="run-tpl" data-id="' + esc(x.id) + '"' + tipAttr(t('tip_run_tpl')) + '>▶ ' + esc(t('run_tpl')) + '</button>' +
          '<button class="btn small" data-action="customize" data-id="' + esc(x.id) + '"' + tipAttr(t('tip_customize')) + '>' + esc(t('customize')) + '</button></div>' +
          '<div class="run-slot" id="run-' + esc(k.replace(/[^a-z0-9-]/gi, '_')) + '">' + runOut(k) + '</div></article>';
      }).join('');
    });
  }
  function runKey(k) { return 'run-' + k.replace(/[^a-z0-9-]/gi, '_'); }
  function runOut(k) {
    var r = runs[k]; if (!r) return '';
    if (r === 'loading') return '<div class="loading small" role="status"><span class="spinner"></span>' + esc(t('agent_working')) + '</div>';
    return '<div class="run-out"><div class="run-h"><span>' + esc(t('run_h', { time: F().loadedAt })) + '</span><button class="icon-x" data-action="run-close" data-key="' + esc(k) + '" aria-label="' + esc(t('run_close')) + '">✕</button></div>' +
      '<div class="preview">' + reportResult(r, false) + '</div></div>';
  }
  function drawRun(k) {
    var el = document.getElementById(runKey(k)); if (!el) return;
    el.innerHTML = runOut(k);
    var card = el.closest('.saved-card, .tcard'); if (card) card.classList.toggle('has-run', !!runs[k]);  /* an open result gets the full width */
  }
  function savedCard(r) {
    return '<article class="card report saved-card' + (justSaved === r.id ? ' just-saved' : '') + (runs['rep:' + r.id] ? ' has-run' : '') + '" data-report="' + esc(r.id) + '">' +
      '<header class="card-h"><span class="rname">' + esc(r.def.name) + '</span><span class="badges">' + layerBadge(r) + '</span></header>' +
      '<p class="muted">' + esc(A.local.describeDefinition(r.def, fid())) + '</p>' +
      '<div class="card-actions"><button class="btn primary" data-action="run-report" data-id="' + esc(r.id) + '"' + tipAttr(t('tip_run_now')) + '>▶ ' + esc(t('run_now')) + '</button>' +
        '<a class="btn" href="#/reports/' + esc(r.id) + '">' + esc(t('edit')) + '</a>' +
        '<button class="btn ghost" data-action="del-report" data-id="' + esc(r.id) + '">' + esc(t('delete')) + '</button></div>' +
      '<div class="run-slot" id="' + runKey('rep:' + r.id) + '">' + runOut('rep:' + r.id) + '</div></article>';
  }
  function runDefinition(k, defPromise) {
    runs[k] = 'loading'; drawRun(k);
    return defPromise.then(function (def) { return A.previewReport(def, fid()); }).then(function (p) { runs[k] = p; drawRun(k); });
  }


  /* ── Ask the assistant (free text): understand → clarify with chips → answer → save as report ── */
  var chat = { msgs: [], queue: [], def: null, busy: false, stage: null };
  function chatPush(who, html, chips) { chat.msgs.push({ who: who, html: html, chips: chips || null }); }
  function chipsHtml(list) {
    return '<div class="as-chips show chat-chips">' + list.map(function (c, i) {
      return '<button type="button" class="as-chip' + (c.cls ? ' ' + c.cls : '') + '" style="--i:' + i + '" data-action="' + c.action + '"' +
        (c.dim ? ' data-dim="' + esc(c.dim) + '"' : '') + ' data-v="' + esc(c.v) + '" data-label="' + esc(c.label) + '">' + esc(c.label) + '</button>';
    }).join('') + '</div>';
  }
  function drawAsk() {
    var el = $('#ask-panel'); if (!el) return;
    if (!chat.msgs.length) {
      chatPush('agent', '<p>' + esc(t('ask_hello')) + '</p>', [t('ex_1'), t('ex_2'), t('ex_3'), t('ex_4')].map(function (x) { return { action: 'ask-ex', v: x, label: x }; }));
    }
    var last = chat.msgs.length - 1;
    el.innerHTML = '<header class="ask-h"><div class="as-avatar" aria-hidden="true">✦</div><div><div class="as-name">voize</div><p class="muted small">' + esc(t('ask_sub')) + '</p></div>' +
        (chat.msgs.length > 1 ? '<button class="btn small ghost" data-action="ask-reset">' + esc(t('ask_reset')) + '</button>' : '') + '</header>' +
      '<div class="chat" id="chat" aria-live="polite">' + chat.msgs.map(function (m, i) {
        return '<div class="msg ' + m.who + '">' + m.html + (m.chips && i === last && !chat.busy ? chipsHtml(m.chips) : '') + '</div>';
      }).join('') + (chat.busy ? '<div class="msg agent typing"><span></span><span></span><span></span></div>' : '') + '</div>' +
      '<form class="ask-row" onsubmit="return false"><input id="ask-input" type="text" autocomplete="off" placeholder="' + esc(t('ask_ph')) + '" aria-label="' + esc(t('ask_title')) + '">' +
      '<button class="btn primary" data-action="ask-send">' + esc(t('ask_btn')) + '</button></form>';
    var c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
  }
  function askSend(text) {
    text = String(text || '').trim(); if (!text || chat.busy) return;
    chatPush('me', '<p>' + esc(text) + '</p>'); chat.busy = true; chat.queue = []; chat.def = null; chat.stage = null; drawAsk();
    A.askQuestion(text, fid()).then(function (r) {
      chat.busy = false;
      if (!r.ok) {
        chatPush('agent', '<p>' + esc(r.reason) + '</p><p class="muted small">' + esc(t('try_these')) + '</p>', r.examples.map(function (x) { return { action: 'ask-ex', v: x, label: x }; }));
        return drawAsk();
      }
      chat.def = r.def; chat.queue = r.questions.slice();
      chatPush('agent', '<p>' + esc(t('ask_got', { name: r.tplName })) + '</p>' + r.notes.map(function (n) { return '<p class="ask-note">⚠ ' + esc(n) + '</p>'; }).join(''));
      nextQuestion();
    });
  }
  function nextQuestion() {
    if (!chat.queue.length) return askAnswer();
    var q = chat.queue[0];
    var chips = q.options.map(function (o, i) { return { action: 'ask-opt', dim: q.dim, v: o.v, label: o.label + (i === 0 ? ' · ' + t('ask_default') : ''), cls: i === 0 ? 'def' : '' }; });
    if (chat.queue.length > 1) chips.push({ action: 'ask-defaults', v: '', label: t('ask_use_defaults'), cls: 'ghost' });
    chatPush('agent', '<p>' + esc(q.text) + '</p>', chips); drawAsk();
  }
  function askAnswer() {
    chat.busy = true; drawAsk();
    A.previewReport(JSON.parse(JSON.stringify(chat.def)), fid()).then(function (p) {
      chat.busy = false; chat.stage = 'answered';
      chatPush('agent', '<p>' + esc(t('ans_intro')) + '</p><p class="muted small">' + esc(A.local.describeDefinition(chat.def, fid())) + '</p><div class="preview ans">' + reportResult(p, false) + '</div>',
        [{ action: 'ask-save', v: '', label: '💾 ' + t('act_save_rep'), cls: 'def' }, { action: 'ask-adjust', v: '', label: '✎ ' + t('act_adjust') }, { action: 'ask-reset', v: '', label: t('act_new_q'), cls: 'ghost' }]);
      drawAsk();
    });
  }
  function askOpt(el) {
    var dim = el.dataset.dim, v = el.dataset.v, d = chat.def;
    chatPush('me', '<p>' + esc(el.dataset.label.replace(/ · .*$/, '')) + '</p>');
    if (dim === 'scope') d.scope = v;
    else if (dim === 'cond') d.cond = parseFloat(v);
    else if (dim === 'win') d.win = parseFloat(v);
    else if (dim === 'resident') d.residents = [v];
    chat.queue.shift(); nextQuestion();
  }

  function viewBuilder(view, arg) {
    var edit = arg !== 'new', rep = edit ? A.local.listReports(fid()).filter(function (x) { return x.id === arg; })[0] : null;
    if (edit && !rep) { location.hash = '#/reports/saved'; return; }
    if (edit && editingId !== arg) { editingId = arg; draft = JSON.parse(JSON.stringify(rep.def)); previewState = null; previewBusy = false; saveMsg = null; }
    if (!edit && editingId) { editingId = null; draft = null; previewState = null; }
    var h = '<p class="crumb"><a href="#/reports/saved">' + esc(t('rep_back')) + '</a></p>' +
      '<header class="page-h"><h1>' + esc(edit ? t('rep_edit') : t('rep_new')) + '</h1><p class="sub">' + esc(t('rep_sub')) + '</p></header>' +
      '<div class="rep-grid' + (edit ? ' no-side' : '') + '"><div class="rep-main"><section class="panel" id="def-panel"></section></div>' +
      (edit ? '' : '<aside class="rep-side"><section class="panel" id="templates"></section></aside>') + '</div>';
    view.innerHTML = h;
    if (!edit && pendingTpl) { var id = pendingTpl; pendingTpl = null; pickTemplate(id); } else drawDef();
    if (edit) return;
    var fAtStart = fid();
    A.getTemplates(fAtStart).then(function (list) {
      if (fAtStart !== fid() || !$('#templates')) return;
      $('#templates').innerHTML = '<h2>' + esc(t('templates')) + ' ' + info(t('tip_templates')) + '</h2><p class="muted small">' + esc(t('tpl_hint')) + '</p>' +
        ['core', 'market', 'operator', 'facility'].map(function (l) {
          var g = list.filter(function (x) { return x.layer === l; });
          if (!g.length) return '';
          return '<div class="tpl-group"><h4>' + esc(t('layer_' + l)) + '</h4>' + g.map(function (x) {
            return '<button class="tpl' + (draft && draft.tplId === x.id ? ' on' : '') + '" data-action="tpl" data-id="' + esc(x.id) + '"><b>' + esc(x.name) + '</b><small>' + esc(x.desc) + '</small></button>';
          }).join('') + '</div>';
        }).join('');
    });
  }
  function drawSaved() { if (route().name === 'reports' && route().arg === 'saved') viewReports($('#view'), 'saved'); }

  function drawDef() {
    var el = $('#def-panel'); if (!el) return;
    if (draft === 'loading') { loading(el, true); return; }
    if (!draft) { el.innerHTML = '<div class="empty-def"><h3>' + esc(t('pick_tpl')) + '</h3><p class="muted">' + esc(t('pick_tpl_sub')) + '</p></div>'; return; }
    var d = draft, f = F(), tp = A.local.template(d.tplId);
    var opt = function (v, label, cur) { return '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(label) + '</option>'; };
    var row = function (label, html, id, tip) { return '<div class="frow"' + (id ? ' id="' + id + '"' : '') + '><label>' + esc(label) + (tip ? ' ' + info(tip) : '') + '</label><div class="inline">' + html + '</div></div>'; };
    var checks = function (name, all, cur, labelFn) {
      return '<div class="checks">' + all.map(function (v) {
        return '<label class="chk"><input type="checkbox" name="' + name + '" value="' + esc(v) + '"' + (cur.indexOf(v) >= 0 ? ' checked' : '') + '> ' + esc(labelFn(v)) + '</label>';
      }).join('') + '</div>';
    };
    var res = A.local.residents(fid());
    var h = '<div class="def-split"><form id="def-form" class="def" onsubmit="return false"><h3>' + esc(t('def_title')) + '</h3>' +
      '<p class="muted">' + esc(t('based_on', { name: I.pick(tp.name, f.lang), layer: t('layer_' + tp.layer) })) + '</p>' +
      row(t('f_name'), '<input name="name" value="' + esc(d.name) + '">', null, t('tip_name'));
    if (d.kind === 'history') {
      h += row(t('f_resident'), '<select name="resident">' + res.map(function (r) { return opt(r.room, r.room + ' · ' + r.name + ' · ' + r.unit, d.residents[0]); }).join('') + '</select>', null, t('tip_resident'));
    } else {
      h += row(t('f_scope'), '<select name="scope">' + opt('all', t('who_all'), d.scope) + f.units.map(function (u) { return opt(u, u, d.scope); }).join('') + '</select>', null, t('tip_scope'));
    }
    if (d.kind === 'list' && d.cond != null) {
      var unit = (d.intent === 'intake' || d.intent === 'weight') ? '%' : '';
      h += row(t('f_threshold'), esc(t('cond_' + d.intent)) + ' <input type="number" name="cond" min="0" step="any" value="' + esc(d.cond) + '"> ' + esc(unit) +
        '<span class="hint">🔒 ' + esc(t('strict_hint', { dir: t(tp.def.strict === 'down' ? 'dir_le' : 'dir_ge'), base: tp.def.cond + unit, layer: t('layer_' + tp.layer) })) + '</span>', 'f-threshold', t('tip_threshold'));
    }
    if (d.kind === 'list' && !d.cond && d.intent) h += row(t('f_condition'), esc(t('cond_' + d.intent)));
    if (d.winOptions) {
      h += row(t('f_window'), '<select name="win">' + d.winOptions.map(function (w) { return opt(w, d.winUnit === 'h' ? t('win_hours', { n: w }) : t('win_days').replace('…', w), d.win); }).join('') + '</select>', 'f-window', t('tip_window'));
    } else {
      var winKey = d.winUnit === 'consec' ? null : (d.winUnit === 'next' ? 'win_next' : 'win_days');
      h += row(t('f_window'), winKey ? t(winKey).split('…').map(esc).join('<input type="number" name="win" min="1" max="90" value="' + esc(d.win) + '">')
        : '<input type="number" name="win" min="1" max="14" value="' + esc(d.win) + '"> ' + esc(t('win_consec')), 'f-window', t('tip_window'));
    }
    if (d.kind === 'brief') h += row(t('f_sections'), checks('sections', D.briefSections, d.sections, function (s) { return t('sec_' + s); }), null, t('tip_sections'));
    if (d.kind === 'changes') h += row(t('f_sections'), checks('sections', D.changeSections, d.sections, function (k) { return t(k); }), null, t('tip_sections'));
    if (d.kind === 'history') h += row(t('f_sections'), checks('sections', D.historySections, d.sections, function (s) { return t('hist_s_' + s); }), null, t('tip_sections'));
    if (d.kind === 'list') {
      h += row(t('f_residents'), '<details class="pick"' + (d.residents.length ? ' open' : '') + '><summary>' + esc(d.residents.length ? t('n_residents', { n: d.residents.length }) : t('res_all')) + '</summary>' +
        checks('residents', res.map(function (r) { return r.room; }), d.residents, function (room) { var r = res.filter(function (x) { return x.room === room; })[0]; return room + ' ' + r.name; }) + '</details>', null, t('tip_residents'));
    }
    h += row(t('f_schedule'), '<select name="schedule">' + ['daily', 'mondays', 'change', 'demand'].map(function (s) { return opt(s, t('sched_' + s), d.schedule); }).join('') + '</select>', 'f-schedule', t('tip_schedule'));
    h += row(t('f_recipients'), checks('recipients', RECIPIENTS, d.recipients, function (fn) { return role(fn) + (fn === f.user.fn ? ' (' + t('me') + ')' : ''); }), null, t('tip_recipients'));
    var editRep = editingId ? A.local.listReports(fid()).filter(function (x) { return x.id === editingId; })[0] : null;
    h += (editRep
      ? '<div class="save"><button type="button" class="btn primary" data-action="save" data-scope="' + editRep.scope + '">' + esc(t('save_changes')) + '</button>' +
        '<a class="btn ghost" href="#/reports/saved">' + esc(t('mail_cancel')) + '</a> ' + layerBadge(editRep) + '</div>'
      : '<div class="save"><span>' + esc(t('save_as')) + ' ' + info(t('tip_save')) + '</span>' +
        '<button type="button" class="btn" data-action="save" data-scope="personal">' + esc(t('scope_personal')) + '</button>' +
        '<button type="button" class="btn" data-action="save" data-scope="facility">' + esc(t('scope_facility')) + '</button>' +
        '<button type="button" class="btn" data-action="save" data-scope="group">' + esc(t('scope_group')) + '</button></div>') +
      '<p id="save-msg" class="' + (saveMsg && saveMsg.ok ? 'ok-text' : saveMsg ? 'warn-text' : '') + '">' + esc(saveMsg ? saveMsg.text : '') + '</p></form>' +
      /* the preview is the point: always visible, updated live as the leader changes the definition */
      '<section class="live-prev" aria-live="polite"><header class="lp-h"><span class="lp-dot" aria-hidden="true"></span><b>' + esc(t('lp_title')) + '</b> ' + info(t('tip_preview')) +
        '<span class="lp-sub">' + esc(t('lp_sub')) + '</span><button type="button" class="btn small lp-btn" data-action="refresh-preview"' + tipAttr(t('tip_refresh')) + '>↻ ' + esc(t('lp_refresh')) + '</button></header><div id="preview-result"></div></section></div>';
    el.innerHTML = h;
    drawPreview();
    if (!previewState && !previewBusy) schedulePreview(0);
  }

  function drawPreview() {
    var el = $('#preview-result'); if (!el) return;
    var lp = el.closest('.live-prev'); if (lp) lp.classList.toggle('updating', previewBusy);
    if (!previewState || previewState === 'loading') { loading(el, true); return; }
    /* Shown as the card it will become in Today: name and every dimension (window, units, schedule, recipients) are
       reflected at once; the agent's result below updates after a short pause. The last result stays while it recomputes. */
    var head = draft && draft !== 'loading'
      ? '<header class="card-h"><span class="rname">' + esc(draft.name || '—') + '</span></header><p class="muted lp-desc">' + esc(A.local.describeDefinition(draft, fid())) + '</p>' : '';
    el.innerHTML = '<div class="preview">' + head + reportResult(previewState, false) + '</div>';
  }
  function flashPreview() { var el = $('#preview-result'); if (!el) return; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  var previewTimer = null, previewBusy = false, previewSeq = 0;
  function schedulePreview(ms) {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () { runPreview(null); }, ms == null ? 450 : ms);
  }

  /* Renders a report result: full (preview, Ask voize) or compact */
  function reportResult(p, compact) {
    if (!p.ok && p.reason) return '<p class="warn-text" role="alert">⊘ ' + esc(p.reason) + '</p>';
    if (p.kind === 'brief') {
      var h = '<b>' + esc(t('brief_count', { n: p.count, h: p.win })) + '</b>';
      h += '<div class="bsecs">' + p.sections.map(function (s) {
        return '<div class="bsec"><h4>' + esc(t('sec_' + s.id)) + ' <span class="count">' + s.lines.length + '</span></h4>' +
          (compact ? '' : (s.lines.length ? '<ul class="matches">' + s.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' : '<p class="muted small">' + esc(t('none')) + '</p>')) + '</div>';
      }).join('') + '</div>';
      if (p.earlier.length) h += '<div class="bsec earlier"><h4>' + esc(t('brief_earlier', { h: p.win - 24 })) + ' <span class="count">' + p.earlier.length + '</span></h4>' +
        (compact ? '' : '<ul class="matches">' + p.earlier.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>') + '</div>';
      return h;
    }
    if (p.kind === 'history') return historyResult(p, compact);
    if (p.kind === 'changes') {
      return '<b>' + esc(t('chg_count', { n: p.count, h: p.win })) + '</b><div class="changes rep-changes">' + p.groups.map(function (g) {
        return '<div class="chg' + (g.lines.length ? '' : ' none') + '"><div class="chg-top"><span class="chg-n">' + g.lines.length + '</span><span class="chg-l">' + esc(t(g.id)) + '</span></div>' +
          (!compact && g.lines.length ? '<ul>' + g.lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
      }).join('') + '</div>' + (p.note ? '<p class="muted small">' + esc(p.note) + '</p>' : '');
    }
    return '<b>' + esc(p.count === 1 ? t('matches_one') : p.count ? t('matches', { n: p.count }) : t('no_matches')) + '</b>' +
      (p.count ? '<ul class="matches">' + p.matches.map(function (m) { return '<li><b>' + esc(m.room) + '</b> ' + esc(m.name) + ' <span class="muted">· ' + esc(m.unit) + ' · ' + esc(m.detail) + '</span></li>'; }).join('') + '</ul>' : '') +
      (p.note ? '<p class="muted">' + esc(p.note) + '</p>' : '');
  }

  /* Small single-series charts: one hue, 2px line, end dot, hover titles; bars with 2px gaps */
  function sparkLine(points, fmt) {
    var W = 240, H = 56, P = 6, n = points.length;
    var vs = points.map(function (p) { return p.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    var pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
    var x = function (i) { return P + i * (W - 2 * P) / Math.max(1, n - 1); }, y = function (v) { return H - P - (v - lo) / (hi - lo) * (H - 2 * P); };
    var path = points.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1); }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(fmt(points[0].v) + ' → ' + fmt(points[n - 1].v)) + '">' +
      '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + (H - 1) + '" y2="' + (H - 1) + '" class="axis"/>' +
      '<path d="' + path + '" class="ln"/>' +
      '<circle cx="' + x(n - 1) + '" cy="' + y(points[n - 1].v) + '" r="4" class="dot"/>' +
      points.map(function (p, i) { return '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="8" class="hit"><title>' + esc(p.label + ': ' + fmt(p.v)) + '</title></circle>'; }).join('') +
      '</svg>';
  }
  function sparkBars(items) {
    var W = 240, H = 56, n = items.length, gap = 2, bw = (W - gap * (n - 1)) / n;
    var hi = Math.max(1, Math.max.apply(null, items.map(function (b) { return b.v; })));
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(items.map(function (b) { return b.v; }).join(', ')) + '">' +
      '<line x1="0" x2="' + W + '" y1="' + (H - 1) + '" y2="' + (H - 1) + '" class="axis"/>' +
      items.map(function (b, i) {
        var bh = b.v ? Math.max(3, b.v / hi * (H - 8)) : 0, x = i * (bw + gap);
        return '<g><rect x="' + x.toFixed(1) + '" y="' + (H - 1 - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="2" class="bar"/>' +
          '<rect x="' + x.toFixed(1) + '" y="0" width="' + bw.toFixed(1) + '" height="' + H + '" class="hit"><title>' + esc(t('week_of', { d: b.label }) + ': ' + b.v) + '</title></rect></g>';
      }).join('') + '</svg>';
  }
  function historyResult(p, compact) {
    if (p.missing) return '<p class="muted">' + esc(t('no_matches')) + '</p>';
    var on = function (s) { return p.sections.indexOf(s) >= 0; };
    var kg = function (v) { return v.toLocaleString(F().locale, { maximumFractionDigits: 1 }) + ' kg'; }, pct = function (v) { return v + ' %'; };
    var h = '<div class="hist-head"><b>' + esc(p.room + ' · ' + p.name) + '</b> <span class="muted">· ' + esc(p.unit) + ' · ' + esc(p.care.level) + '</span></div>' +
      '<ul class="trends">' + p.trends.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (compact) return h;
    var tiles = [];
    var tile = function (title, value, chart, foot) { return '<div class="tile"><div class="tile-h"><span>' + esc(title) + '</span><b>' + esc(value) + '</b></div>' + chart + '<div class="tile-f muted">' + esc(foot) + '</div></div>'; };
    var W = p.weight.points;
    if (on('weight')) tiles.push(tile(t('hist_s_weight'), kg(W[W.length - 1].v), sparkLine(W, kg), t('hist_f_weight', { a: kg(W[0].v), d: W[0].label, v: p.weight.change30 })));
    if (on('intake')) tiles.push(tile(t('hist_s_intake'), pct(p.intake.points[13].v), sparkLine(p.intake.points, pct), t('hist_f_intake')));
    if (on('falls')) tiles.push(tile(t('hist_s_falls'), String(p.falls.total), sparkBars(p.falls.weeks), t('hist_f_weeks', { n: p.falls.weeks.length })));
    if (on('refusals')) tiles.push(tile(t('hist_s_refusals'), String(p.refusals.total), sparkBars(p.refusals.weeks), t('hist_f_weeks', { n: p.refusals.weeks.length })));
    if (on('care')) tiles.push(tile(t('hist_s_care'), t('hist_gap', { v: p.care.gap }), sparkLine(p.care.gapWeeks, function (v) { return t('hist_gap', { v: v }); }), p.care.level));
    if (on('family')) tiles.push(tile(t('hist_s_family'), String(p.family.signals), '', t('hist_f_family')));
    h += '<div class="tiles">' + tiles.join('') + '</div>';
    if (on('events')) {
      h += '<h4 class="ev-h">' + esc(t('hist_s_events')) + ' <span class="count">' + p.events.length + '</span></h4><ol class="timeline">' + p.events.map(function (e) {
        return '<li class="' + e.sys + '"><div class="tl-meta"><span class="src ' + e.sys + '">' + esc(e.sys === 'voize' ? 'voize' : 'EHR') + '</span> ' + esc(e.when) + ' · ' + esc(e.kind) + '</div>' +
          (e.text ? '<p>“' + esc(e.text) + '”</p>' + (e.label ? '<p class="muted small">' + esc(t('hist_ehr_label', { l: e.label })) + '</p>' : '') : '<p>' + esc(e.label) + '</p>') + '</li>';
      }).join('') + '</ol>';
    }
    return h;
  }

  function readForm() {
    var form = $('#def-form'); if (!form || !draft || draft === 'loading') return;
    var els = form.elements, vals = function (name) { return Array.prototype.filter.call(form.querySelectorAll('input[name="' + name + '"]'), function (x) { return x.checked; }).map(function (x) { return x.value; }); };
    if (els.name) draft.name = els.name.value;
    if (els.scope) draft.scope = els.scope.value;
    if (els.resident) draft.residents = [els.resident.value];
    if (els.schedule) draft.schedule = els.schedule.value;
    if (els.cond) draft.cond = parseFloat(els.cond.value);
    if (els.win) draft.win = parseInt(els.win.value, 10) || 1;
    if (form.querySelector('input[name="sections"]')) draft.sections = vals('sections');
    if (form.querySelector('input[name="residents"]')) draft.residents = vals('residents');
    draft.recipients = vals('recipients');
  }

  function pickTemplate(id) {
    draft = 'loading'; previewState = null; previewBusy = false; previewSeq++; saveMsg = null; drawDef();
    Array.prototype.forEach.call(document.querySelectorAll('.tpl'), function (b) { b.classList.toggle('on', b.dataset.id === id); });
    var fAtStart = fid();
    return A.newDefinition(id, fAtStart).then(function (d) {
      if (fAtStart !== fid()) return;
      draft = d; drawDef();
    });
  }

  /* ── Rules ── */
  function viewRules(tok, view, quiet) {
    /* no spinner: the page opens with the agent's prepared results */
    return A.getRules(fid()).then(function (r) {
      if (tok !== token) return;
      lastRules = r; drawRules();
    });
  }

  /* ── Rules: one list of what applies in this home. Each rule once, with where it comes from.
     Tabs filter by meaning (locked, inherited, added here, made stricter) plus a change history. ── */
  var rulesTab = 'all', rulesLevel = null, openRule = null;
  var RULE_TOPIC = { 'core.med_hold': 'med', 'us.prn': 'med', 'de.prn': 'med', 'fr.restraint': 'med', 'op.pain': 'med',
    'core.fall_anticoag': 'falls', 'op.fall_family': 'falls', 'op.near_miss': 'falls', 'fac.night': 'falls',
    'core.diet_texture': 'nutrition', 'op.weight': 'nutrition',
    'core.infection': 'health', 'us.skin': 'health', 'de.skin': 'health', 'fr.skin': 'health',
    'op.family': 'family',
    'core.contradiction': 'docs', 'core.source': 'docs', 'op.reconcile': 'docs', 'us.code': 'docs', 'de.code': 'docs', 'fr.code': 'docs',
    'us.care': 'revenue', 'de.care': 'revenue', 'fr.care': 'revenue' };
  var TOPICS = ['med', 'falls', 'nutrition', 'health', 'family', 'docs', 'revenue'];
  function levelShort(l) { var f = F(); return l === 'core' ? t('layer_core') : l === 'market' ? f.marketPack.name : l === 'operator' ? f.operator.name : l === 'facility' ? t('rl_home') : t('rl_you'); }
  function ruleKind(r) {
    if (r.locked) return 'locked';
    if (r.overrides.length) return 'stricter';
    if (r.layer === 'facility' || r.layer === 'personal') return 'added';
    return 'inherited';
  }
  function ruleSource(r) {
    var k = ruleKind(r);
    if (k === 'locked') return '<span class="rk rk-locked"' + tipAttr(t('tip_locked')) + '>🔒 ' + esc(t('rl_locked')) + '</span>';
    if (k === 'added') return '<span class="rk rk-added"' + tipAttr(t('tip_l_facility')) + '>＋ ' + esc(t('rl_added')) + '</span>';
    if (k === 'stricter') {
      var trail = esc(levelShort(r.layer)) + ' <s>' + esc(r.base) + '</s>';
      r.overrides.forEach(function (o) { trail += ' → ' + esc(levelShort(o.layer)) + ' <b>' + esc(o.value) + '</b>'; });
      return '<span class="rk rk-stricter"' + tipAttr(t('tip_base')) + '>↓ ' + esc(t('rl_stricter')) + '</span><span class="rk-trail">' + trail + '</span>';
    }
    return '<span class="rk rk-inherited"' + tipAttr(t('tip_inherit')) + '>' + esc(t('rl_inherited', { from: levelShort(r.layer) })) + '</span>';
  }
  function ruleImpact(r, v) {
    if (r.id !== 'op.weight' || v == null || isNaN(v)) return t('rl_ed_impact');
    var res = A.local.residents(fid());
    var n = res.filter(function (x) { return -x.weight30 >= v; }).length, m = res.filter(function (x) { return -x.weight30 >= r.valueNum; }).length;
    return t('rl_ed_impact_w', { n: n, m: m });
  }
  function ruleRow(r) {
    var k = ruleKind(r), open = openRule === r.id, editing = editingRule === r.id;
    var action = '';
    if (r.hasParam && !r.locked) {
      if (k === 'stricter') action = '<button class="btn small" data-action="rule-edit" data-id="' + esc(r.id) + '"' + tipAttr(t('tip_edit')) + '>' + esc(t('rl_edit')) + '</button>' +
        r.overrides.map(function (o) { return '<button class="btn small ghost" data-action="rule-revert" data-id="' + esc(r.id) + '" data-layer="' + o.layer + '"' + tipAttr(t('tip_revert')) + '>' + esc(t('rl_revert')) + '</button>'; }).join('');
      else action = '<button class="btn small" data-action="rule-edit" data-id="' + esc(r.id) + '"' + tipAttr(t('tip_edit')) + '>' + esc(k === 'added' ? t('rl_edit') : t('rl_make')) + '</button>';
    }
    var h = '<div class="rrow rk-' + k + (open ? ' open' : '') + '" data-rule="' + esc(r.id) + '">' +
      '<button class="rrow-main" data-action="rule-open" data-id="' + esc(r.id) + '" aria-expanded="' + open + '">' +
        '<span class="chev" aria-hidden="true"></span><span class="rrow-name">' + esc(r.name) + (r.ref ? ' <span class="ref">' + esc(r.ref) + '</span>' : '') + '</span>' +
        '<span class="rrow-val">' + esc(r.value) + '</span></button>' +
      '<span class="rrow-src">' + ruleSource(r) + '</span><span class="rrow-act">' + action + '</span></div>';
    if (open || editing || ruleMsg[r.id]) {
      h += '<div class="rrow-more">';
      if (open) h += '<p>' + esc(r.plain) + '</p><dl class="rrow-meta"><dt>' + esc(t('rl_d_level')) + '</dt><dd>' + esc(r.layerName) + '</dd>' +
        '<dt>' + esc(t('rl_d_version')) + '</dt><dd>' + esc(/^\d/.test(r.version) ? 'v' + r.version : r.version) + '</dd><dt>' + esc(t('rl_d_since')) + '</dt><dd>' + esc(r.start) + '</dd>' +
        '<dt>' + esc(t('rl_d_owner')) + '</dt><dd>' + esc(r.owner) + '</dd>' + (r.ref ? '<dt>' + esc(t('rl_d_ref')) + '</dt><dd>' + esc(r.ref) + '</dd>' : '') + '</dl>';
      if (editing) {
        var homeOv = r.overrides.filter(function (o) { return o.layer === 'facility'; })[0];
        var bound = k === 'added' ? null : { v: r.baseNum, from: levelShort(r.layer) };
        h += '<div class="rule-edit2"><label class="sf-l">' + esc(t('rl_ed_new')) + '</label><div class="inline">' +
          '<input type="number" step="any" min="0" id="edit-val" value="' + esc(r.valueNum) + '" aria-label="' + esc(t('rl_ed_new')) + '"> ' + esc(t('u_' + (r.unit === '%' ? 'pct' : r.unit))) +
          (bound ? '<span class="hint">🔒 ' + esc(t('rl_ed_bound', { v: r.base, from: bound.from })) + '</span>' : '') + '</div>' +
          '<label class="sf-l">' + esc(t('rl_ed_for')) + ' ' + info(t('tip_apply_at')) + '</label><div class="seg"><label><input type="radio" name="edit-layer" value="facility"' + (homeOv || k !== 'stricter' || !r.overrides.some(function (o) { return o.layer === 'personal'; }) ? ' checked' : '') + '> ' + esc(t('rl_ed_home')) + '</label>' +
          '<label><input type="radio" name="edit-layer" value="personal"> ' + esc(t('rl_ed_me')) + '</label></div>' +
          '<p class="muted small" id="rule-impact">' + esc(ruleImpact(r, r.valueNum)) + '</p>' +
          '<div class="inline"><button class="btn small primary" data-action="rule-apply" data-id="' + esc(r.id) + '">' + esc(t('apply')) + '</button>' +
          '<button class="btn small ghost" data-action="rule-cancel">' + esc(t('cancel')) + '</button></div></div>';
      }
      if (ruleMsg[r.id]) h += '<p class="rule-msg ' + (ruleMsg[r.id].ok ? 'ok' : 'err') + '">' + esc((ruleMsg[r.id].ok ? '✓ ' + t('accepted') : '⊘ ' + t('rejected')) + ': ' + ruleMsg[r.id].text) + '</p>';
      h += '</div>';
    }
    return h;
  }
  function ruleHistory(R) {
    var f = F(), ev = [];
    R.rules.forEach(function (r) {
      r.overrides.forEach(function (o) {
        ev.push({ at: o.at || '', html: esc(t('rl_h_stricter', { who: o.layer === 'personal' ? f.user.name : role(f.user.fn) + ' · ' + f.user.name, rule: r.name, lvl: levelShort(o.layer), from: o.from, to: o.value })),
          act: '<button class="btn small ghost" data-action="rule-revert" data-id="' + esc(r.id) + '" data-layer="' + o.layer + '">' + esc(t('rl_revert')) + '</button>' });
      });
      if (r.layer === 'facility') ev.push({ at: r.start, html: esc(t('rl_h_added', { who: r.owner, rule: r.name })) });
    });
    var pub = {};
    R.rules.forEach(function (r) { if (r.layer !== 'facility' && r.layer !== 'personal') { var k = r.layer + '|' + r.version; if (!pub[k] || pub[k].start > r.start) pub[k] = r; } });
    Object.keys(pub).forEach(function (k) { var r = pub[k]; ev.push({ at: r.start, html: esc(t('rl_h_pub', { who: r.owner, what: levelShort(r.layer) + ' ' + (/^\d/.test(r.version) ? 'v' + r.version : r.version) })) }); });
    ev.sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
    return '<ol class="rhist">' + ev.map(function (e) { return '<li><span class="rhist-at">' + esc(e.at) + '</span><span>' + e.html + '</span>' + (e.act || '') + '</li>'; }).join('') + '</ol>';
  }
  function drawRules() {
    var R = lastRules, f = F(), view = $('#view'); if (!R) return;
    var rules = R.rules, kinds = {}; rules.forEach(function (r) { var k = ruleKind(r); kinds[k] = (kinds[k] || 0) + 1; });
    var byLevel = function (l) { return rules.filter(function (r) { return r.layer === l; }).length; };
    var stricterAt = function (l) { return rules.filter(function (r) { return r.overrides.some(function (o) { return o.layer === l; }); }).length; };
    var ladder = ['core', 'market', 'operator', 'facility', 'personal'].map(function (l, i) {
      var n = byLevel(l), plus = stricterAt(l);
      return (i ? '<span class="lad-sep" aria-hidden="true">›</span>' : '') +
        '<button class="lad' + (rulesLevel === l ? ' on' : '') + '" data-action="rule-level" data-level="' + l + '"' + tipAttr(t('tip_l_' + l)) + '>' +
        '<span class="lad-n">' + (l === 'core' ? '🔒 ' : '') + esc(levelShort(l)) + '</span><span class="lad-c">' + n + (plus ? ' <em>+' + plus + ' ' + esc(t('rl_stricter_short')) + '</em>' : '') + '</span></button>';
    }).join('');
    var tabs = [['all', t('rl_tab_all'), rules.length], ['locked', '🔒 ' + t('rl_tab_locked'), kinds.locked || 0], ['inherited', t('rl_tab_inherited'), kinds.inherited || 0],
      ['added', '＋ ' + t('rl_tab_added'), kinds.added || 0], ['stricter', '↓ ' + t('rl_tab_stricter'), kinds.stricter || 0], ['history', t('rl_tab_history'), null]];
    var h = '<header class="page-h"><h1>' + esc(t('rules_title')) + '</h1><p class="sub">' + esc(t('rl_sub')) + '</p></header>' +
      '<div class="ladder" aria-label="' + esc(t('rl_ladder')) + '">' + ladder + '</div>' +
      '<nav class="q-tabs rl-tabs" role="tablist">' + tabs.map(function (x) {
        return '<a href="#/rules" role="tab" data-action="rule-tab" data-tab="' + x[0] + '" class="' + (rulesTab === x[0] ? 'on' : '') + '" aria-selected="' + (rulesTab === x[0]) + '">' + esc(x[1]) + (x[2] != null ? ' <span class="count">' + x[2] + '</span>' : '') + '</a>';
      }).join('') + '</nav>';
    if (rulesTab === 'history') { view.innerHTML = h + '<section class="panel">' + ruleHistory(R) + '</section>'; return; }
    var list = rules.filter(function (r) { return (rulesTab === 'all' || ruleKind(r) === rulesTab) && (!rulesLevel || r.layer === rulesLevel || r.overrides.some(function (o) { return o.layer === rulesLevel; })); });
    if (rulesLevel) h += '<p class="rl-filter">' + esc(t('rl_level_filter', { lvl: levelShort(rulesLevel) })) + ' <button class="btn small ghost" data-action="rule-level" data-level="' + rulesLevel + '">' + esc(t('rl_show_all')) + '</button></p>';
    h += '<div id="rules-tree" class="rtable"><div class="rhead"><span>' + esc(t('rl_col_rule')) + '</span><span>' + esc(t('rl_col_value')) + '</span><span>' + esc(t('rl_col_source')) + '</span><span></span></div>';
    TOPICS.forEach(function (tp) {
      var g = list.filter(function (r) { return (RULE_TOPIC[r.id] || 'docs') === tp; });
      if (!g.length) return;
      h += '<h3 class="rtopic">' + esc(t('topic_' + tp)) + ' <span class="count">' + g.length + '</span></h3>' + g.map(ruleRow).join('');
    });
    if (!list.length) h += '<p class="muted rl-empty">' + esc(t('rl_none')) + '</p>';
    view.innerHTML = h + '</div>';
  }

  function refreshRules() { var tok = token; return viewRules(tok, $('#view'), true); }

  /* Used by the guided demo: makes a rule change and shows the agent's answer on that rule */
  function demoRuleChange(id, value) {
    return A.updateRule(id, value, 'facility', fid()).then(function (r) {
      ruleMsg[id] = { ok: r.ok, text: r.ok ? r.message : r.reason };
      return refreshRules();
    });
  }

  /* ── Events ── */
  var actions = {
    menu: function () { setMenu(!menuOpen); },
    chip: function (el) {
      var fl = filters(), c = el.dataset.cat; fl.cat = fl.cat === c ? 'all' : c; S.set('filters', fl);
      if (c.indexOf('rep:') === 0 && fl.cat === c) { var u = S.get('repUse', {}); u[c.slice(4)] = (u[c.slice(4)] || 0) + 1; S.set('repUse', u); }
      drawBrief();
      var b = $('.as-chip[data-cat="' + (fl.cat) + '"]'); if (b) b.focus();
    },
    'refresh-preview': function () { clearTimeout(previewTimer); runPreview(); },
    'toggle-sec': function (el) {
      var id = el.dataset.sec, col = S.get('collapsed', {}), now = !col[id];
      if (now) col[id] = true; else delete col[id];
      S.set('collapsed', col);
      var sec = el.closest('section.sec'), body = sec && sec.querySelector('.sec-body');
      el.setAttribute('aria-expanded', String(!now)); if (sec) sec.classList.toggle('collapsed', now); if (body) body.hidden = now;
    },
    'week-nav': function (el) { var d = +el.dataset.d; weekPage = d === 0 ? 0 : weekPage + d; drawWeek(); },
    'clear-filters': function () { S.set('filters', {}); drawBrief(); },
    'close-menu': function (el) { setMenu(false); location.hash = el.getAttribute('href'); },
    play: function () { setMenu(false); Tour.start(); },
    reset: function () {
      setMenu(false);
      if (!window.confirm(t('reset_confirm'))) return;
      S.clear();
      lastBrief = lastEv = lastMeeting = lastRules = null; if (mail) closeCompose();
      draft = previewState = saveMsg = null; editingRule = null; ruleMsg = {};
      if (location.hash !== '#/today') location.hash = '#/today'; else render();
    },
    done: function (el) { setDone(el, true); },
    undo: function (el) { setDone(el, false); },
    fb: function (el) {
      busy(el, true);
      A.submitFeedback(el.dataset.id, el.dataset.v).then(function () { toast(t('toast_fb')); redrawItemViews(); });
    },
    compose: function (el) { openCompose(el.dataset.id); },
    'meet-open': function (el) { openMeetPick(el.dataset.id); },
    'meet-save': function (el) {
      var m = mail; if (!m) return; busy(el, true);
      var fn = $('#meet-to') ? $('#meet-to').value : m.fn;
      A.addToMeeting(m.it.id, fn).then(function () {
        closeCompose(); toast(t('toast_meet', { time: F().meeting, name: A.local.person(fid(), fn).name })); redrawItemViews();
      });
    },
    'meet-remove': function (el) {
      var row = el.closest('.mitem'); if (row) row.classList.add('leaving');  /* instant feedback, the agent call follows */
      busy(el, true);
      A.removeFromMeeting(el.dataset.id).then(function () { if (mail) closeCompose(); toast(t('toast_meet_removed')); redrawItemViews(); });
    },
    discussed: function (el) {
      var on = el.getAttribute('aria-pressed') !== 'true', row = el.closest('.mitem');
      if (row) row.classList.toggle('discussed', on);
      el.setAttribute('aria-pressed', on); el.classList.toggle('done-on', on);
      el.textContent = on ? '✓ ' + t('meet_discussed') : t('meet_mark');
      A.setDiscussed(el.dataset.id, on);
    },
    'mail-send': function (el) { sendMail(el); },
    'mail-close': function () { closeCompose(); },
    'open-ehr': function (el) { toast(t('open_ehr_toast', { room: el.dataset.room, ehr: F().ehr })); },
    tpl: function (el) { pickTemplate(el.dataset.id); },
    save: function (el) {
      readForm(); busy(el, true); var msg = $('#save-msg'); msg.className = ''; msg.textContent = t('agent_working');
      A.saveReport(JSON.parse(JSON.stringify(draft)), el.dataset.scope, fid(), editingId).then(function (r) {
        busy(el, false);
        if (!r.ok) { saveMsg = { ok: false, text: '⊘ ' + r.reason }; msg.className = 'warn-text'; msg.textContent = saveMsg.text; return; }
        /* back to the list, where the new or changed report is highlighted */
        justSaved = r.report.id; delete runs['rep:' + r.report.id];
        draft = previewState = saveMsg = null; editingId = null;
        toast('✓ ' + r.message); location.hash = '#/reports/saved';
      });
    },
    'del-report': function (el) {
      if (!window.confirm(t('confirm_delete'))) return;
      busy(el, true); A.deleteReport(el.dataset.id).then(function () { toast(t('deleted')); drawSaved(); });
    },
    'ask-send': function () { var i = $('#ask-input'); if (i) { var v = i.value; i.value = ''; askSend(v); } },
    'ask-ex': function (el) { askSend(el.dataset.v); },
    'ask-opt': function (el) { askOpt(el); },
    'ask-defaults': function () { chatPush('me', '<p>' + esc(t('ask_use_defaults')) + '</p>'); chat.queue = []; askAnswer(); },
    'ask-reset': function () { chat = { msgs: [], queue: [], def: null, busy: false, stage: null }; drawAsk(); var i = $('#ask-input'); if (i) i.focus(); },
    'ask-adjust': function () { draft = JSON.parse(JSON.stringify(chat.def)); previewState = null; editingId = null; pendingTpl = null; location.hash = '#/reports/new'; },
    'ask-save': function () {
      chatPush('me', '<p>' + esc(t('act_save_rep')) + '</p>');
      chatPush('agent', '<p>' + esc(t('save_q_sched')) + '</p>', ['daily', 'mondays', 'change', 'demand'].map(function (x) {
        return { action: 'ask-sched', v: x, label: t('sched_' + x) + (x === chat.def.schedule ? ' · ' + t('ask_default') : ''), cls: x === chat.def.schedule ? 'def' : '' };
      }));
      drawAsk();
    },
    'ask-sched': function (el) {
      chat.def.schedule = el.dataset.v; chatPush('me', '<p>' + esc(t('sched_' + el.dataset.v)) + '</p>');
      chatPush('agent', '<p>' + esc(t('save_q_scope')) + '</p>', [['personal', 'scope_personal'], ['facility', 'scope_facility'], ['group', 'scope_group']].map(function (x, i) {
        return { action: 'ask-scope', v: x[0], label: t(x[1]), cls: i === 0 ? 'def' : '' };
      }));
      drawAsk();
    },
    'ask-scope': function (el) {
      chatPush('me', '<p>' + esc(el.dataset.label) + '</p>'); chat.busy = true; drawAsk();
      A.saveReport(JSON.parse(JSON.stringify(chat.def)), el.dataset.v, fid()).then(function (r) {
        chat.busy = false;
        if (!r.ok) { chatPush('agent', '<p class="warn-text">⊘ ' + esc(r.reason) + '</p>'); return drawAsk(); }
        justSaved = r.report.id;
        chatPush('agent', '<p>✓ ' + esc(t('ask_saved', { name: r.report.def.name })) + '</p>', [{ action: 'ask-reset', v: '', label: t('act_new_q'), cls: 'ghost' }]);
        toast('✓ ' + r.message);
        var keep = chat; viewReports($('#view'), route().arg); chat = keep; drawAsk();
      });
    },
    'rec-start': function () {
      rec = { state: 'recording', lines: [], shown: 0, tasks: [], keep: {}, fid: fid(), n: 0 };
      A.getTranscript(fid()).then(function (l) { rec.lines = l; drawRec(); setTimeout(recTick, 600); });
      drawRec();
    },
    'rec-stop': function () {
      rec.shown = rec.lines.length; rec.state = 'extracting'; drawRec();
      A.extractTasks(fid()).then(function (tk) { rec.tasks = tk; rec.state = 'review'; drawRec(); });
    },
    'rec-reset': function () { rec = { state: 'idle', lines: [], shown: 0, tasks: [], keep: {}, fid: null, n: 0 }; drawRec(); },
    'rec-add': function (el) {
      var list = rec.tasks.filter(function (x) { return rec.keep[x.key] !== false; }); if (!list.length) return;
      busy(el, true);
      A.addTasks(list, fid()).then(function (r) { rec.state = 'saved'; rec.n = r.n; drawRec(); toast('✓ ' + t('rec_added', { n: r.n })); });
    },
    'auto-assign': function (el) {
      busy(el, true);
      A.autoAssignAll(fid()).then(function (r) { toast('✦ ' + t('toast_auto', { n: r.n })); viewMeeting(token, $('#view'), true); });
    },
    'task-done': function (el) {
      var on = el.getAttribute('aria-pressed') !== 'true'; busy(el, true);
      A.setTaskDone(el.dataset.id, on).then(function () { viewWeek(token, $('#view'), weekSub); });
    },
    'run-report': function (el) {
      var rep = A.local.listReports(fid()).filter(function (x) { return x.id === el.dataset.id; })[0]; if (!rep) return;
      var u = S.get('repUse', {}); u[rep.id] = (u[rep.id] || 0) + 1; S.set('repUse', u);
      runDefinition('rep:' + rep.id, Promise.resolve(JSON.parse(JSON.stringify(rep.def))));
    },
    'run-tpl': function (el) { runDefinition('tpl:' + el.dataset.id, A.newDefinition(el.dataset.id, fid())); },
    'run-close': function (el) { delete runs[el.dataset.key]; drawRun(el.dataset.key); },
    customize: function (el) { pendingTpl = el.dataset.id; draft = previewState = saveMsg = null; editingId = null; location.hash = '#/reports/new'; },
    'new-report': function () { draft = previewState = saveMsg = null; editingId = null; pendingTpl = null; location.hash = '#/reports/new'; },
    'rule-edit': function (el) { editingRule = el.dataset.id; delete ruleMsg[el.dataset.id]; drawRules(); var i = $('#edit-val'); if (i) i.focus(); },
    'rule-open': function (el) { openRule = openRule === el.dataset.id ? null : el.dataset.id; drawRules(); },
    'rule-tab': function (el) { rulesTab = el.dataset.tab; drawRules(); },
    'rule-level': function (el) { rulesLevel = rulesLevel === el.dataset.level ? null : el.dataset.level; if (rulesTab === 'history') rulesTab = 'all'; drawRules(); },
    'rule-cancel': function () { editingRule = null; drawRules(); },
    'rule-apply': function (el) {
      var id = el.dataset.id; busy(el, true);
      var lay = document.querySelector('input[name="edit-layer"]:checked');
      A.updateRule(id, $('#edit-val').value, lay ? lay.value : 'facility', fid()).then(function (r) {
        ruleMsg[id] = { ok: r.ok, text: r.ok ? r.message : r.reason };
        if (r.ok) editingRule = null;
        refreshRules();
      });
    },
    'rule-off': function (el) {
      var id = el.dataset.id; busy(el, true);
      A.updateRule(id, 'off', 'facility', fid()).then(function (r) { ruleMsg[id] = { ok: r.ok, text: r.ok ? r.message : r.reason }; refreshRules(); });
    },
    'rule-revert': function (el) {
      var id = el.dataset.id; busy(el, true);
      A.revertRule(id, el.dataset.layer, fid()).then(function (r) { ruleMsg[id] = { ok: true, text: r.message }; refreshRules(); });
    }
  };

  function runPreview() {
    if (!draft || draft === 'loading') return Promise.resolve();
    readForm(); previewBusy = true; drawPreview();
    var seq = ++previewSeq;
    return A.previewReport(JSON.parse(JSON.stringify(draft)), fid()).then(function (p) {
      if (seq !== previewSeq) return;  /* a newer change is already being previewed */
      previewBusy = false; previewState = p; drawPreview(); flashPreview();
    });
  }
  function setDone(el, val) {
    var id = el.dataset.id;
    if (el.classList.contains('toast-undo')) $('#toast').classList.remove('show'); else busy(el, true);
    /* the card leaves the list at once; Undo in the toast brings it back */
    if (val) { var c = document.querySelector('.card[data-item="' + id + '"]'); if (c && route().name === 'today') c.classList.add('leaving'); }
    A.setDone(id, val).then(function () { if (val) toast(t('toast_done'), id); redrawItemViews(); });
  }

  /* ── Send by email (simulated) ── */
  var mail = null;
  function itemById(id) {
    var found = null;
    if (lastBrief) lastBrief.sections.forEach(function (s) { (s.items || []).forEach(function (i) { if (i.id === id) found = i; }); });
    if (!found && lastMeeting) lastMeeting.groups.concat([{ items: lastMeeting.others }]).forEach(function (g) { g.items.forEach(function (i) { if (i.id === id) found = i; }); });
    if (!found && lastEv && lastEv.item.id === id) found = lastEv.item;
    return found;
  }
  function openCompose(id) {
    var it = itemById(id); if (!it) return;
    var sent = A.local.sentTo(fid(), id);
    mail = { mode: 'mail', it: it, fn: sent ? sent.fn : A.local.defaultRecipient(fid(), it), note: '', state: 'draft', back: document.activeElement };
    drawCompose();
    var sel = $('#mail-to'); if (sel) sel.focus();
  }
  function openMeetPick(id) {
    var it = itemById(id); if (!it) return;
    var ag = A.local.onAgenda(fid(), id);
    mail = { mode: 'meet', it: it, fn: ag ? ag.fn : A.local.defaultRecipient(fid(), it), existing: !!ag, back: document.activeElement };
    drawCompose();
    var sel = $('#meet-to'); if (sel) sel.focus();
  }
  function drawMeetPick(el) {
    var f = F(), it = mail.it;
    var people = ['team'].concat(D.assignable.filter(function (fn) { return fn !== f.user.fn; }));
    el.innerHTML = '<div class="compose-bg" data-action="mail-close"></div><div class="mail meet-pick" role="dialog" aria-modal="true" aria-labelledby="mp-h">' +
      '<h2 id="mp-h">🗓 ' + esc(t('meet_dlg_title', { time: f.meeting })) + '</h2>' +
      '<p class="mp-item"><b>' + esc(t('room') + ' ' + it.room) + '</b> · ' + esc(it.title) + '</p>' +
      '<label class="mp-q"><span>' + esc(t('meet_dlg_q')) + '</span><select id="meet-to">' + people.map(function (fn) {
        var p = A.local.person(fid(), fn);
        return '<option value="' + fn + '"' + (fn === mail.fn ? ' selected' : '') + '>' + esc(p.name + (p.title ? ' · ' + p.title : '') + (fn === it.fn ? ' (' + t('suggested') + ')' : '')) + '</option>';
      }).join('') + '</select></label>' +
      '<p class="muted small">' + esc(t('meet_dlg_hint')) + '</p>' +
      '<div class="mail-act">' + (mail.existing ? '<button class="btn ghost danger" data-action="meet-remove" data-id="' + esc(it.id) + '">' + esc(t('meet_remove')) + '</button>' : '') +
        '<button class="btn ghost" data-action="mail-close">' + esc(t('mail_cancel')) + '</button>' +
        '<button class="btn primary" data-action="meet-save">' + esc(mail.existing ? t('meet_save') : t('meet_add')) + '</button></div></div>';
  }
  function closeCompose() {
    var el = $('#compose'); if (el) el.hidden = true;
    var back = mail && mail.back; mail = null;
    if (back && document.body.contains(back)) back.focus();
  }
  function drawCompose() {
    var el = $('#compose');
    if (!el) { el = document.createElement('div'); el.id = 'compose'; el.className = 'compose'; document.body.appendChild(el); }
    if (!mail) { el.hidden = true; return; }
    if (mail.mode === 'meet') { el.hidden = false; drawMeetPick(el); return; }
    var f = F(), it = mail.it, me = A.local.person(fid(), f.user.fn), to = A.local.person(fid(), mail.fn);
    var first = /^Dr/.test(to.name) ? to.name : to.name.split(' ')[0], sent = mail.state === 'sent';
    var body = [t('mail_hi', { name: first }), mail.note, it.why, t('mail_ask'), t('mail_link', { room: it.room }), me.name + ', ' + me.title].filter(Boolean);
    el.hidden = false;
    el.innerHTML = '<div class="compose-bg" data-action="mail-close"></div><div class="mail" role="dialog" aria-modal="true" aria-labelledby="mail-h">' +
      (sent ? '<div class="mail-ok" role="status">✓ ' + esc(t('mail_sent', { name: to.name })) + '</div>' : '') +
      '<h2 id="mail-h">' + esc(sent ? it.title : t('mail_new')) + '</h2>' +
      '<dl class="mail-hd"><dt>' + esc(t('mail_from')) + '</dt><dd>' + esc(me.name + ' <' + me.email + '>') + '</dd>' +
      '<dt>' + esc(t('mail_to')) + '</dt><dd>' + (sent ? esc(to.name + ' · ' + to.title + ' <' + to.email + '>') :
        '<select id="mail-to" aria-label="' + esc(t('mail_to')) + '">' + D.assignable.filter(function (fn) { return fn !== f.user.fn; }).map(function (fn) {
          var p = A.local.person(fid(), fn);
          return '<option value="' + fn + '"' + (fn === mail.fn ? ' selected' : '') + '>' + esc(p.name + ' · ' + p.title + (fn === it.fn ? ' (' + t('suggested') + ')' : '')) + '</option>';
        }).join('') + '</select>') + '</dd>' +
      '<dt>' + esc(t('mail_subject')) + '</dt><dd>' + esc(t('room') + ' ' + it.room + ' · ' + it.title) + '</dd></dl>' +
      (sent ? '' : '<label class="mail-note"><span>' + esc(t('mail_note')) + '</span><textarea id="mail-note" rows="2">' + esc(mail.note) + '</textarea></label>') +
      '<div class="mail-body">' + body.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>' +
      '<div class="mail-act"><span class="muted small">' + esc(t('mail_sim')) + '</span>' +
        (sent ? '<button class="btn primary" data-action="mail-close">' + esc(t('mail_close')) + '</button>'
              : '<button class="btn ghost" data-action="mail-close">' + esc(t('mail_cancel')) + '</button><button class="btn primary" data-action="mail-send">✉ ' + esc(t('mail_send')) + '</button>') +
      '</div></div>';
  }
  function sendMail(el) {
    if (!mail) return;
    busy(el, true);
    var m = mail;
    A.sendItem(m.it.id, m.fn, m.note, fid()).then(function (r) {
      if (mail !== m) return;
      m.state = 'sent'; drawCompose();
      toast('✓ ' + t('mail_sent', { name: r.to.name }));
      redrawItemViews();
      var b = $('#compose .mail-act .btn'); if (b) b.focus();
    });
  }
  function redrawItemViews() {
    var r = route();
    if (r.name === 'today') drawBrief();
    else if (r.name === 'evidence') drawEvidence();
    else if (r.name === 'meeting') viewMeeting(token, $('#view'), true);
  }

  actions.market = function (el) {
    if (el.dataset.fac === fid()) return;
    S.set('filters', {});
    if (route().name === 'evidence') location.hash = '#/today';
    S.set('facility', el.dataset.fac);
    draft = previewState = saveMsg = null; editingRule = null; ruleMsg = {};
    render();
  };
  function setMenu(open) {
    menuOpen = open;
    var m = $('#demo-menu'), b = $('.burger');
    if (m) m.hidden = !open;
    if (b) b.setAttribute('aria-expanded', open);
  }
  document.addEventListener('click', function (e) {
    if (menuOpen && !e.target.closest('.menu-wrap')) setMenu(false);
  }, true);

  /* ── Tooltip bubble: one element, positioned under (or above) the hovered or focused target ── */
  var tipEl = null, tipFor = null, tipTimer = null;
  function showTip(target) {
    var text = target.getAttribute('data-tip'); if (!text) return;
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.id = 'tip'; tipEl.className = 'tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); }
    tipFor = target; tipEl.textContent = text; tipEl.classList.add('show');
    var r = target.getBoundingClientRect(), w = tipEl.offsetWidth, hgt = tipEl.offsetHeight, m = 8;
    var x = Math.min(Math.max(m, r.left + r.width / 2 - w / 2), window.innerWidth - w - m);
    var below = r.bottom + m + hgt < window.innerHeight;
    tipEl.style.left = x + 'px'; tipEl.style.top = (below ? r.bottom + m : r.top - hgt - m) + 'px';
    tipEl.classList.toggle('above', !below);
  }
  function hideTip() { clearTimeout(tipTimer); tipFor = null; if (tipEl) tipEl.classList.remove('show'); }
  document.addEventListener('mouseover', function (e) {
    var tg = e.target.closest && e.target.closest('[data-tip]');
    if (tg === tipFor) return;
    hideTip(); if (tg) tipTimer = setTimeout(function () { showTip(tg); }, 250);
  });
  document.addEventListener('focusin', function (e) { var tg = e.target.closest && e.target.closest('[data-tip]'); hideTip(); if (tg) showTip(tg); });
  document.addEventListener('focusout', hideTip);
  document.addEventListener('scroll', hideTip, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });
  function drawComposeBodyOnly() {
    var keep = $('#mail-note'), pos = keep ? keep.selectionStart : 0, val = keep ? keep.value : '';
    drawCompose();
    var n = $('#mail-note'); if (n) { n.value = val; n.focus(); n.setSelectionRange(pos, pos); }
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mail) { closeCompose(); return; } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) { setMenu(false); var b = $('.burger'); if (b) b.focus(); } });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    var fn = actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'missing-toggle') { S.set('missing', el.checked); render(); return; }
    if (el.dataset && el.dataset.recKeep) { rec.keep[el.dataset.recKeep] = el.checked; drawRec(); return; }
    if (el.dataset && el.dataset.recFn) { rec.tasks.forEach(function (x) { if (x.key === el.dataset.recFn) x.fn = el.value; }); return; }
    if (el.dataset && el.dataset.recDue) { rec.tasks.forEach(function (x) { if (x.key === el.dataset.recDue) x.due = el.value; }); return; }
    if (el.dataset && el.dataset.recText) { rec.tasks.forEach(function (x) { if (x.key === el.dataset.recText) x.text = el.value; }); return; }
    if (el.id === 'mail-to' && mail) { mail.fn = el.value; drawCompose(); $('#mail-to').focus(); return; }
    if (el.id === 'meet-to' && mail) { mail.fn = el.value; return; }
    if (el.dataset && el.dataset.change === 'agenda-fn') { busy(el, true); A.addToMeeting(el.dataset.id, el.value).then(redrawItemViews); return; }
    if (el.dataset && el.dataset.filter) { var fl = filters(); fl[el.dataset.filter] = el.value; S.set('filters', fl); drawBrief(); var x = $('[data-filter="' + el.dataset.filter + '"]'); if (x) x.focus(); return; }
    if (el.closest && el.closest('#def-form')) { readForm(); drawPreview(); schedulePreview(); }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'edit-val' && editingRule && lastRules) {
      var rr = lastRules.rules.filter(function (x) { return x.id === editingRule; })[0], im = $('#rule-impact');
      if (rr && im) im.textContent = ruleImpact(rr, parseFloat(e.target.value)); return;
    }
    if (e.target.id === 'mail-note' && mail) {
      mail.note = e.target.value.trim();
      drawComposeBodyOnly();
      return;
    }
    if (e.target.closest && e.target.closest('#def-form')) { readForm(); drawPreview(); if (e.target.name !== 'name') schedulePreview(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'ask-input') { e.preventDefault(); var v = e.target.value; e.target.value = ''; askSend(v); return; }
    if (Tour.active) {
      if (e.key === 'Escape') Tour.exit();
      else if (e.key === 'ArrowRight') Tour.next();
      else if (e.key === 'ArrowLeft') Tour.back();
    }
  });
  var skipHash = false;
  window.addEventListener('hashchange', function () { if (skipHash) { skipHash = false; return; } render(); });

  /* ── Guided demo ── */
  function waitFor(sel, ms) {
    return new Promise(function (resolve) {
      var start = Date.now();
      (function poll() {
        var el = document.querySelector(sel);
        if (el) return resolve(el);
        if (Date.now() - start > (ms || 6000)) return resolve(null);
        setTimeout(poll, 80);
      })();
    });
  }
  function go(hash) {
    if (location.hash !== hash) { skipHash = true; location.hash = hash; }
    render();
  }
  var Tour = {
    active: false, i: 0, el: null, runId: 0,
    steps: [
      { title: 'Today’s brief', fac: 'us', route: '#/today', sel: '#brief-head',
        text: 'Before the 08:30 meeting the DON opens one page. The date panel shows what changed overnight. The assistant sums up what needs action and offers chips to start from; below, one list, most urgent first. Appointments and transport live in the Week tab.' },
      { title: 'An urgent item', fac: 'us', route: '#/today', sel: '[data-item="204"]',
        text: 'Room 204: metoprolol given at HR 56, below the order’s hold limit of 60. The card says what happened and why it matters. Two separate signals: the red badge is the priority (how important), and the line below says how sure the agent is (how well the sources back it).' },
      { title: 'Why trust it?', fac: 'us', route: '#/evidence/204', sel: '#ev-sources',
        text: 'Every claim links to its source: EHR entries and the nurse’s voize capture, with time and author. Alongside: the rule in plain words (layer, version, lock), what was checked and, when the agent has doubts, why it isn’t sure.' },
      { title: 'Bring it to the meeting', fac: 'us', route: '#/today', sel: '[data-item="204"] .card-actions',
        text: 'Two separate actions. “Add to meeting” puts the item on the 08:30 agenda and asks who should hear it; the agent suggests a person in that step, not on the card. “Send to…” emails it now. Done removes it from the list.' },
      { title: 'Meeting view', fac: 'us', route: '#/meeting', sel: '#meeting-grid',
        before: function () {
          var a = S.get('agenda', {});
          if (!Object.keys(a).length) S.set('agenda', { '204': { fn: 'unit_lead' }, '210': { fn: 'unit_lead' }, '212': { fn: 'medical_lead' }, '201': { fn: 'facility_director' }, '106': { fn: 'team' } });
        },
        text: 'The AI meeting: the DON’s agenda, grouped by who should hear each item. ● Record turns the meeting into a transcript and proposes tasks (who, what, by when) that go to voize Calendar after the DON confirms. ✦ Auto-assign (beta) puts every remaining item on the agenda with the suggested person.' },
      { title: 'Your own report, as a variation', fac: 'us', route: '#/reports/new', sel: '#def-panel',
        after: function () {
          return waitFor('#templates .tpl').then(function () { return pickTemplate('t-core-brief'); }).then(function () {
            draft.name = '48-hour report for Mondays'; draft.win = 48; draft.schedule = 'mondays'; drawDef();
            return runPreview();
          });
        },
        text: 'No free-text questions yet: they are harder to keep reliable. The DON starts from a template and changes its dimensions: here the daily brief becomes a 48-hour report for Mondays. Thresholds can only get stricter. Save it for yourself, the home, or propose it to the group. It then sits under Ask voize › Saved reports.' },
      { title: 'Resident history and trends', fac: 'us', route: '#/reports/new', sel: '#def-panel',
        after: function () {
          return pickTemplate('t-core-history').then(function () {
            draft.residents = ['201']; draft.name = 'Louise Abernathy, 90 days'; drawDef();
            return runPreview();
          });
        },
        text: 'One resident over 90 days: weight, intake, falls, refusals, care level and family. The timeline shows what the EHR recorded next to what nurses said. The EHR says “family contacted”; voize knows the daughter is touring other homes.' },
      { title: 'What can I change?', fac: 'us', route: '#/rules', sel: '[data-rule="op.weight"]',
        before: function () {
          var all = S.get('overrides', {}); if (all.us && all.us['op.weight']) { delete all.us['op.weight']; S.set('overrides', all); }
          ruleMsg = {};
        },
        after: function () { return waitFor('[data-rule="op.weight"]').then(function () { return demoRuleChange('op.weight', 3); }).then(function () { return demoRuleChange('core.med_hold', 'off'); }); },
        text: 'One list of the rules that apply here, each saying where it comes from: 🔒 locked by voize, inherited from the country or group, added by this home, or made stricter. Here the home makes the group’s weight-loss rule stricter, 5% → 3%: accepted, and the row shows the trail. Switching off a locked core rule is refused.' },
      { title: 'Setting up a new home', fac: 'us', route: '#/setup/home', sel: '#su-step',
        before: function () { var all = S.get('setup2', {}); if (all.home) { all.home.i = 0; S.set('setup2', all); } },
        text: 'An admin creates a new home in the system: home and units, data sources, record-to-event mapping, residents, people and routing, rules and brief, then a dry run and go live. Most of it is inherited. The event log on the right shows what each step creates.' },
      { title: 'Adding a new country', fac: 'us', route: '#/setup/country', sel: '#su-step',
        before: function () { var all = S.get('setup2', {}); if (all.country) { all.country.i = 1; S.set('setup2', all); } },
        text: 'A new country is a content package: local words (IDEC, not PDL), job titles, care-level system and national rules, templates and EHR connectors. It passes the same release gate as every release before it is published.' }
    ],
    start: function () { this.active = true; this.i = 0; document.body.classList.add('touring'); this.show(); },
    exit: function () {
      this.active = false; this.runId++; this.el = null;
      document.body.classList.remove('touring');
      $('#tour-hl').hidden = true; $('#tour-box').hidden = true;
    },
    next: function () { if (this.i < this.steps.length - 1) { this.i++; this.show(); } else this.exit(); },
    back: function () { if (this.i > 0) { this.i--; this.show(); } },
    show: function () {
      var self = this, step = this.steps[this.i], run = ++this.runId;
      var box = $('#tour-box'), hl = $('#tour-hl');
      box.hidden = false; hl.hidden = true; this.el = null;
      box.innerHTML = '<div class="tour-step">Step ' + (this.i + 1) + ' / ' + this.steps.length + '</div><h3>' + esc(step.title) + '</h3>' +
        '<p>' + esc(step.text) + '</p><div class="tour-btns">' +
        '<button class="btn ghost" data-tour="exit">' + esc(I.t('en', 'tour_exit')) + '</button><span></span>' +
        '<button class="btn" data-tour="back"' + (this.i === 0 ? ' disabled' : '') + '>' + esc(I.t('en', 'tour_back')) + '</button>' +
        '<button class="btn primary" data-tour="next">' + esc(I.t('en', this.i === this.steps.length - 1 ? 'tour_finish' : 'tour_next')) + '</button></div>';
      if (step.fac && fid() !== step.fac) { S.set('facility', step.fac); draft = previewState = saveMsg = null; }
      if (this.i === 0) S.set('missing', false);
      if (mail) closeCompose();
      if (step.before) step.before();
      go(step.route);
      Promise.resolve(step.after ? step.after() : null)
        .then(function () { return waitFor(step.sel); })
        .then(function (el) {
          if (run !== self.runId || !el) return;
          self.el = el;
          el.scrollIntoView({ block: 'center' });
          requestAnimationFrame(function () { self.place(); });
        });
    },
    place: function () {
      if (!this.el || !this.active) return;
      if (!document.body.contains(this.el)) { var s = this.steps[this.i]; this.el = document.querySelector(s.sel); if (!this.el) return; }
      var r = this.el.getBoundingClientRect(), hl = $('#tour-hl'), p = 6;
      hl.hidden = false;
      hl.style.top = (r.top - p) + 'px'; hl.style.left = (r.left - p) + 'px';
      hl.style.width = (r.width + 2 * p) + 'px'; hl.style.height = (r.height + 2 * p) + 'px';
    }
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tour]'); if (!b) return;
    Tour[b.dataset.tour]();
  });
  window.addEventListener('scroll', function () { if (Tour.active) Tour.place(); }, { passive: true });
  window.addEventListener('resize', function () { if (Tour.active) Tour.place(); });

  /* ── Boot ── */
  if (!location.hash) { skipHash = true; location.replace('#/today'); }
  render();
})();
