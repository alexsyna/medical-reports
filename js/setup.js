/* Setup: an admin creates a new home, or a new country package, in the system.
   Each step is a real form. Finishing a step records the events it creates (event-storming style),
   shown in the event log on the right. Progress is kept in the browser (Store key "setup2"); Reset demo clears it.
   voize-internal screens, shown in English. */
(function () {
  'use strict';
  var A = window.Agent, S = window.Store, D = window.DATA, I = window.I18N;
  var SU = D.setup, view = null, arg = null, running = {};

  /* ── Helpers ── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function getPath(o, p) { return p.split('/').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setPath(o, p, v) { var ks = p.split('/'), last = ks.pop(); ks.reduce(function (a, k) { if (a[k] == null) a[k] = {}; return a[k]; }, o)[last] = v; }
  function slug(name) { return String(name).replace(/^Dr\.?\s+/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, ''); }
  function roleT(m, fn, k) { var r = D.roleTitles[m] && D.roleTitles[m][fn]; return r ? r[k || 'long'] : fn; }
  function gfn(fn) { return I.t('en', 'gfn_' + fn); }

  function initState(flow) {
    if (flow === 'home') {
      var ex = SU.homeExample, c = ex.country;
      return { i: 0, done: {}, results: {}, events: [], v: {
        name: ex.name, city: ex.city, country: c, group: ex.group, newGroup: '', beds: ex.beds, units: clone(ex.units),
        connector: ex.connector, voize: 'rollout', map: defaultMap(c), match: {}, people: clone(ex.people),
        routing: SU.routing.map(function (r) { return r.fn; }), thr: {}, briefAt: ex.briefAt, meetingAt: ex.meetingAt, tpls: {}
      } };
    }
    var cx = SU.countryExample;
    return { i: 0, done: {}, results: {}, events: [], v: {
      name: cx.name, code: cx.code, lang: cx.lang, dateFormat: cx.dateFormat, hosting: cx.hosting, from: cx.from,
      words: cx.words.map(function (w) { return w.fr; }),
      titles: D.functions.reduce(function (o, fn) { o[fn] = { short: roleT('FR', fn, 'short'), long: roleT('FR', fn, 'long') }; return o; }, {}),
      careName: cx.careLevel.name, careScale: cx.careLevel.scale.join(', '), careNote: cx.careLevel.note,
      rules: D.rules.filter(function (r) { return r.layer === 'market' && r.market === 'FR'; }).reduce(function (o, r) { o[r.id] = r.param ? r.param.v : null; return o; }, {}),
      tplNames: D.templates.filter(function (x) { return x.layer === 'core' || (x.layer === 'market' && x.market === 'FR'); }).reduce(function (o, x) { o[x.id] = I.pick(x.name, 'fr'); return o; }, {}),
      connectors: SU.countries.FR.connectors.map(function (c) { return c.name; }), newConnector: '', map: defaultMap('FR'),
      legal: {}, version: 'FR 2026.10'
    } };
  }
  function defaultMap(country) { return (SU.records[country] || []).reduce(function (o, r) { o[r.type] = r.ev; return o; }, {}); }
  function st(flow) { var all = S.get('setup2', {}); return all[flow] || initState(flow); }
  function save(flow, s) { var all = S.get('setup2', {}); all[flow] = s; S.set('setup2', all); }
  function emit(s, name, detail) {
    s.events = s.events.filter(function (e) { return e.name !== name; });
    s.events.push({ name: name, detail: detail });
  }

  /* ── Form pieces ── */
  function field(label, html, hint) {
    return '<div class="sf"><label class="sf-l">' + esc(label) + '</label>' + html + (hint ? '<p class="sf-h">' + esc(hint) + '</p>' : '') + '</div>';
  }
  function input(key, val, attrs) { return '<input class="sf-i" data-sv="' + key + '" value="' + esc(val) + '"' + (attrs || '') + '>'; }
  function select(key, val, opts, attrs) {
    return '<select class="sf-i" data-sv="' + key + '"' + (attrs || '') + '>' + opts.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select>';
  }
  function check(key, on, label, meta) {
    return '<label class="su-chk' + (on ? ' on' : '') + '"><input type="checkbox" data-sv="' + key + '"' + (on ? ' checked' : '') + '> <span>' + esc(label) + (meta ? '<small>' + esc(meta) + '</small>' : '') + '</span></label>';
  }
  function table(head, rows, cls) {
    return '<div class="su-tw"><table class="su-t ' + (cls || '') + '"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function runBtn(flow, key, label, s) {
    if (running[flow + ':' + key]) return '<div class="loading small" role="status"><span class="spinner"></span>Agent is working…</div>';
    return '<button class="btn' + (s.results[key] ? '' : ' primary') + '" data-su="run" data-flow="' + flow + '" data-key="' + key + '">' + esc(s.results[key] ? 'Run again' : label) + '</button>';
  }
  function sticky(kind, text) { return '<span class="sticky st-' + kind + '">' + esc(text) + '</span>'; }
  var ESC = { 'Aggregate': 'agg', 'Aggregate (part of Home)': 'agg', 'External system': 'ext', 'External system adapter': 'ext', 'Domain event': 'ev', 'Translation (anti-corruption layer)': 'ext',
              'Actor': 'actor', 'Actor (instance)': 'actor', 'Command': 'cmd', 'Policy': 'pol', 'Read model': 'read', 'Bounded-context content': 'ctx' };
  var ok = function (b) { return b ? '<span class="su-ok">✓</span>' : '<span class="su-no">✕</span>'; };
  function eventOptions() { return SU.events.map(function (e) { return [e.id, e.id ? e.id + ' · ' + e.label : e.label]; }); }
  function mappingTable(flow, s, country) {
    return table(['Record type in the EHR', 'Records / week', 'Becomes common event', 'Connector’s confidence'], (SU.records[country] || []).map(function (r) {
      var cur = s.v.map[r.type];
      return [esc(r.type), String(r.n), select('map/' + r.type, cur, eventOptions(), ' aria-label="Event for ' + esc(r.type) + '"'),
        '<span class="cf cf-' + r.conf + '">' + esc(r.conf) + '</span>' + (cur ? '' : ' <span class="su-no small">not used</span>')];
    }), 'map-t');
  }

  /* ── New home ── */
  function C(s) { return SU.countries[s.v.country]; }
  function vz(s) { return s.v.voize === true || s.v.voize === 'used' ? 'used' : 'rollout'; }
  function homeDomain(s) { return slug(s.v.name).replace(/\./g, '-') + '.example'; }
  var HOME = [
    { id: 'home', title: 'Home and units', who: 'Admin', mins: 5, creates: ['HomeCreated', 'CountryPackageApplied', 'UnitsDefined'],
      body: function (s) {
        var c = C(s), groups = c.groups.map(function (g) { return [g, g]; }).concat([['__new', '+ New care group']]);
        var core = D.rules.filter(function (r) { return r.layer === 'core'; }).length, mk = D.rules.filter(function (r) { return r.layer === 'market' && r.market === s.v.country; }).length;
        return '<div class="sf-grid">' +
          field('Home name', input('name', s.v.name)) + field('City', input('city', s.v.city)) +
          field('Country', select('country', s.v.country, Object.keys(SU.countries).map(function (k) { return [k, SU.countries[k].name]; }), ''), 'Sets the country package: words, job titles, care-level system, national rules.') +
          field('Care group', select('group', s.v.group, groups, '') + (s.v.group === '__new' ? input('newGroup', s.v.newGroup, ' placeholder="Name of the new care group"') : ''), 'The home inherits the group’s quality rules.') +
          field('Home type', '<div class="sf-ro">' + esc(c.type) + '</div>') + field('Beds', input('beds', s.v.beds, ' type="number" min="1"')) + '</div>' +
          '<h4>Units</h4>' + table(['Unit name', 'Beds', ''], s.v.units.map(function (u, i) {
            return [input('units/' + i + '/name', u.name, ' aria-label="Unit name"'), input('units/' + i + '/beds', u.beds, ' type="number" min="0" aria-label="Beds" style="width:80px"'),
              s.v.units.length > 1 ? '<button class="icon-x" data-su="unit-del" data-i="' + i + '" aria-label="Remove unit">✕</button>' : ''];
          })) + '<button class="btn small" data-su="unit-add">+ Add unit</button>' +
          '<div class="inherit-box"><b>Inherited automatically</b><ul class="plain-l">' +
            '<li>🔒 ' + core + ' voize core safety rules (same in every home)</li>' +
            '<li>Country package ' + esc(c.pack) + ': ' + mk + ' national rules, ' + esc(c.careLevel) + ', local words and job titles</li>' +
            '<li>' + esc(s.v.group === '__new' ? 'A new care group starts with no group rules' : s.v.group + ': group quality rules') + '</li></ul></div>';
      },
      ready: function (s) { return !!(s.v.name && s.v.units.length && s.v.units.every(function (u) { return u.name; }) && (s.v.group !== '__new' || s.v.newGroup)) || 'Name the home, its care group and every unit.'; },
      finish: function (s) {
        emit(s, 'HomeCreated', s.v.name + ' · ' + s.v.city + ' · ' + s.v.beds + ' beds');
        emit(s, 'CountryPackageApplied', C(s).pack);
        emit(s, 'UnitsDefined', s.v.units.map(function (u) { return u.name; }).join(', '));
      } },

    { id: 'sources', title: 'Connect data sources', who: 'Admin + group IT', mins: 10, creates: function (s) { return ['SourceConnected', 'ReadAccessGranted'].concat(vz(s) === 'rollout' ? ['VoizeRolloutPlanned'] : []); },
      body: function (s) {
        var c = C(s), opts = c.connectors.map(function (x) { return [x.id, x.name]; }).concat([['__other', 'Other EHR (no connector yet)']]);
        var con = c.connectors.filter(function (x) { return x.id === s.v.connector; })[0];
        return '<p class="muted">The agent only reads. It never writes back to the EHR.</p>' +
          field('EHR used by this home', select('connector', s.v.connector, opts, ''),
            con ? 'Connector ready' + (con.homes ? ': already used by ' + con.homes + ' homes, reused as is.' : '.') : '') +
          (s.v.connector === '__other' ? '<div class="alert warn">No connector for this EHR yet. voize engineering builds one (one-time, about 4–6 weeks). You can finish setup now; data starts flowing when it’s ready, and every later home on that EHR reuses it.</div>' : '') +
          field('voize in this home', select('voize', vz(s), [['rollout', 'Not used yet: roll it out to the nurses with this setup'], ['used', 'Already used by the nurses, with its own resident list']]),
            vz(s) === 'rollout' ? 'Nurse accounts are created from the EHR’s staff list, and two 30-minute coaching sessions are planned before go-live. voize is the second source: it holds what the EHR forms leave out.'
                                : 'voize already has data for this home. Its resident list is linked to the EHR’s once, in the Residents step.') +
          '<h4>Read-only access</h4>' +
          (s.results.access ? '<p class="ok-text">✓ Read-only access granted to ' + esc(con ? con.name : 'the EHR') + ' (no write-back)</p>' : '<p class="muted small">Sends a request to the group’s IT to open read-only access for this home.</p>') +
          runBtn('home', 'access', 'Request read-only access', s);
      },
      ready: function (s) { return !!s.results.access || 'Read-only access is needed.'; },
      finish: function (s) {
        var con = C(s).connectors.filter(function (x) { return x.id === s.v.connector; })[0];
        emit(s, 'SourceConnected', (con ? con.name : 'Other EHR (connector pending)') + (vz(s) === 'used' ? ' + voize (already in use)' : ''));
        if (vz(s) === 'rollout') emit(s, 'VoizeRolloutPlanned', 'nurse accounts + 2 coaching sessions'); else s.events = s.events.filter(function (e) { return e.name !== 'VoizeRolloutPlanned'; });
        emit(s, 'ReadAccessGranted', 'read-only, no write-back');
      } },

    { id: 'mapping', title: 'Map records to events', who: 'Admin', mins: 10, creates: ['RecordTypesMapped'],
      body: function (s) {
        var r = s.results.mapping;
        return '<p class="muted">The connector proposes how each record type becomes a common event. Check the medium and low ones. Unmapped records are ignored by the rules.</p>' +
          mappingTable('home', s, s.v.country) + runBtn('home', 'mapping', 'Test on the last 7 days', s) +
          (r ? '<p class="ok-text">✓ ' + esc(r.coverage) + ' of records mapped over ' + r.days + ' days. ' + r.unmapped + ' records not mapped.</p><p class="muted small">' + esc(r.note) + '</p>' : '');
      },
      ready: function (s) { return !!s.results.mapping || 'Test the mapping first.'; },
      finish: function (s) {
        var rec = SU.records[s.v.country] || [], m = rec.filter(function (r) { return s.v.map[r.type]; }).length;
        emit(s, 'RecordTypesMapped', m + ' of ' + rec.length + ' record types');
      } },

    { id: 'residents', title: 'Residents', who: 'Admin + nursing lead', mins: 5,
      creates: function (s) { return ['ResidentsImported'].concat(vz(s) === 'used' ? ['VoizeResidentsLinked'] : []); },
      body: function (s) {
        var r = s.results.residents, l = s.results.link, rows = SU.match[s.v.country] || [];
        var h = '<p class="muted">The EHR’s resident list is the list of record. voize uses the same list, so every voice capture is tied to the right resident from the start.</p>' +
          runBtn('home', 'residents', 'Import residents from the EHR', s);
        if (r) h += '<p class="ok-text">✓ ' + r.total + ' residents imported from the EHR, with room and unit.</p>';
        if (r && vz(s) === 'rollout') h += '<p class="muted">voize will use this list: nurses pick residents from it in the app. Nothing to match.</p>';
        if (r && vz(s) === 'used') {
          h += '<h4>Link voize’s existing resident list</h4><p class="muted small">voize is already used here, so it has its own list. It is linked to the EHR list once; after that, both use the same resident.</p>' +
            runBtn('home', 'link', 'Link the two lists', s);
          if (l) h += '<p class="ok-text">✓ ' + l.matched + ' of ' + l.total + ' linked automatically. ' + rows.length + ' to confirm:</p>' +
            table(['In the EHR', 'In voize', 'Why it asks', 'Decision'], rows.map(function (m) {
              var d = s.v.match[m.id];
              return [esc(m.ehr), esc(m.voize), esc(m.why), '<span class="su-seg"><button class="btn small' + (d === 'same' ? ' primary' : '') + '" data-su="match" data-id="' + m.id + '" data-v="same">Same person</button>' +
                '<button class="btn small' + (d === 'diff' ? ' primary' : '') + '" data-su="match" data-id="' + m.id + '" data-v="diff">Different</button></span>'];
            }));
        }
        return h;
      },
      ready: function (s) {
        if (!s.results.residents) return 'Import residents first.';
        if (vz(s) !== 'used') return true;
        if (!s.results.link) return 'Link voize’s resident list.';
        return (SU.match[s.v.country] || []).every(function (m) { return s.v.match[m.id]; }) || 'Decide the open links.';
      },
      finish: function (s) {
        emit(s, 'ResidentsImported', s.results.residents.total + ' residents from the EHR');
        if (vz(s) === 'used') emit(s, 'VoizeResidentsLinked', s.results.link.total + ' linked, ' + (SU.match[s.v.country] || []).length + ' confirmed by hand');
        else s.events = s.events.filter(function (e) { return e.name !== 'VoizeResidentsLinked' && e.name !== 'ResidentsMatched'; });
      } },

    { id: 'people', title: 'People and routing', who: 'Admin + director', mins: 10, creates: ['PeopleInvited', 'RoutingSet'],
      body: function (s) {
        var m = s.v.country, fns = D.assignable;
        return '<p class="muted">Job titles come from the country package. Add the person who fills each one; they get an invitation by email.</p>' +
          table(['Title in this home', 'Function', 'Person', 'Email'], fns.map(function (fn) {
            var name = s.v.people[fn] || '';
            return [esc(roleT(m, fn)), '<span class="muted">' + esc(gfn(fn)) + '</span>', input('people/' + fn, name, ' placeholder="Name" aria-label="Person for ' + esc(gfn(fn)) + '"'),
              name ? '<span class="muted small">' + esc(slug(name) + '@' + homeDomain(s)) + '</span>' : '<span class="muted small">—</span>'];
          })) +
          '<h4>Who receives what</h4>' + table(['Kind of item', 'Goes to'], SU.routing.map(function (r, i) {
            return [esc(r.kind), select('routing/' + i, s.v.routing[i], fns.map(function (fn) { return [fn, roleT(m, fn, 'short') + (s.v.people[fn] ? ' · ' + s.v.people[fn] : '')]; }))];
          }));
      },
      ready: function (s) { return !!s.v.people[s.v.routing[0]] || 'The person who owns the brief needs a name.'; },
      finish: function (s) {
        var n = D.assignable.filter(function (fn) { return s.v.people[fn]; }).length;
        emit(s, 'PeopleInvited', n + ' people');
        emit(s, 'RoutingSet', 'Brief owner: ' + (s.v.people[s.v.routing[0]] || roleT(s.v.country, s.v.routing[0], 'short')));
      } },

    { id: 'rules', title: 'Rules and daily brief', who: 'Nursing lead', mins: 10, creates: ['RuleTightened', 'BriefScheduled'],
      body: function (s) {
        var rules = D.rules.filter(function (r) { return r.param && !r.locked && (r.layer === 'operator' ? s.v.group !== '__new' : r.layer === 'market' && r.market === s.v.country); });
        var tpls = D.templates.filter(function (x) { return x.layer === 'core' || (x.layer === 'market' && x.market === s.v.country) || x.layer === 'operator'; });
        return '<p class="muted">The home starts with every inherited rule. It can make them stricter, never looser. 🔒 core rules can’t be changed.</p>' +
          table(['Rule', 'Inherited', 'This home', ''], rules.map(function (r) {
            var v = s.v.thr[r.id], bad = v != null && (r.param.dir === 'min' ? v > r.param.v : v < r.param.v);
            return [esc(I.pick(r.name, C(s).lang)) + '<div class="muted small">' + esc(I.t('en', 'layer_' + r.layer)) + '</div>', esc(r.param.v + ' ' + r.param.unit),
              input('thr/' + r.id, v != null ? v : r.param.v, ' type="number" step="any" min="0" style="width:80px" data-num'),
              v == null || v === r.param.v ? '<span class="muted">inherited</span>' : bad ? '<span class="su-no">✕ looser, rejected</span>' : '<span class="su-ok">✓ stricter</span>'];
          })) +
          '<h4>Daily brief and meeting</h4><div class="sf-grid">' +
          field('Brief ready by', input('briefAt', s.v.briefAt, ' type="time"'), 'After the night shift’s data has arrived.') +
          field('Morning meeting', input('meetingAt', s.v.meetingAt, ' type="time"')) + '</div>' +
          '<h4>Reports available from day one</h4>' + tpls.map(function (x) {
            var on = s.v.tpls[x.id] !== false;
            return check('tpls/' + x.id, on, I.pick(x.name, C(s).lang), I.t('en', 'layer_' + x.layer) + ' template');
          }).join('');
      },
      ready: function (s) {
        var bad = Object.keys(s.v.thr).filter(function (id) { var r = D.rules.filter(function (x) { return x.id === id; })[0]; var v = s.v.thr[id]; return r && (r.param.dir === 'min' ? v > r.param.v : v < r.param.v); });
        return !bad.length || 'Looser values are rejected. Fix ' + bad.length + ' value(s).';
      },
      finish: function (s) {
        var t = Object.keys(s.v.thr).filter(function (id) { var r = D.rules.filter(function (x) { return x.id === id; })[0]; return r && s.v.thr[id] !== r.param.v; });
        emit(s, 'RuleTightened', t.length ? t.length + ' rule(s) made stricter' : 'none, all inherited');
        emit(s, 'BriefScheduled', 'brief ' + s.v.briefAt + ', meeting ' + s.v.meetingAt);
      } },

    { id: 'live', title: 'Dry run and go live', who: 'Nursing lead + voize care expert', mins: 10, creates: ['DryRunCompleted', 'ShadowWeekStarted', 'HomeWentLive'],
      body: function (s) {
        var d = s.results.dryrun, sh = s.results.shadow;
        var h = '<h4>1. Dry run on yesterday’s data</h4><p class="muted small">Nobody else sees it.</p>' + runBtn('home', 'dryrun', 'Build yesterday’s brief', s);
        if (d) h += '<div class="su-kpis">' + d.sections.map(function (x) { return '<div><b>' + x.n + '</b><span>' + esc(I.t('en', 'sec_' + x.id)) + '</span></div>'; }).join('') +
          '<div class="v"><b>' + (vz(s) === 'used' ? d.voizeOnly : 0) + '</b><span>Only via voize</span></div><div><b>' + d.notSure + '</b><span>Not sure</span></div></div>' +
          (vz(s) === 'rollout' ? '<p class="muted small">No voize data yet, so this first brief is built from the EHR only. “Only via voize” items appear once nurses document by voice; the hidden week starts after the coaching sessions.</p>' : '');
        if (d) {
          h += '<h4>2. Hidden week</h4><p class="muted small">The brief runs on live data for a week, hidden from staff. The nursing lead and voize care experts mark flags right, wrong or missed.</p>' + runBtn('home', 'shadow', 'Run the hidden week', s);
          if (sh) h += table(['Go-live check', 'Result', ''], [
            ['No critical misses', String(sh.critical), ok(sh.critical === 0)], ['Every claim cites its source', esc(sh.cited), ok(true)],
            ['Flags confirmed by experts (target ≥ 80 %)', esc(sh.confirmed), ok(true)], ['Extra documentation time for nurses', esc(sh.nurseTime), ok(true)]]);
        }
        if (sh) h += s.live ? '<div class="su-live">✓ ' + esc(s.v.name) + ' is live. The brief goes to ' + esc(s.v.people[s.v.routing[0]] || roleT(s.v.country, s.v.routing[0], 'short')) + ' every morning at ' + esc(s.v.briefAt) + '.</div>'
          : '<h4>3. Go live</h4><button class="btn primary" data-su="golive" data-flow="home">Go live</button>';
        return h;
      },
      ready: function (s) { return !!s.live || 'Finish the dry run, the hidden week, then go live.'; },
      finish: function (s) { emit(s, 'HomeWentLive', s.v.name); } }
  ];

  /* ── New country ── */
  var CTY = [
    { id: 'basics', title: 'Country basics', who: 'voize product', mins: 15, creates: ['CountryPackageDrafted'],
      body: function (s) {
        return '<p class="muted">A new country adds content only. Events, actions, functions, the core safety rules and the brief stay the same.</p><div class="sf-grid">' +
          field('Country', input('name', s.v.name)) + field('Code', input('code', s.v.code, ' maxlength="2" style="width:70px"')) +
          field('Language', select('lang', s.v.lang, [['fr', 'French'], ['de', 'German'], ['en', 'English'], ['nl', 'Dutch'], ['it', 'Italian']])) +
          field('Date format', select('dateFormat', s.v.dateFormat, [['DD/MM/YYYY', 'DD/MM/YYYY'], ['DD.MM.YYYY', 'DD.MM.YYYY'], ['MM/DD/YYYY', 'MM/DD/YYYY']])) +
          field('Hosting', input('hosting', s.v.hosting), 'Where data for this country is stored.') +
          field('Start from', select('from', s.v.from, [['DE', 'Germany (DE 2026.09)'], ['US', 'United States (US 2026.10)']]), 'Copies the structure of an existing package to fill in.') + '</div>';
      },
      ready: function (s) { return !!(s.v.name && s.v.code) || 'Name and code are needed.'; },
      finish: function (s) { emit(s, 'CountryPackageDrafted', s.v.code + ' · ' + s.v.name + ' · from ' + s.v.from); } },

    { id: 'words', title: 'Local words', who: 'voize care experts', mins: 30, creates: ['TermsLocalized'],
      body: function (s) {
        return '<p class="muted">The same concept, the local word. Shown everywhere in the product for homes in this country.</p>' +
          table(['Concept', 'Germany (reference)', s.v.name], SU.countryExample.words.map(function (w, i) {
            return [esc(w.generic), '<span class="muted">' + esc(w.de) + '</span>', input('words/' + i, s.v.words[i], ' aria-label="' + esc(w.generic) + '"')];
          }));
      },
      ready: function (s) { return s.v.words.every(Boolean) || 'Every concept needs a local word.'; },
      finish: function (s) { emit(s, 'TermsLocalized', s.v.words.length + ' terms'); } },

    { id: 'titles', title: 'Local job titles', who: 'voize care experts', mins: 20, creates: ['TitlesMapped'],
      body: function (s) {
        return '<p class="muted">Each local title fills one generic function. Items are routed by function, so every rule works without changes.</p>' +
          table(['Function', 'Germany (reference)', 'Short title', 'Full title'], D.functions.map(function (fn) {
            return [esc(gfn(fn)), '<span class="muted">' + esc(roleT('DE', fn, 'short')) + '</span>', input('titles/' + fn + '/short', s.v.titles[fn].short, ' style="width:120px"'), input('titles/' + fn + '/long', s.v.titles[fn].long)];
          }));
      },
      ready: function (s) { return D.functions.every(function (fn) { return s.v.titles[fn].short; }) || 'Every function needs a short title.'; },
      finish: function (s) { emit(s, 'TitlesMapped', D.functions.length + ' functions · brief owner: ' + s.v.titles.nursing_lead.short); } },

    { id: 'rules', title: 'Care level and national rules', who: 'voize care experts', mins: 120, creates: ['CareLevelSystemDefined', 'NationalRulesDefined'],
      body: function (s) {
        var mk = D.rules.filter(function (r) { return r.layer === 'market' && r.market === 'FR'; }), core = D.rules.filter(function (r) { return r.layer === 'core'; }).length;
        return '<div class="sf-grid">' + field('Care-level system', input('careName', s.v.careName)) + field('Levels (comma-separated)', input('careScale', s.v.careScale)) + '</div>' +
          field('When to flag a re-assessment', '<textarea class="sf-i" rows="2" data-sv="careNote">' + esc(s.v.careNote) + '</textarea>') +
          '<h4>National rules</h4><p class="muted small">🔒 ' + core + ' core safety rules are reused as they are. These are added for this country.</p>' +
          table(['Rule', 'Source', 'Threshold'], mk.map(function (r) {
            return [esc(I.pick(r.name, 'fr')) + '<div class="muted small">' + esc(I.pick(r.plain, 'fr')) + '</div>', esc(r.ref || '—'),
              r.param ? input('rules/' + r.id, s.v.rules[r.id], ' type="number" step="any" min="0" style="width:80px" data-num') + ' ' + esc(r.param.unit) : '<span class="muted">—</span>'];
          }));
      },
      ready: function (s) { return !!(s.v.careName && s.v.careScale) || 'Define the care-level system.'; },
      finish: function (s) {
        emit(s, 'CareLevelSystemDefined', s.v.careName + ' (' + s.v.careScale.split(',').length + ' levels)');
        emit(s, 'NationalRulesDefined', Object.keys(s.v.rules).length + ' rules');
      } },

    { id: 'templates', title: 'Report templates', who: 'voize care experts', mins: 30, creates: ['TemplatesLocalized'],
      body: function (s) {
        var list = D.templates.filter(function (x) { return x.layer === 'core' || (x.layer === 'market' && x.market === 'FR'); });
        return '<p class="muted">Core templates are reused with a local name. Country templates are added for local needs.</p>' +
          table(['Template', 'Level', 'Local name'], list.map(function (x) {
            return [esc(I.pick(x.name, 'en')), esc(I.t('en', 'layer_' + x.layer)) + (x.layer === 'core' ? '' : ' <span class="su-ok small">new</span>'), input('tplNames/' + x.id, s.v.tplNames[x.id])];
          }));
      },
      ready: function () { return true; },
      finish: function (s) { emit(s, 'TemplatesLocalized', Object.keys(s.v.tplNames).length + ' templates'); } },

    { id: 'connectors', title: 'EHR connectors', who: 'voize engineering', mins: 0, effort: '4–6 weeks per new EHR', creates: ['ConnectorRegistered', 'RecordTypesMapped'],
      body: function (s) {
        var r = s.results.mapping;
        return '<p class="muted">One connector per local EHR. It turns the EHR’s records into common events, and every later home on that EHR reuses it.</p>' +
          table(['EHR', ''], s.v.connectors.map(function (c, i) { return [esc(c), '<button class="icon-x" data-su="con-del" data-i="' + i + '" aria-label="Remove">✕</button>']; })) +
          '<div class="sf-row">' + input('newConnector', s.v.newConnector, ' placeholder="Add an EHR used in this country"') + '<button class="btn small" data-su="con-add">+ Add</button></div>' +
          '<h4>Record mapping for ' + esc(s.v.connectors[0] || 'the first EHR') + '</h4>' + mappingTable('country', s, 'FR') +
          runBtn('country', 'mapping', 'Test on pilot data', s) + (r ? '<p class="ok-text">✓ ' + esc(r.coverage) + ' of records mapped. ' + r.unmapped + ' not mapped.</p>' : '');
      },
      ready: function (s) { return !!(s.v.connectors.length && s.results.mapping) || 'Add at least one EHR and test its mapping.'; },
      finish: function (s) { emit(s, 'ConnectorRegistered', s.v.connectors.join(', ')); emit(s, 'RecordTypesMapped', (SU.records.FR || []).filter(function (r) { return s.v.map[r.type]; }).length + ' record types'); } },

    { id: 'release', title: 'Legal, test and publish', who: 'voize legal + care experts', mins: 60, creates: ['ReleaseGatePassed', 'CountryPackagePublished'],
      body: function (s) {
        var g = s.results.gate;
        var h = '<h4>Legal and hosting</h4>' + SU.countryExample.legal.map(function (l) { return check('legal/' + l.id, !!s.v.legal[l.id], l.label); }).join('') +
          '<h4>Release gate</h4><p class="muted small">Same gate as every release: no drop in safety recall, no regression, no uncited claim. Golden set: 400 cases labeled by local care experts.</p>' +
          runBtn('country', 'gate', 'Run the release gate', s);
        if (g) h += table(['Metric', 'Result', 'Gate', ''], g.map(function (x) { return [esc(x.metric), esc(x.value), esc(x.gate), ok(x.ok)]; }));
        if (g) h += s.live ? '<div class="su-live">✓ ' + esc(s.v.version) + ' published. New homes in ' + esc(s.v.name) + ' can now be set up with “New home”. Rollout: hidden on 2 homes, then pilot homes, then everyone.</div>'
          : '<div class="sf-row">' + field('Version', input('version', s.v.version, ' style="width:140px"')) + '<button class="btn primary" data-su="golive" data-flow="country">Publish the package</button></div>';
        return h;
      },
      ready: function (s) {
        if (!SU.countryExample.legal.every(function (l) { return s.v.legal[l.id]; })) return 'Complete the legal items.';
        return !!s.live || 'Run the gate and publish.';
      },
      finish: function (s) { emit(s, 'ReleaseGatePassed', '4 of 4 checks'); emit(s, 'CountryPackagePublished', s.v.version); } }
  ];

  var FLOWS = {
    home: { steps: HOME, title: 'New home', sub: 'Create a care home in the system. Most of it is inherited: the core, the country package, the group’s rules and an existing EHR connector.' },
    country: { steps: CTY, title: 'New country', sub: 'Create a country package. Only content is added: words, job titles, care-level system, national rules, templates and connectors.' }
  };

  /* ── Render ── */
  function mins(steps) { return steps.reduce(function (n, x) { return n + (x.mins || 0); }, 0); }
  function overview() {
    var card = function (flow, title, text, time) {
      var s = st(flow), n = FLOWS[flow].steps.length, d = FLOWS[flow].steps.filter(function (x) { return s.done[x.id]; }).length;
      return '<a class="su-card panel" href="#/setup/' + flow + '"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' +
        '<div class="su-bar"><span style="width:' + Math.round(d / n * 100) + '%"></span></div><p class="muted small">' + d + ' of ' + n + ' steps' + (s.live ? ' · done' : '') + ' · ' + esc(time) + '</p>' +
        '<span class="btn primary">' + (d ? 'Continue' : 'Start') + '</span></a>';
    };
    return '<header class="page-h"><h1>Setup</h1><p class="sub">How an admin adds a home or a country to the system. Same platform and core; only configuration and content change.</p></header>' +
      '<div class="su-cards">' +
      card('home', 'New home', 'For a home in a country and EHR voize already supports. Create the home and units, connect sources, map records, import residents, add people, set rules, dry run, go live.', 'about ' + Math.round(mins(HOME) / 6) / 10 + ' h of admin work + a hidden week') +
      card('country', 'New country', 'Create a country package: local words, job titles, care-level system, national rules, templates, EHR connectors, legal, release gate.', 'a few weeks, mostly care experts and connectors') +
      '</div>' +
      '<section class="panel su-defs"><h2>Building blocks</h2><p class="muted">The setup creates these. Each one maps to a sticky from the event storming.</p>' +
      table(['Term', 'Event-storming sticky', 'Definition'], SU.concepts.map(function (c) { return ['<b>' + esc(c.term) + '</b>', sticky(ESC[c.es] || 'ctx', c.es), esc(c.def)]; })) + '</section>';
  }

  function flowView(flow) {
    var F = FLOWS[flow], s = st(flow), steps = F.steps;
    if (s.i >= steps.length) s.i = steps.length - 1;
    var step = steps[s.i], ready = step.ready(s);
    return '<p class="crumb"><a href="#/setup">Setup</a> ›</p><header class="page-h"><h1>' + esc(F.title) + '</h1><p class="sub">' + esc(F.sub) + '</p></header>' +
      '<div class="su-grid3"><ol class="su-steps" aria-label="Steps">' + steps.map(function (x, i) {
        var cls = (i === s.i ? 'cur ' : '') + (s.done[x.id] ? 'done' : '');
        return '<li class="' + cls + '"><button data-su="goto" data-flow="' + flow + '" data-i="' + i + '"' + (i === s.i ? ' aria-current="step"' : '') + '>' +
          '<span class="n">' + (s.done[x.id] ? '✓' : i + 1) + '</span><span><b>' + esc(x.title) + '</b><small>' + esc(x.effort || (x.mins ? '~' + x.mins + ' min' : '')) + '</small></span></button></li>';
      }).join('') + '</ol>' +
      '<section class="panel su-panel" id="su-step"><div class="su-meta"><span class="badge layer">Step ' + (s.i + 1) + ' of ' + steps.length + '</span> <span class="muted">' + esc(step.who) + '</span></div>' +
      '<h2>' + esc(step.title) + '</h2><p class="creates">Creates ' + (typeof step.creates === 'function' ? step.creates(s) : step.creates).map(function (e) { return sticky('ev', e); }).join(' ') + '</p>' + step.body(s) +
      '<div class="su-foot"><button class="btn ghost" data-su="prev" data-flow="' + flow + '"' + (s.i === 0 ? ' disabled' : '') + '>Back</button>' +
      (ready === true ? '' : '<span class="muted small su-msg">' + esc(ready) + '</span>') +
      '<button class="btn primary" data-su="next" data-flow="' + flow + '"' + (ready === true ? '' : ' disabled') + '>' + (s.i === steps.length - 1 ? 'Finish' : 'Save and continue') + '</button></div></section>' +
      '<aside class="panel su-log" aria-label="Event log"><h3>Event log</h3><p class="muted small">What this setup has created so far.</p>' +
        (s.events.length ? '<ol class="ev-log">' + s.events.map(function (e) { return '<li>' + sticky('ev', e.name) + '<small>' + esc(e.detail) + '</small></li>'; }).join('') + '</ol>' : '<p class="muted small">Nothing yet.</p>') +
        '<button class="btn small ghost" data-su="restart" data-flow="' + flow + '">Start over</button></aside></div>';
  }

  function render(v, a) {
    view = v || view; arg = a === undefined ? arg : a;
    if (arg === 'facility') arg = 'home';  /* older links */
    if (!view) return;
    view.innerHTML = FLOWS[arg] ? flowView(arg) : overview();
  }
  /* Re-render, keeping the scroll position and whichever field has focus now (it may be the next field after a Tab) */
  function rerender() {
    if (!/^#\/setup/.test(location.hash) || !view) return;
    var y = window.scrollY, a = document.activeElement, key = a && a.getAttribute && a.getAttribute('data-sv');
    render(); window.scrollTo(0, y);
    if (key) { var el = view.querySelector('[data-sv="' + key + '"]'); if (el) el.focus(); }
  }
  /* While typing, only the footer (can the step be finished?) is refreshed, so the field keeps its cursor */
  function updateFooter() {
    var F = FLOWS[arg]; if (!F) return;
    var s = st(arg), ready = F.steps[s.i].ready(s), btn = view.querySelector('[data-su="next"]'), foot = view.querySelector('.su-foot');
    if (!btn || !foot) return;
    btn.disabled = ready !== true;
    var msg = foot.querySelector('.su-msg');
    if (ready === true) { if (msg) msg.remove(); }
    else { if (!msg) { msg = document.createElement('span'); msg.className = 'muted small su-msg'; btn.parentNode.insertBefore(msg, btn); } msg.textContent = ready; }
  }

  /* ── Events ── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-su]'); if (!b || b.disabled) return;
    var flow = b.dataset.flow || arg, s = st(flow), steps = FLOWS[flow] && FLOWS[flow].steps;
    switch (b.dataset.su) {
      case 'goto': s.i = +b.dataset.i; save(flow, s); render(); window.scrollTo(0, 0); return;
      case 'prev': s.i = Math.max(0, s.i - 1); save(flow, s); render(); window.scrollTo(0, 0); return;
      case 'next':
        steps[s.i].finish(s); s.done[steps[s.i].id] = true;
        if (s.i < steps.length - 1) s.i++;
        save(flow, s); render(); window.scrollTo(0, 0); return;
      case 'run':
        var key = flow + ':' + b.dataset.key; running[key] = true; rerender();
        A.runSetupStep(flow, b.dataset.key).then(function (r) {
          var s2 = st(flow); s2.results[b.dataset.key] = r; save(flow, s2); delete running[key]; rerender();
        });
        return;
      case 'match': s.v.match[b.dataset.id] = b.dataset.v; save(flow, s); rerender(); return;
      case 'unit-add': s.v.units.push({ name: '', beds: 0 }); save(flow, s); rerender(); return;
      case 'unit-del': s.v.units.splice(+b.dataset.i, 1); save(flow, s); rerender(); return;
      case 'con-add': if (s.v.newConnector.trim()) { s.v.connectors.push(s.v.newConnector.trim()); s.v.newConnector = ''; save(flow, s); rerender(); } return;
      case 'con-del': s.v.connectors.splice(+b.dataset.i, 1); save(flow, s); rerender(); return;
      case 'golive': s.live = true; save(flow, s); rerender(); return;
      case 'restart':
        if (!window.confirm('Start this setup over? Entered values and the event log are cleared.')) return;
        var all = S.get('setup2', {}); delete all[flow]; S.set('setup2', all); render(); window.scrollTo(0, 0); return;
    }
  });
  function bind(el, structural) {
    var key = el.getAttribute('data-sv'); if (!key || !FLOWS[arg]) return;
    var s = st(arg), v = el.type === 'checkbox' ? el.checked : el.value;
    if (el.hasAttribute('data-num') || el.type === 'number') v = el.value === '' ? null : parseFloat(String(el.value).replace(',', '.'));
    if (key.indexOf('thr/') === 0 && v == null) { delete s.v.thr[key.slice(4)]; }
    else setPath(s.v, key, v);
    if (key === 'country') {  /* a new country brings its own package, groups, connectors and record types */
      var c = SU.countries[v]; s.v.group = c.groups[0]; s.v.connector = c.connectors[0].id; s.v.map = defaultMap(v); s.v.match = {}; s.v.thr = {}; s.results = {};
      if (v !== SU.homeExample.country) s.v.people = {};
    }
    if (key === 'connector') { delete s.results.access; delete s.results.mapping; }
    if (key === 'voize') { delete s.results.link; s.v.match = {}; }
    save(arg, s);
    if (structural) rerender(); else updateFooter();
  }
  document.addEventListener('input', function (e) { if (e.target.getAttribute && e.target.hasAttribute('data-sv') && e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') bind(e.target, false); });
  document.addEventListener('change', function (e) { if (e.target.getAttribute && e.target.hasAttribute('data-sv')) bind(e.target, true); });

  window.SetupView = { render: function (v, a) { render(v, a || null); } };
})();
