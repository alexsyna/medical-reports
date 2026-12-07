/* Mocked agent API.
   Same functions a real backend would offer. Every call returns a Promise after a
   simulated 400–1200 ms delay for actions (page reads answer at once). Results are deterministic: computed only from the
   data files and the saved state (rule changes, reports, feedback, assignments).
   To connect a real backend later, replace the bodies of these functions with fetch() calls. */
(function () {
  'use strict';
  var D = window.DATA, I = window.I18N;
  var MODEL = 'pinned 2026-09-15';
  var LAYER_IDX = { core: 0, market: 1, operator: 2, facility: 3, personal: 4 };

  /* ── Storage: localStorage with an in-memory fallback when storage is blocked ── */
  var NS = 'vz.', mem = {};
  function clone(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  var Store = {
    get: function (k, def) {
      try { var v = localStorage.getItem(NS + k); if (v !== null) return JSON.parse(v); } catch (e) { /* blocked */ }
      return Object.prototype.hasOwnProperty.call(mem, k) ? clone(mem[k]) : def;
    },
    set: function (k, v) {
      mem[k] = clone(v);
      try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* blocked: memory only */ }
    },
    clear: function () {
      mem = {};
      try {
        var keys = [];
        for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(NS) === 0) keys.push(k); }
        keys.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) { /* blocked */ }
    }
  };

  /* ── Helpers ── */
  function fac(id) { return D.facilities.filter(function (f) { return f.id === id; })[0] || D.facilities[0]; }
  function t(f, k, v) { return I.t(f.lang, k, v); }
  function pick(o, f) { return I.pick(o, f.lang); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* Opening a page reads what the agent already prepared overnight, so it answers at once.
     Actions the leader starts (preview, ask, save, rule changes, setup steps) take 400–1200 ms, as if the agent were working. */
  var INSTANT = { getBrief: 1, getEvidence: 1, getMeetingView: 1, getRules: 1, getWeek: 1, getTemplates: 1, newDefinition: 1, getTranscript: 1, getTasks: 1 };
  function call(name, args, fn) {
    if (INSTANT[name]) return Promise.resolve().then(fn);
    var ms = 400 + (hash(name + JSON.stringify(args)) % 801);
    return new Promise(function (resolve, reject) {
      setTimeout(function () { try { resolve(fn()); } catch (e) { reject(e); } }, ms);
    });
  }
  function num(f, v) { return Number(v).toLocaleString(f.locale, { maximumFractionDigits: 1 }); }
  var noteIndex = {};
  D.notes.forEach(function (n) { noteIndex[n.id] = n; });
  function resident(f, room) { return (D.residents[f.id] || []).filter(function (r) { return r.room === room; })[0]; }
  function roleTitle(f, fn) { var r = D.roleTitles[f.market][fn]; return r ? r.short : fn; }
  function person(f, fn) {
    if (fn === 'team') return { fn: 'team', name: t(f, 'whole_team'), title: '', email: '', self: false };
    var P = D.people[f.id] || {}, name = P[fn] || roleTitle(f, fn);
    var slug = name.replace(/^Dr\.?\s+/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
    return { fn: fn, name: name, title: roleTitle(f, fn), email: slug + '@' + (P.domain || 'home.example'), self: fn === f.user.fn };
  }
  /* who an item goes to: the person it was sent to, else the suggested function (never the leader themself) */
  function defaultRecipient(f, it) { return it.fn === f.user.fn ? 'unit_lead' : it.fn; }
  function shortDate(f, offsetDays) {
    var d = new Date(f.date + 'T12:00:00'); d.setDate(d.getDate() + offsetDays);
    return d.toLocaleDateString(f.locale, { month: '2-digit', day: '2-digit' });
  }

  /* ── Rules ── */
  function rulesFor(f) {
    return D.rules.filter(function (r) { return r.layer !== 'market' || r.market === f.market; });
  }
  function ruleById(id) { return D.rules.filter(function (r) { return r.id === id; })[0]; }
  function overridesFor(f, ruleId) {
    var all = Store.get('overrides', {});
    return (all[f.id] && all[f.id][ruleId]) || {};
  }
  /* effective value, looking at layers down to (and including) `upto` */
  function effective(r, f, upto) {
    if (!r.param) return { v: null, src: r.layer, at: null };
    var res = { v: r.param.v, src: r.layer, at: null };
    var ov = overridesFor(f, r.id);
    var maxIdx = LAYER_IDX[upto || 'personal'];
    ['facility', 'personal'].forEach(function (l) {
      if (LAYER_IDX[l] <= maxIdx && ov[l]) { res = { v: ov[l].value, src: l, at: ov[l].at }; }
    });
    return res;
  }
  function fmtVal(r, f, v) {
    if (!r.param) return pick(r.text, f);
    var p = r.param, n = num(f, v);
    var s = p.unit === '%' ? (f.lang === 'en' ? n + '%' : n + ' %') : n + ' ' + t(f, 'u_' + p.unit);
    return (p.op ? p.op + ' ' : '') + s;
  }
  function layerName(layer, f) {
    switch (layer) {
      case 'core': return t(f, 'layer_core');
      case 'market': return t(f, 'layer_market') + ': ' + f.marketPack.name;
      case 'operator': return t(f, 'layer_operator') + ': ' + f.operator.name;
      case 'facility': return t(f, 'layer_facility') + ': ' + f.name;
      case 'personal': return t(f, 'layer_personal') + ': ' + f.user.name;
    }
    return layer;
  }
  function ruleVersion(r, f) { return r.version; }
  function versionsLabel(f) {
    return 'core 3.2 · ' + f.marketPack.version + ' · ' + f.operator.name + ' QM 2.1 · ' + t(f, 'layer_facility') + ' 1.4';
  }
  function decorateRule(r, f) {
    var eff = effective(r, f, 'personal');
    var ov = overridesFor(f, r.id);
    return {
      id: r.id, layer: r.layer, layerName: layerName(r.layer, f), locked: !!r.locked,
      version: ruleVersion(r, f), start: r.start, owner: r.owner, ref: r.ref || '',
      name: pick(r.name, f), plain: pick(r.plain, f),
      hasParam: !!r.param, unit: r.param ? r.param.unit : null, dir: r.param ? r.param.dir : null,
      base: r.param ? fmtVal(r, f, r.param.v) : fmtVal(r, f), baseNum: r.param ? r.param.v : null,
      value: r.param ? fmtVal(r, f, eff.v) : fmtVal(r, f), valueNum: eff.v,
      src: eff.src, srcName: layerName(eff.src, f), at: eff.at,
      overrides: ['facility', 'personal'].filter(function (l) { return ov[l]; }).map(function (l) {
        return { layer: l, value: fmtVal(r, f, ov[l].value), at: ov[l].at, from: fmtVal(r, f, ov[l].from) };
      })
    };
  }

  /* ── Items ── */
  function buildItems(f) {
    var items = (D.items[f.id] || []).slice();
    var w = ruleById('op.weight');
    var thr = effective(w, f, 'personal').v;
    var flagged = {};
    items.forEach(function (it) { if (it.rules.indexOf('op.weight') >= 0) flagged[it.room] = true; });
    (D.residents[f.id] || []).forEach(function (r) {
      if (r.status === 'away' || flagged[r.room]) return;
      if (r.weight30 <= -thr) items.push(genWeightItem(f, r, thr));
    });
    return items;
  }
  function genWeightItem(f, r, thr) {
    return {
      id: f.id + '-w-' + r.room, room: r.room, section: 'followups', sev: 'low', fn: 'dietitian', conf: 'confirmed',
      title: t(f, 'gen_weight_title', { v: num(f, Math.abs(r.weight30)) }),
      why: t(f, 'gen_weight_why', { t: num(f, thr) }),
      rules: ['op.weight'], notes: [], generated: true,
      genNote: { id: 'gen-' + r.room, room: r.room, time: f.date, author: 'EHR weights', sys: 'ehr', kind: 'Weights', text: t(f, 'gen_weight_note', { v: num(f, r.weight30) }) },
      checked: [{ q: t(f, 'gen_weight_check'), a: num(f, r.weight30) + '%' }], notSure: []
    };
  }
  function findItem(id) {
    for (var i = 0; i < D.facilities.length; i++) {
      var f = D.facilities[i];
      var it = buildItems(f).filter(function (x) { return x.id === id; })[0];
      if (it) return { item: it, f: f };
      var m = String(id).match(/^(us|de|fr)-w-(.+)$/);
      if (m && m[1] === f.id) {
        var r = resident(f, m[2]);
        if (r) return { item: genWeightItem(f, r, effective(ruleById('op.weight'), f, 'personal').v), f: f, stale: true };
      }
    }
    return null;
  }
  var SEV = { high: 0, medium: 1, low: 2 };
  function decorateItem(it, f, missing) {
    var r = resident(f, it.room) || {};
    var rules = it.rules.map(ruleById);
    var layers = [];
    rules.forEach(function (x) { if (layers.indexOf(x.layer) < 0) layers.push(x.layer); });
    var o = clone(it);
    o.name = r.name || ''; o.unit = r.unit || '';
    o.ruleLabel = layers.map(function (l) { return t(f, 'layer_' + l); }).join(' + ') + (rules.some(function (x) { return x.locked; }) ? ' 🔒' : '');
    o.fnTitle = roleTitle(f, it.fn);
    o.incomplete = !!missing;  /* the whole home's data stopped arriving, so every item may be out of date */
    o.facilityId = f.id;
    return o;
  }

  /* ── Reports: always a variation of a template (no free-text questions) ── */
  function tplById(id) { return D.templates.filter(function (x) { return x.id === id; })[0]; }
  function templatesFor(f) { return D.templates.filter(function (x) { return x.layer !== 'market' || x.market === f.market; }); }
  function rnd(seed) { return (hash(seed) % 10000) / 10000; }
  function activeResidents(f) { return (D.residents[f.id] || []).filter(function (r) { return r.status !== 'away'; }); }

  function newDefinition(tplId, f) {
    var tp = tplById(tplId); if (!tp) return null;
    var d = clone(tp.def);
    d.tplId = tp.id; d.kind = tp.kind; d.intent = tp.intent || null; d.layer = tp.layer;
    d.name = pick(tp.name, f); d.scope = 'all'; d.residents = [];
    if (tp.kind === 'brief') d.sections = D.briefSections.slice();
    if (tp.kind === 'changes') d.sections = D.changeSections.slice();
    if (tp.kind === 'history') {
      d.sections = D.historySections.slice();
      var first = (D.history[f.id] || {}).featured || (activeResidents(f)[0] || {}).room;
      d.residents = first ? [first] : [];
    }
    if (d.cond != null) d.base = d.cond;
    return d;
  }

  /* Thresholds can only be made stricter than the template's layer. Returns an error text or null. */
  function validate(def, f) {
    var tp = tplById(def.tplId);
    if (!tp) return t(f, 'rep_err_tpl');
    if (def.kind === 'history' && !(def.residents && def.residents.length)) return t(f, 'rep_err_resident');
    if ((def.kind === 'brief' || def.kind === 'changes') && !(def.sections && def.sections.length)) return t(f, 'rep_err_sections');
    if (!def.recipients || !def.recipients.length) return t(f, 'rep_err_recipients');
    if (tp.def.cond != null) {
      var c = Number(def.cond), base = tp.def.cond;
      if (isNaN(c)) return t(f, 'rej_invalid');
      var looser = tp.def.strict === 'down' ? c > base : c < base;
      if (looser || (tp.def.min != null && c < tp.def.min)) {
        return t(f, 'rep_err_loosen', { base: base, layer: t(f, 'layer_' + tp.layer), dir: t(f, tp.def.strict === 'down' ? 'dir_le' : 'dir_ge') });
      }
    }
    return null;
  }

  function runList(def, f) {
    var note = null, out = [];
    activeResidents(f).filter(function (r) {
      return (def.scope === 'all' || r.unit === def.scope) && (!def.residents.length || def.residents.indexOf(r.room) >= 0);
    }).forEach(function (r) {
      var c = Number(def.cond), w = Number(def.win), detail = null;
      switch (def.intent) {
        case 'intake':
          var days = Math.min(Math.max(1, w), r.intake.length);
          if (w > r.intake.length) note = t(f, 'det_note');
          if (r.intake.slice(-days).every(function (x) { return x < c; })) detail = t(f, 'det_intake', { vals: r.intake.map(function (x) { return x + '%'; }).join(' · ') });
          break;
        case 'weight': if (r.weight30 <= -c) detail = t(f, 'det_weight', { v: num(f, r.weight30) }); break;
        case 'falls': if (r.falls7 >= c) detail = t(f, 'det_falls', { v: r.falls7 }); break;
        case 'refused': if (r.refusals7 >= c) detail = t(f, 'det_refused', { v: r.refusals7 }); break;
        case 'care_level': if (r.needAreas >= c) detail = t(f, 'det_care_level', { v: r.needAreas }); break;
        case 'family': if (r.family >= c) detail = t(f, 'det_family', { v: r.family }); break;
        case 'appts':
          var a = r.appts.filter(function (x) { return x.in <= w; });
          if (a.length) detail = a.map(function (x) { return shortDate(f, x.in) + ' · ' + x.label; }).join(' / ');
          break;
      }
      if (detail) out.push({ room: r.room, name: r.name, unit: r.unit, detail: detail, sort: def.intent === 'weight' ? r.weight30 : 0 });
    });
    out.sort(function (a, b) { return a.sort - b.sort || a.room.localeCompare(b.room, undefined, { numeric: true }); });
    return { kind: 'list', matches: out, count: out.length, note: note };
  }

  function runBrief(def, f) {
    var unitOf = {}; (D.residents[f.id] || []).forEach(function (r) { unitOf[r.room] = r.unit; });
    var inScope = function (room) { return def.scope === 'all' || unitOf[room] === def.scope; };
    var items = buildItems(f).filter(function (it) { return inScope(it.room); });
    items.sort(function (a, b) { return SEV[a.sev] - SEV[b.sev]; });
    var sections = def.sections.map(function (s) {
      if (s === 'changes') {
        var ch = D.changes[f.id] || {}, list = [];
        ['admissions', 'discharges', 'transfers', 'falls'].forEach(function (k) { (ch[k] || []).forEach(function (x) { if (inScope(x.split(' ')[0])) list.push(x); }); });
        return { id: s, lines: list };
      }
      if (s === 'week') return { id: s, lines: (D.week[f.id] || []).filter(function (w) { return inScope(w.room); }).map(function (w) { return w.date + ' · ' + w.room + ' · ' + w.text; }) };
      return { id: s, lines: items.filter(function (it) { return it.section === s; }).map(function (it) { return it.room + ' · ' + it.title; }) };
    });
    var earlier = [];
    if (Number(def.win) > 24) {
      earlier = (D.carried[f.id] || []).filter(function (c) { return inScope(c.room); }).map(function (c) { return c.room + ' · ' + c.text; });
    }
    var total = sections.reduce(function (n, s) { return n + s.lines.length; }, 0) + earlier.length;
    return { kind: 'brief', sections: sections, earlier: earlier, count: total, win: Number(def.win) };
  }

  function runHistory(def, f) {
    var room = def.residents[0], r = (D.residents[f.id] || []).filter(function (x) { return x.room === room; })[0];
    if (!r) return { kind: 'history', missing: true };
    var H = D.history[f.id] || { care: {}, residents: {} }, h = H.residents[room] || { events: [] };
    var win = Number(def.win) || 90, seed = f.id + room;
    var out = { kind: 'history', room: r.room, name: r.name, unit: r.unit, win: win, sections: def.sections, trends: [] };
    var today = new Date(f.date + 'T12:00:00');
    var dayStr = function (d) { var x = new Date(today); x.setDate(x.getDate() + d); return x.toLocaleDateString(f.locale, { day: 'numeric', month: 'short' }); };

    /* weight (kg): flat with small noise, then the 30-day change */
    var base = 52 + (hash(seed) % 30), step = win <= 30 ? 3 : 7, wpts = [];
    for (var d = -win; d <= 0; d += step) {
      var v = d >= -30 ? base * (1 + (r.weight30 / 100) * (d + 30) / 30) : base * (1 + (rnd(seed + 'w' + d) - 0.5) * 0.008);
      wpts.push({ x: d, label: dayStr(d), v: Math.round(v * 10) / 10 });
    }
    if (wpts[wpts.length - 1].x !== 0) wpts.push({ x: 0, label: dayStr(0), v: Math.round(base * (1 + r.weight30 / 100) * 10) / 10 });
    out.weight = { points: wpts, change30: r.weight30, unit: 'kg' };

    /* meal intake (% eaten), daily, last 14 days; the last 3 come from the residents file */
    var mean = r.intake.reduce(function (a, b) { return a + b; }, 0) / r.intake.length, ipts = [];
    for (var i = -13; i <= 0; i++) {
      var val = i >= -2 ? r.intake[i + 2] : Math.max(0, Math.min(100, Math.round((mean + (r.weight30 < -2 ? 15 : 4) * (-i) / 13 + (rnd(seed + 'i' + i) - 0.5) * 14) / 5) * 5));
      ipts.push({ x: i, label: dayStr(i), v: val });
    }
    out.intake = { points: ipts };

    /* weekly counts for falls and refusals */
    var weeks = Math.min(Math.round(win / 7), 13), falls = [], refs = [];
    for (var k = weeks - 1; k >= 0; k--) {
      var lbl = dayStr(-7 * k);
      falls.push({ label: lbl, v: k === 0 ? r.falls7 : (r.falls7 && rnd(seed + 'f' + k) > 0.75 ? 1 : 0) });
      refs.push({ label: lbl, v: k === 0 ? r.refusals7 : Math.max(0, Math.round(r.refusals7 * (1 - k / weeks) + (rnd(seed + 'r' + k) - 0.6) * 2)) });
    }
    out.falls = { weeks: falls, total: falls.reduce(function (a, b) { return a + b.v; }, 0) };
    out.refusals = { weeks: refs, total: refs.reduce(function (a, b) { return a + b.v; }, 0) };

    out.care = { level: h.care || H.care.fallback, label: H.care.label, gap: r.needAreas,
      gapWeeks: [0, 1, 2, 3, 4].map(function (w) { return { label: dayStr(-7 * (4 - w)), v: Math.round(r.needAreas * w / 4) }; }) };
    out.family = { signals: r.family };

    /* events: earlier history + today's source notes */
    var from = new Date(today); from.setDate(from.getDate() - win);
    var ev = (h.events || []).filter(function (e) { return new Date(e.date + 'T12:00:00') >= from; }).map(function (e) {
      return { when: whenStr(e.date + 'T00:00', false, f), sort: e.date, sys: e.sys, kind: e.kind, label: e.label, text: e.text || null };
    });
    var fromIso = from.toISOString().slice(0, 10);
    D.notes.filter(function (n) { return n.room === room && n.id.indexOf(f.id + '-') === 0 && isoFromNote(n.time, f) >= fromIso; }).forEach(function (n) {
      var iso = isoFromNote(n.time, f), clean = n.text.replace(/^["“]\s*|\s*["”]$/g, '');
      ev.push({ when: whenStr(iso, /\d{2}:\d{2}/.test(n.time), f), sort: iso, sys: n.sys, kind: n.kind, label: n.sys === 'ehr' ? clean : null, text: n.sys === 'voize' ? clean : null });
    });
    ev.sort(function (a, b) { return a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0; });
    out.events = ev;

    /* plain-words findings, each tied to a number above */
    var tr = out.trends;
    if (r.weight30 <= -3) tr.push(t(f, 'hist_tr_weight', { v: num(f, r.weight30) }));
    var early = ipts.slice(0, 7).reduce(function (a, b) { return a + b.v; }, 0) / 7, late = ipts.slice(-3).reduce(function (a, b) { return a + b.v; }, 0) / 3;
    if (early - late >= 8) tr.push(t(f, 'hist_tr_intake', { a: Math.round(early), b: Math.round(late) }));
    if (r.falls7) tr.push(t(f, 'hist_tr_falls', { v: out.falls.total, w: weeks }));
    if (r.refusals7 >= 2) tr.push(t(f, 'hist_tr_refusals', { v: r.refusals7 }));
    if (r.needAreas >= 2) tr.push(t(f, 'hist_tr_care', { v: r.needAreas, level: H.care.label }));
    if (r.family) tr.push(t(f, 'hist_tr_family', { v: r.family }));
    var vz = ev.filter(function (e) { return e.sys === 'voize'; }).length;
    if (vz) tr.push(t(f, 'hist_tr_voize', { v: vz }));
    if (!tr.length) tr.push(t(f, 'hist_tr_stable'));
    return out;
  }
  function whenStr(iso, withTime, f) {
    var d = new Date(iso.slice(0, 10) + 'T12:00:00');
    return d.toLocaleDateString(f.locale, { day: 'numeric', month: 'short', year: 'numeric' }) + (withTime ? ' ' + iso.slice(11, 16) : '');
  }
  function isoFromNote(s, f) {
    var m = s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/);
    if (!m) { var my = s.match(/^(\d{1,2})\/(\d{4})/); return my ? my[2] + '-' + String(+my[1]).padStart(2, '0') + '-01T00:00' : f.date + 'T00:00'; }
    var a = +m[1], b = +m[2];
    var mo = f.market === 'US' ? a : b, da = f.market === 'US' ? b : a;
    return m[3] + '-' + String(mo).padStart(2, '0') + '-' + String(da).padStart(2, '0') + 'T' + ((s.match(/\d{2}:\d{2}/) || ['00:00'])[0]);
  }

  function runChanges(def, f) {
    var unitOf = {}; (D.residents[f.id] || []).forEach(function (r) { unitOf[r.room] = r.unit; });
    var ch = D.changes[f.id] || {};
    var groups = def.sections.map(function (k) {
      return { id: k, lines: (ch[k] || []).filter(function (x) { var room = x.split(' ')[0]; return def.scope === 'all' || unitOf[room] === def.scope; }) };
    });
    return { kind: 'changes', groups: groups, count: groups.reduce(function (a, g) { return a + g.lines.length; }, 0), win: Number(def.win),
             note: Number(def.win) > 24 ? t(f, 'chg_note') : null };
  }
  function runReport(def, f) {
    if (def.kind === 'changes') return runChanges(def, f);
    if (def.kind === 'brief') return runBrief(def, f);
    if (def.kind === 'history') return runHistory(def, f);
    return runList(def, f);
  }

  /* ── Free-text questions: understand, find the template, list what still needs clarifying ── */
  var ASK_INTENTS = [
    { id: 'changes', re: /admission|discharg|transfer|changes since|overnight|aufnahme|entlass|verlegung|änderung|entrée|sortie|transfert|changement/ },
    { id: 'history', re: /histor|trend|over time|verlauf|tendanc|évolution|evolution/ },
    { id: 'brief', re: /daily brief|24.?h report|whole brief|tagesbericht|transmissions/ },
    { id: 'care_level', re: /care grade|care level|significant.change|needs exceed|last assessment|pflegegrad|höherstuf|\bnba\b|\bgir\b|dépendance|réévaluation|mds/ },
    { id: 'family', re: /famil|daughter|\bson\b|husband|wife|relative|angehörig|tochter|\bsohn\b|\bfille\b|\bfils\b|proche/ },
    { id: 'weight', re: /weigh|gewicht|poids|lost weight|abgenommen/ },
    { id: 'falls', re: /\bfall|\bfell\b|sturz|stürz|chute|tomb/ },
    { id: 'refused', re: /refus|declin|verweiger|ablehn/ },
    { id: 'appts', re: /appointment|\blabs?\b|transport|termin|labor|rendez|\brdv\b|bilan|consultation|this week|next week/ },
    { id: 'intake', re: /\bate\b|\beat|meal|intake|food|lunch|dinner|gegessen|mahlzeit|\bessen|nahrung|repas|mang|alimenta|apport/ }
  ];
  var ASK_UNRELIABLE = [
    { term: 'term_mood', re: /\bmood|stimmung|laune|humeur|\bmoral\b|happy|sad\b|traurig|triste/ },
    { term: 'term_sleep', re: /sleep (well|badly|poorly)|sleep quality|schlafqualit|schläft schlecht|qualité du sommeil|dort mal/ },
    { term: 'term_lonely', re: /lonel|einsam|isolé|solitude/ }
  ];
  var INTENT_TPL = { changes: 't-core-changes', history: 't-core-history', brief: 't-core-brief', family: 't-op-family', weight: 't-op-weight',
    falls: 't-fac-falls', refused: 't-fac-refused', appts: 't-core-week', intake: 't-core-intake' };
  function askNum(text, unitRe) { var m = text.match(new RegExp('(\\d+(?:[.,]\\d+)?)\\s*' + unitRe, 'i')); return m ? parseFloat(m[1].replace(',', '.')) : null; }
  /* Which dimensions a kind of report needs, in the order the agent asks about them */
  function askDims(def, tp) {
    if (def.kind === 'history') return ['resident', 'win'];
    if (def.kind === 'brief' || def.kind === 'changes') return ['win', 'scope'];
    var d = ['scope'];
    if (tp.def.cond != null && condOptions(tp).length > 1) d.push('cond');
    if (winOptions(def).length > 1) d.push('win');
    return d;
  }
  function condOptions(tp) {
    var b = tp.def.cond, out = [b];
    if (tp.def.strict === 'down') { [b - 1, b - 2].forEach(function (v) { if (v >= (tp.def.min != null ? tp.def.min : 0.5)) out.push(v); }); }
    else { [b + 10, b + 25].forEach(function (v) { if (v <= 100) out.push(v); }); }
    return out;
  }
  function winOptions(def) {
    if (def.winOptions) return def.winOptions.slice();
    if (def.intent === 'weight' || def.intent === 'care_level') return [];
    if (def.winUnit === 'consec') return [2, 3];
    if (def.winUnit === 'next') return [7, 14];
    return [def.win, def.win * 2, 30].filter(function (v, i, a) { return a.indexOf(v) === i && v <= 90; });
  }
  function understand(text, f) {
    var q = String(text || '').toLowerCase();
    for (var i = 0; i < ASK_UNRELIABLE.length; i++) if (ASK_UNRELIABLE[i].re.test(q)) return { ok: false, reason: t(f, 'ref_term', { term: t(f, ASK_UNRELIABLE[i].term) }) };
    var intent = null;
    for (var j = 0; j < ASK_INTENTS.length; j++) if (ASK_INTENTS[j].re.test(q)) { intent = ASK_INTENTS[j].id; break; }
    if (!intent) return { ok: false, reason: t(f, 'ref_unknown') };
    var tplId = intent === 'care_level' ? 't-' + f.market.toLowerCase() + '-care' : INTENT_TPL[intent];
    var tp = tplById(tplId), def = newDefinition(tplId, f), known = {}, notes = [];
    def.name = (text.trim().charAt(0).toUpperCase() + text.trim().slice(1)).replace(/\?$/, '').slice(0, 70);
    /* units */
    f.units.forEach(function (u) { if (q.indexOf(u.toLowerCase()) >= 0) { def.scope = u; known.scope = true; } });
    if (/all units|whole home|alle wohnbereiche|toutes les unités/.test(q)) known.scope = true;
    /* resident for history */
    if (def.kind === 'history') {
      var rm = q.match(/(?:room|zimmer|zi\.?|chambre|ch\.?)\s*(\d+)/) || q.match(/\b(\d{2,3})\b/);
      var hit = rm && activeResidents(f).filter(function (r) { return r.room === rm[1]; })[0];
      if (!hit) activeResidents(f).forEach(function (r) { if (q.indexOf(r.name.toLowerCase().split(' ').slice(-1)[0]) >= 0) hit = r; });
      if (hit) { def.residents = [hit.room]; known.resident = true; }
    }
    /* time window */
    var h = askNum(q, '(?:h\\b|hours|stunden|std|heures)'), dys = askNum(q, '(?:days?|tagen?|jours?)');
    if (/this month|last month|diesen monat|ce mois/.test(q) && !dys) dys = 30;
    if (/this week|last week|diese woche|cette semaine/.test(q) && !dys) dys = 7;
    if (h && def.winUnit === 'h') { def.win = h; known.win = true; }
    else if (dys && def.winUnit !== 'h') { def.win = dys; known.win = true; }
    /* schedule hints */
    if (/monday|montag|lundi/.test(q)) def.schedule = 'mondays';
    /* threshold: only stricter than the template */
    var c = tp.def.cond != null ? askNum(q, '(?:%|percent|prozent|pour ?cent|times|mal|fois|falls?|stürze|chutes?)') : null;
    if (c != null) {
      var looser = tp.def.strict === 'down' ? c > tp.def.cond : c < tp.def.cond;
      if (looser) { def.name = pick(tp.name, f); notes.push(t(f, 'ask_loosen', { base: tp.def.cond + (def.intent === 'weight' || def.intent === 'intake' ? ' %' : ''), layer: t(f, 'layer_' + tp.layer) })); }
      else def.cond = c;
      known.cond = true;
    }
    var missing = askDims(def, tp).filter(function (d) { return !known[d]; });
    return { ok: true, def: def, tplName: pick(tp.name, f), missing: missing, notes: notes };
  }
  /* Options for one clarifying question, first = default */
  function askOptions(dim, def, f) {
    var tp = tplById(def.tplId), pct = def.intent === 'weight' || def.intent === 'intake' ? ' %' : '';
    if (dim === 'scope') return [{ v: 'all', label: t(f, 'who_all') }].concat(f.units.map(function (u) { return { v: u, label: u }; }));
    if (dim === 'cond') return condOptions(tp).map(function (v, i) { return { v: v, label: t(f, 'cond_' + def.intent) + ' ' + v + pct + (i === 0 ? ' (' + t(f, 'layer_' + tp.layer) + ')' : '') }; });
    if (dim === 'win') return winOptions(def).sort(function (a, b) { return (b === def.win) - (a === def.win); }).map(function (v) {
      return { v: v, label: def.winUnit === 'h' ? t(f, 'win_hours', { n: v }) : def.winUnit === 'consec' ? v + ' ' + t(f, 'win_consec') : t(f, def.winUnit === 'next' ? 'win_next' : 'win_days').replace('…', v) };
    });
    if (dim === 'resident') {
      var feat = Object.keys(((D.history[f.id] || {}).residents) || {});
      var pref = (D.history[f.id] || {}).featured;
      var list = activeResidents(f).filter(function (r) { return feat.indexOf(r.room) >= 0; });
      list.sort(function (a) { return a.room === pref ? -1 : 0; });
      return list.slice(0, 5).map(function (r) { return { v: r.room, label: r.room + ' · ' + r.name }; });
    }
    return [];
  }


  /* ── Tasks from the AI meeting ── */
  function tasksFor(f) {
    var M = D.meetings[f.id] || { earlier: [] }, done = Store.get('taskDone', {});
    var mine = (Store.get('tasks', {})[f.id] || []);
    return M.earlier.concat(mine).map(function (x) {
      var o = clone(x); o.owner = person(f, x.fn); o.done = !!done[x.id]; return o;
    }).sort(function (a, b) { return (a.due + (a.time || '')) < (b.due + (b.time || '')) ? -1 : 1; });
  }

  function listReports(f) {
    return Store.get('reports', []).filter(function (r) { return r.facilityId === f.id && r.def && r.def.tplId; });
  }

  /* ── Public API ── */
  var Agent = {
    getBrief: function (facilityId, date, opts) {
      var missing = !!(opts && opts.missing);
      return call('getBrief', [facilityId, date, missing], function () {
        var f = fac(facilityId);
        var items = buildItems(f).map(function (it) { return decorateItem(it, f, missing); });
        items.sort(function (a, b) { return SEV[a.sev] - SEV[b.sev]; });
        var by = function (s) { return items.filter(function (i) { return i.section === s; }); };
        return {
          facilityId: f.id, date: date || f.date, generatedAt: f.generatedAt, loadedAt: f.loadedAt,
          dataStatus: {
            complete: !missing,
            refreshedAt: missing ? f.lastReceived : f.loadedAt,
            lastReceived: f.lastReceived
          },
          sections: [
            { id: 'changes', changes: D.changes[f.id] },
            { id: 'urgent', items: by('urgent') },
            { id: 'contradictions', items: by('contradictions') },
            { id: 'followups', items: by('followups') },
            { id: 'revenue', items: by('revenue') },
            { id: 'inspection', items: by('inspection') },
            { id: 'myreports', reports: listReports(f).map(function (r) { var o = clone(r); o.preview = runReport(r.def, f); return o; }) }
          ],
          versions: { label: versionsLabel(f), model: MODEL }
        };
      });
    },

    getEvidence: function (itemId, opts) {
      var missing = !!(opts && opts.missing);
      return call('getEvidence', [itemId, missing], function () {
        var found = findItem(itemId);
        if (!found || (opts && opts.facilityId && found.f.id !== opts.facilityId)) return null;  /* a leader only sees their own home */
        var f = found.f, it = decorateItem(found.item, f, missing);
        var notes = it.notes.map(function (id) { return noteIndex[id]; }).filter(Boolean);
        if (it.genNote) notes.push(it.genNote);
        var ehr = notes.filter(function (n) { return n.sys === 'ehr'; }).length;
        var rules = it.rules.map(function (id) { return decorateRule(ruleById(id), f); });
        var trace = [t(f, 'tr_load', { n: notes.length, room: it.room, ehr: ehr, voize: notes.length - ehr })];
        rules.forEach(function (r) { trace.push(t(f, 'tr_rule', { id: r.id, v: /^\d/.test(r.version) ? 'v' + r.version : r.version, layer: t(f, 'layer_' + r.layer) })); });
        it.checked.forEach(function (c) { trace.push(t(f, 'tr_check', { q: c.q, a: c.a })); });
        if (it.incomplete) trace.push(t(f, 'tr_missing', { time: f.lastReceived }));
        trace.push(t(f, 'tr_class', { section: t(f, 'sec_' + it.section), fn: it.fnTitle, conf: t(f, 'conf_' + it.conf) }));
        return {
          item: it, facilityId: f.id, ehr: f.ehr, notes: notes, rules: rules,
          checked: it.checked, notSure: it.notSure, trace: trace,
          audit: { data: f.date + ' ' + f.loadedAt, rules: versionsLabel(f), model: MODEL, user: f.user.name + ' (' + roleTitle(f, f.user.fn) + ')' }
        };
      });
    },

    getMeetingView: function (facilityId, opts) {
      var missing = !!(opts && opts.missing);
      return call('getMeetingView', [facilityId, missing], function () {
        var f = fac(facilityId);
        var done = Store.get('done', {}), sent = Store.get('sent', {}), agenda = Store.get('agenda', {});
        var items = buildItems(f).filter(function (it) { return !done[it.id]; })
          .map(function (it) { var o = decorateItem(it, f, missing); o.sent = sent[it.id] ? person(f, sent[it.id].fn) : null; o.agenda = agenda[it.id] || null; return o; });
        items.sort(function (a, b) { return SEV[a.sev] - SEV[b.sev]; });
        /* the agenda is what the leader decided to bring to the meeting, grouped by who should hear it */
        var groups = ['team'].concat(D.assignable).map(function (fn) {
          return { fn: fn, person: person(f, fn), items: items.filter(function (it) { return it.agenda && it.agenda.fn === fn; }) };
        }).filter(function (g) { return g.items.length; });
        var others = items.filter(function (it) { return !it.agenda; });
        return {
          groups: groups, others: others, meeting: f.meeting,
          dataStatus: { complete: !missing, lastReceived: f.lastReceived },
          carried: (D.carried[f.id] || []).map(function (c) { var o = clone(c); o.fnTitle = roleTitle(f, c.fn); return o; }),
          calls: (D.calls[f.id] || []).map(function (c) { var o = clone(c); o.fnTitle = roleTitle(f, c.fn); return o; })
        };
      });
    },

    /* Free-text question: what the agent understood, and the clarifying questions it still needs answered (with chip options) */
    askQuestion: function (text, facilityId) {
      return call('askQuestion', [text, facilityId], function () {
        var f = fac(facilityId), u = understand(text, f);
        if (!u.ok) return { ok: false, reason: u.reason, examples: [t(f, 'ex_1'), t(f, 'ex_2'), t(f, 'ex_5'), t(f, 'ex_3'), t(f, 'ex_4')] };
        u.questions = u.missing.map(function (d) { return { dim: d, text: t(f, 'q_' + d + (d === 'cond' ? '_' + u.def.intent : '')), options: askOptions(d, u.def, f) }; })
          .filter(function (q) { return q.options.length > 1; });
        return u;
      });
    },

    /* AI meeting: the recorded transcript (speaker names resolved), and the tasks voize extracts from it */
    getTranscript: function (facilityId) {
      return call('getTranscript', [facilityId], function () {
        var f = fac(facilityId), M = D.meetings[f.id] || { transcript: [] };
        return M.transcript.map(function (l) { var o = clone(l); o.speaker = person(f, l.who); return o; });
      });
    },
    extractTasks: function (facilityId) {
      return call('extractTasks', [facilityId], function () {
        var f = fac(facilityId), M = D.meetings[f.id] || { tasks: [] };
        return M.tasks.map(function (x, i) { var o = clone(x); o.key = 'x' + i; o.owner = person(f, x.fn); return o; });
      });
    },
    addTasks: function (tasks, facilityId) {
      return call('addTasks', [tasks, facilityId], function () {
        var f = fac(facilityId), all = Store.get('tasks', {}), seq = Store.get('taskSeq', 0);
        all[f.id] = all[f.id] || [];
        tasks.forEach(function (x) { seq++; all[f.id].push({ id: f.id + '-t' + seq, fn: x.fn, text: x.text, room: x.room, item: x.item, due: x.due, time: x.time || '', source: t(f, 'task_src_today', { time: f.meeting }) }); });
        Store.set('tasks', all); Store.set('taskSeq', seq);
        return { ok: true, n: tasks.length };
      });
    },
    getTasks: function (facilityId) {
      return call('getTasks', [facilityId], function () { return tasksFor(fac(facilityId)); });
    },
    setTaskDone: function (taskId, done) {
      return call('setTaskDone', [taskId, done], function () {
        var d = Store.get('taskDone', {}); if (done) d[taskId] = true; else delete d[taskId]; Store.set('taskDone', d); return { ok: true };
      });
    },
    /* Beta: put every item not yet on the agenda on it, each with the person the agent suggests */
    autoAssignAll: function (facilityId) {
      return call('autoAssignAll', [facilityId, Store.get('agenda', {})], function () {
        var f = fac(facilityId), a = Store.get('agenda', {}), done = Store.get('done', {}), n = 0;
        buildItems(f).forEach(function (it) {
          if (done[it.id] || a[it.id]) return;
          a[it.id] = { fn: it.fn === f.user.fn ? 'team' : it.fn, discussed: false, auto: true }; n++;
        });
        Store.set('agenda', a);
        return { ok: true, n: n };
      });
    },

    getTemplates: function (facilityId) {
      return call('getTemplates', [facilityId], function () {
        var f = fac(facilityId);
        return templatesFor(f).map(function (tp) {
          return { id: tp.id, layer: tp.layer, kind: tp.kind, name: pick(tp.name, f), desc: pick(tp.desc, f) };
        });
      });
    },

    newDefinition: function (templateId, facilityId) {
      return call('newDefinition', [templateId, facilityId], function () { return newDefinition(templateId, fac(facilityId)); });
    },

    previewReport: function (definition, facilityId) {
      return call('previewReport', [definition, facilityId], function () {
        var f = fac(facilityId), err = validate(definition, f);
        if (err) return { ok: false, reason: err };
        var p = runReport(definition, f); p.ok = true; return p;
      });
    },

    saveReport: function (definition, scope, facilityId, reportId) {
      return call('saveReport', [definition, scope, facilityId, reportId || null], function () {
        var f = fac(facilityId), err = validate(definition, f);
        if (err) return { ok: false, reason: err };
        var reports = Store.get('reports', []);
        if (reportId) {  /* editing an existing report keeps its id and who it is shared with */
          var ex = reports.filter(function (x) { return x.id === reportId; })[0];
          if (ex) { ex.def = clone(definition); Store.set('reports', reports); return { ok: true, report: ex, message: t(f, 'saved_changes') }; }
        }
        var seq = Store.get('reportSeq', 0) + 1; Store.set('reportSeq', seq);
        var layer = scope === 'group' ? 'operator' : scope;
        var rep = { id: 'r' + seq, facilityId: f.id, def: clone(definition), scope: scope, layer: layer,
          status: scope === 'group' ? 'pending' : 'active', by: f.user.name };
        reports.push(rep); Store.set('reports', reports);
        return { ok: true, report: rep, message: scope === 'group' ? t(f, 'saved_group', { op: f.operator.name }) : t(f, 'saved_ok') };
      });
    },

    deleteReport: function (reportId) {
      return call('deleteReport', [reportId], function () {
        Store.set('reports', Store.get('reports', []).filter(function (r) { return r.id !== reportId; }));
        return { ok: true };
      });
    },

    getRules: function (facilityId) {
      return call('getRules', [facilityId], function () {
        var f = fac(facilityId);
        return {
          layers: D.layers.map(function (l) { return { id: l, name: layerName(l, f) }; }),
          rules: rulesFor(f).map(function (r) { return decorateRule(r, f); }),
          reports: listReports(f)
        };
      });
    },

    updateRule: function (ruleId, newValue, layer, facilityId) {
      var fid = facilityId || Store.get('facility', 'us');
      return call('updateRule', [ruleId, newValue, layer, fid, Store.get('overrides', {})], function () {
        var f = fac(fid), r = ruleById(ruleId);
        var reject = function (reason) { return { ok: false, reason: reason, rule: r ? decorateRule(r, f) : null }; };
        if (!r) return reject('Unknown rule');
        if (r.locked) return reject(t(f, 'rej_locked'));
        var tIdx = LAYER_IDX[layer], rIdx = LAYER_IDX[r.layer];
        var owner = tIdx === rIdx && layer === 'facility';
        if (tIdx == null || (tIdx <= rIdx && !owner)) return reject(t(f, 'rej_layer'));
        if (newValue === 'off') return reject(t(f, 'rej_off', { layer: layerName(r.layer, f) }));
        if (!r.param) return reject(t(f, 'rej_layer'));
        var n = parseFloat(String(newValue).replace(',', '.'));
        if (isNaN(n) || n <= 0) return reject(t(f, 'rej_invalid'));
        var current = effective(r, f, layer);
        var all = Store.get('overrides', {});
        all[f.id] = all[f.id] || {}; all[f.id][r.id] = all[f.id][r.id] || {};
        var at = f.date + ' ' + f.meeting;
        if (owner) {
          if (n === r.param.v) return reject(t(f, 'rej_same', { v: fmtVal(r, f, n) }));
          var prevBase = r.param.v;
          all[f.id][r.id].facility = { value: n, at: at, from: prevBase };
          Store.set('overrides', all);
          return { ok: true, message: t(f, 'acc_tight', { layer: t(f, 'layer_facility'), from: fmtVal(r, f, prevBase), to: fmtVal(r, f, n) }), rule: decorateRule(r, f) };
        }
        var parent = effective(r, f, D.layers[tIdx - 1]);
        if (n === current.v) return reject(t(f, 'rej_same', { v: fmtVal(r, f, n) }));
        var tighter = r.param.dir === 'min' ? n < parent.v : n > parent.v;
        if (!tighter) return reject(t(f, 'rej_loosen', { from: fmtVal(r, f, parent.v), to: fmtVal(r, f, n), layer: layerName(parent.src, f) }));
        all[f.id][r.id][layer] = { value: n, at: at, from: current.v };
        /* a personal value looser than the new facility value no longer makes sense */
        var p = all[f.id][r.id].personal;
        if (layer === 'facility' && p && !(r.param.dir === 'min' ? p.value < n : p.value > n)) delete all[f.id][r.id].personal;
        Store.set('overrides', all);
        return { ok: true, message: t(f, 'acc_tight', { layer: t(f, 'layer_' + layer), from: fmtVal(r, f, current.v), to: fmtVal(r, f, n) }), rule: decorateRule(r, f) };
      });
    },

    revertRule: function (ruleId, layer, facilityId) {
      var fid = facilityId || Store.get('facility', 'us');
      return call('revertRule', [ruleId, layer, fid], function () {
        var f = fac(fid), all = Store.get('overrides', {});
        if (all[f.id] && all[f.id][ruleId]) { delete all[f.id][ruleId][layer]; Store.set('overrides', all); }
        return { ok: true, message: t(f, 'acc_revert'), rule: decorateRule(ruleById(ruleId), f) };
      });
    },

    submitFeedback: function (itemId, value, text) {
      return call('submitFeedback', [itemId, value, text || ''], function () {
        if (value === 'missed') {
          var m = Store.get('missed', []); m.push({ facilityId: itemId, text: text || '' }); Store.set('missed', m);
        } else {
          var fb = Store.get('feedback', {});
          if (fb[itemId] === value) delete fb[itemId]; else fb[itemId] = value;
          Store.set('feedback', fb);
        }
        return { ok: true };
      });
    },

    /* Sends an item to a person by email (simulated). Nothing leaves the browser. */
    sendItem: function (itemId, functionId, note, facilityId) {
      return call('sendItem', [itemId, functionId, note || ''], function () {
        var f = fac(facilityId), sent = Store.get('sent', {});
        sent[itemId] = { fn: functionId, note: note || '' }; Store.set('sent', sent);
        return { ok: true, itemId: itemId, to: person(f, functionId), from: person(f, f.user.fn) };
      });
    },


    /* Setup flows: deterministic results for a step (resident matching, preview, shadow week, mapping test, release gate) */
    runSetupStep: function (flow, stepId) {
      return call('runSetupStep', [flow, stepId], function () {
        var r = D.setup.results[stepId];
        if (!r) throw new Error('Unknown setup step');
        return clone(r);
      });
    },

    /* The week ahead as calendar events: appointments, labs and transport, with what still needs sorting out */
    getWeek: function (facilityId) {
      return call('getWeek', [facilityId], function () {
        var f = fac(facilityId), year = +f.date.slice(0, 4);
        var events = (D.week[f.id] || []).concat((D.weekPast || {})[f.id] || []).map(function (w) {
          var m = w.date.match(/(\d{1,2})[\/.](\d{1,2})/), a = +m[1], b = +m[2];
          var month = f.market === 'US' ? a : b, day = f.market === 'US' ? b : a;
          var r = resident(f, w.room), txt = w.text.toLowerCase();
          var kind = /lab|labor|bilan|blut|bmp|cbc/.test(txt) ? 'lab' : /transport|fahrdienst/.test(txt) && !/consult|kardio|cardio/.test(txt) ? 'transport' : 'appt';
          return { date: year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0'), room: w.room, name: r ? r.name : '',
                   text: w.text, warn: w.warn || null, kind: kind };
        });
        events.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
        return { today: f.date, events: events, tasks: tasksFor(f) };
      });
    },

    /* The leader's meeting agenda: which items to bring up, and who should hear each one */
    addToMeeting: function (itemId, functionId) {
      return call('addToMeeting', [itemId, functionId], function () {
        var a = Store.get('agenda', {}); a[itemId] = { fn: functionId, discussed: !!(a[itemId] && a[itemId].discussed) }; Store.set('agenda', a);  /* a person chosen by the leader is no longer an automatic suggestion */
        return { ok: true };
      });
    },
    removeFromMeeting: function (itemId) {
      return call('removeFromMeeting', [itemId], function () {
        var a = Store.get('agenda', {}); delete a[itemId]; Store.set('agenda', a);
        return { ok: true };
      });
    },
    setDiscussed: function (itemId, discussed) {
      return call('setDiscussed', [itemId, discussed], function () {
        var a = Store.get('agenda', {}); if (a[itemId]) a[itemId].discussed = !!discussed; Store.set('agenda', a);
        return { ok: true };
      });
    },

    setDone: function (itemId, done) {
      return call('setDone', [itemId, done], function () {
        var d = Store.get('done', {}); if (done) d[itemId] = true; else delete d[itemId]; Store.set('done', d);
        return { ok: true };
      });
    }
  };

  /* Synchronous read helpers for the UI (no agent work involved) */
  Agent.local = {
    roleTitle: function (fid, fn) { return roleTitle(fac(fid), fn); },
    person: function (fid, fn) { return person(fac(fid), fn); },
    tasks: function (fid) { return tasksFor(fac(fid)); },
    defaultRecipient: function (fid, it) { return defaultRecipient(fac(fid), it); },
    onAgenda: function (fid, itemId) { var a = Store.get('agenda', {})[itemId]; return a ? { fn: a.fn, discussed: a.discussed, person: person(fac(fid), a.fn) } : null; },
    sentTo: function (fid, itemId) { var s = Store.get('sent', {})[itemId]; return s ? person(fac(fid), s.fn) : null; },
    roleLong: function (market, fn) { var r = D.roleTitles[market][fn]; return r ? r.long : fn; },
    listReports: function (fid) { return listReports(fac(fid)); },
    describeDefinition: function (def, fid) { var f = fac(fid); return describe(def, f); },
    template: function (id) { return tplById(id); },
    residents: function (fid) { return activeResidents(fac(fid)); }
  };
  function describe(def, f) {
    var parts = [];
    if (def.kind === 'changes') {
      parts.push(t(f, 'win_hours', { n: def.win }));
      parts.push(def.sections.map(function (k) { return t(f, k); }).join(', '));
    } else if (def.kind === 'brief') {
      parts.push(t(f, 'win_hours', { n: def.win }));
      parts.push(def.sections.length === D.briefSections.length ? t(f, 'all_sections') : t(f, 'n_sections', { n: def.sections.length }));
    } else if (def.kind === 'history') {
      var r = (D.residents[f.id] || []).filter(function (x) { return x.room === def.residents[0]; })[0];
      parts.push(r ? r.room + ' ' + r.name : '—');
      parts.push(t(f, 'win_days').replace('…', def.win));
    } else {
      var unit = (def.intent === 'intake' || def.intent === 'weight') ? (f.lang === 'en' ? '%' : ' %') : '';
      parts.push(t(f, 'cond_' + def.intent) + (def.cond != null ? ' ' + def.cond + unit : ''));
      parts.push(def.winUnit === 'consec' ? def.win + ' ' + t(f, 'win_consec') : t(f, def.winUnit === 'next' ? 'win_next' : 'win_days').replace('…', def.win));
      if (def.residents && def.residents.length) parts.push(t(f, 'n_residents', { n: def.residents.length }));
    }
    if (def.scope && def.scope !== 'all') parts.push(def.scope);
    parts.push(t(f, 'sched_' + def.schedule));
    parts.push('→ ' + def.recipients.map(function (fn) { return roleTitle(f, fn); }).join(', '));
    return parts.join(' · ');
  }

  window.Agent = Agent;
  window.Store = Store;
})();
