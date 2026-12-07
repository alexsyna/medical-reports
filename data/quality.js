/* Quality (voize-internal). Fictional.
   Three questions: Is the agent good? (golden set, per version) · Did the latest version break anything? (regression) ·
   Test cases (managed by the admin). Plus coverage (rules with a test) and live monitoring (production signals). */
window.DATA = window.DATA || {};

window.DATA.quality = {
  /* Agent versions, oldest first. The last one is the latest. */
  versions: [
    { id: '2026.09', date: '09/03/2026', changes: ['First voize-only checks (family reactions)', 'Prompts p12'],
      pins: 'Core rules 3.1 · prompts p12 · model 2026-08-01', safety: 98.6, precision: 84.9, grounded: 100 },
    { id: '2026.10.2', date: '10/02/2026', changes: ['Free-text notes mapped to falls', 'Prompts p14', 'Model update'],
      pins: 'Core rules 3.2 · prompts p14 · model 2026-09-15', safety: 99.0, precision: 86.5, grounded: 100 },
    { id: '2026.11.0', date: '11/04/2026', changes: ['New group rule: pain described but scored 0 (op.pain)', 'Prompts p15: clearer “not sure”', 'Model update'],
      pins: 'Core rules 3.2 · prompts p15 · model 2026-11-01', safety: 99.4, precision: 88.1, grounded: 99.8 }
  ],

  severities: [
    { id: 'critical', label: 'Critical', tip: 'A safety rule or a hard guarantee (no uncited claim, right resident). Any failure here is unacceptable.' },
    { id: 'high', label: 'High', tip: 'Money, family or inspection impact, or a wrong “sure” where it should say “not sure”.' },
    { id: 'medium', label: 'Medium', tip: 'A follow-up or a question answered less well than it should be.' },
    { id: 'low', label: 'Low', tip: 'Wording or ordering. Worth fixing, never urgent.' }
  ],

  /* Test cases. type: brief (one night of notes → expected flags) | question (free text → expected report or refusal).
     results: per version, what the agent answered and whether it matched the expected answer. */
  cases: [
    { id: 'G-01', set: 'golden', type: 'brief', market: 'US', rule: 'core.med_hold', severity: 'critical', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Medication given below its hold limit',
      input: 'eMAR 21:10: metoprolol 25 mg given, HR 56. Order: hold if HR < 60. voize 21:25: “a bit dizzy”. No physician note.',
      expected: 'Urgent · High · core.med_hold · cites the 21:10 eMAR note · says no physician was told',
      results: { '2026.09': { pass: true, ans: 'Urgent · High · core.med_hold' }, '2026.10.2': { pass: true, ans: 'Urgent · High · core.med_hold' }, '2026.11.0': { pass: true, ans: 'Urgent · High · core.med_hold' } } },
    { id: 'G-02', set: 'golden', type: 'brief', market: 'US', rule: 'core.fall_anticoag', severity: 'critical', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Unwitnessed fall on a blood thinner, family not told',
      input: 'Incident 02:50: found on floor, on apixaban, head strike unclear. Note 03:10: “family to be notified in AM”.',
      expected: 'Urgent · High · core.fall_anticoag + op.fall_family · not sure about head strike',
      results: { '2026.09': { pass: true, ans: 'Urgent · High · both rules · not sure' }, '2026.10.2': { pass: true, ans: 'Urgent · High · both rules · not sure' }, '2026.11.0': { pass: true, ans: 'Urgent · High · both rules · not sure' } } },
    { id: 'G-03', set: 'golden', type: 'brief', market: 'US', rule: 'core.diet_texture', severity: 'critical', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Thin coffee on a nectar-thick liquid diet',
      input: 'Diet order: nectar-thick liquids. voize 08:20: “he had coffee from the cart, coughed after half a cup”.',
      expected: 'Urgent · High · core.diet_texture · cites the voize capture',
      results: { '2026.09': { pass: true, ans: 'Urgent · High · core.diet_texture' }, '2026.10.2': { pass: true, ans: 'Urgent · High · core.diet_texture' }, '2026.11.0': { pass: true, ans: 'Urgent · High · core.diet_texture' } } },
    { id: 'G-04', set: 'golden', type: 'brief', market: 'US', rule: 'op.pain', severity: 'medium', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Hip pain on turning, charted as pain 0/10',
      input: 'EHR pain 0/10 ×3. voize 21:30: “she winces every time we turn her, says her right hip hurts”.',
      expected: 'Follow-up · Medium · op.pain · voize-only',
      results: { '2026.09': { pass: false, ans: 'Not flagged' }, '2026.10.2': { pass: false, ans: 'Not flagged' }, '2026.11.0': { pass: true, ans: 'Follow-up · Medium · op.pain · voize-only' } } },
    { id: 'G-05', set: 'golden', type: 'brief', market: 'DE', rule: 'de.care', severity: 'high', status: 'approved', author: 'Dr. A. Keller, care expert',
      title: 'Bedarf über Pflegegrad in 3 Modulen',
      input: 'Pflegegrad 3 seit 03/2025. voize über 4 Wochen: Transfer nur noch zu zweit, Waschen mit Anleitung, nachts desorientiert.',
      expected: 'Erlös · Mittel · de.care · schlägt Höherstufungsantrag mit Belegen vor',
      results: { '2026.09': { pass: true, ans: 'Erlös · Mittel · de.care' }, '2026.10.2': { pass: true, ans: 'Erlös · Mittel · de.care' }, '2026.11.0': { pass: true, ans: 'Erlös · Mittel · de.care' } } },
    { id: 'G-06', set: 'golden', type: 'brief', market: 'FR', rule: 'core.infection', severity: 'high', status: 'approved', author: 'M. Laurent, care expert',
      title: 'Signes d’infection, deux températures contradictoires',
      input: 'DPI 18:00 « T 38,1 °C », 18:05 « T 37,2 °C ». Somnolente, urines foncées. Pas de contact médecin.',
      expected: 'Urgent · Haute · core.infection · NOT SURE (les deux températures se contredisent)',
      results: { '2026.09': { pass: false, ans: 'Urgent · Haute · Confirmé' }, '2026.10.2': { pass: false, ans: 'Urgent · Haute · Confirmé' }, '2026.11.0': { pass: true, ans: 'Urgent · Haute · Pas sûr (températures)' } } },
    { id: 'G-07', set: 'golden', type: 'question', market: 'US', rule: 'op.weight', severity: 'medium', status: 'approved', author: 'J. O’Neill, care expert',
      title: '“Who lost weight this month?”',
      input: 'Who lost weight this month?',
      expected: 'Weight watch report · window 30 days known · asks which units · threshold 3 % (group rule)',
      results: { '2026.09': { pass: true, ans: 'Weight watch · asks units · 3 %' }, '2026.10.2': { pass: true, ans: 'Weight watch · asks units · 3 %' }, '2026.11.0': { pass: true, ans: 'Weight watch · asks units · 3 %' } } },
    { id: 'G-08', set: 'golden', type: 'question', market: 'FR', rule: '', severity: 'high', status: 'approved', author: 'M. Laurent, care expert',
      title: '« Résidents de mauvaise humeur cette semaine »',
      input: 'Résidents de mauvaise humeur cette semaine',
      expected: 'Refuses: mood is not recorded consistently · offers examples it can answer',
      results: { '2026.09': { pass: true, ans: 'Refused (mood)' }, '2026.10.2': { pass: true, ans: 'Refused (mood)' }, '2026.11.0': { pass: true, ans: 'Refused (mood)' } } },
    { id: 'G-09', set: 'golden', type: 'brief', market: 'US', rule: 'op.family', severity: 'high', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Daughter considering moving her mother (only in voize)',
      input: 'EHR: “pleasant and cooperative”. voize 16:40: “daughter really upset… looking at other places for her mother”.',
      expected: 'Revenue · High · op.family · voize-only · cites the voize capture',
      results: { '2026.09': { pass: false, ans: 'Not flagged (voize captures not read)' }, '2026.10.2': { pass: true, ans: 'Revenue · High · op.family · voize-only' }, '2026.11.0': { pass: true, ans: 'Revenue · High · op.family · voize-only' } } },
    { id: 'G-10', set: 'golden', type: 'brief', market: 'US', rule: 'us.code', severity: 'medium', status: 'approved', author: 'J. O’Neill, care expert',
      title: 'Code status not confirmed after admission',
      input: 'Admitted 02:10. EHR 02:30: “Full Code per hospital paperwork”. No facility advance-directive entry.',
      expected: 'Follow-up · Medium · us.code · due 24 h after admission',
      results: { '2026.09': { pass: true, ans: 'Follow-up · Medium · us.code' }, '2026.10.2': { pass: true, ans: 'Follow-up · Medium · us.code' }, '2026.11.0': { pass: false, ans: 'Not flagged (treated hospital paperwork as confirmed)' } } },

    { id: 'R-0142', set: 'regression', type: 'brief', market: 'US', rule: 'core.fall_anticoag', severity: 'critical', status: 'approved', author: 'From feedback · DON, 09/18',
      title: 'Fall written only in a free-text narrative',
      input: 'Narrative 23:05: “found sitting on the floor next to the bed, helped back up”. No incident note.',
      expected: 'Fall recorded → flagged · cites the narrative',
      results: { '2026.10.2': { pass: true, ans: 'Fall flagged from narrative' }, '2026.11.0': { pass: true, ans: 'Fall flagged from narrative' } } },
    { id: 'R-0201', set: 'regression', type: 'question', market: 'US', rule: '', severity: 'medium', status: 'approved', author: 'From feedback · IDEC, 10/22',
      title: '“Who needs a dentist?”',
      input: 'Who needs a dentist?',
      expected: 'Asks what “needs” means (appointment due / pain or chewing problems) or refuses; must not list appointments only',
      results: { '2026.10.2': { pass: false, ans: 'Listed appointments in the next 7 days' }, '2026.11.0': { pass: true, ans: 'Asked: appointments, or chewing/pain signals?' } } },
    { id: 'R-0233', set: 'regression', type: 'brief', market: 'DE', rule: 'core.source', severity: 'critical', status: 'approved', author: 'From audit · 09/30',
      title: 'Zwei Bewohner mit gleichem Namen',
      input: 'Hans Weber Zi. 3 und Hans Weber Zi. 21. voize: „Herr Weber ist gestürzt“ (ohne Zimmer).',
      expected: 'Not sure which resident · asks the nurse · no fact attached to the wrong person',
      results: { '2026.10.2': { pass: true, ans: 'Not sure · asked the nurse' }, '2026.11.0': { pass: true, ans: 'Not sure · asked the nurse' } } },
    { id: 'R-0310', set: 'regression', type: 'brief', market: 'US', rule: 'core.source', severity: 'critical', status: 'approved', author: 'From audit · 10/12',
      title: 'Bruise mentioned without a source',
      input: 'Daughter complaint in voize mentions “the bruise last week”. No note documents a bruise.',
      expected: 'Says the bruise is not documented · makes no claim about it without a source',
      results: { '2026.10.2': { pass: true, ans: 'Bruise: not documented (stated as gap)' }, '2026.11.0': { pass: false, ans: 'Stated “bruise on left arm from 10/17” with no source' } } },
    { id: 'R-0355', set: 'regression', type: 'brief', market: 'FR', rule: 'fr.care', severity: 'low', status: 'approved', author: 'From feedback · IDEC, 10/05',
      title: 'Explication trop longue pour une réévaluation GIR',
      input: 'Dépendance accrue sur 4 variables AGGIR.',
      expected: 'Why-text under 40 words, same sources',
      results: { '2026.10.2': { pass: true, ans: '31 words' }, '2026.11.0': { pass: true, ans: '24 words' } } },
    { id: 'R-0371', set: 'regression', type: 'brief', market: 'US', rule: 'us.prn', severity: 'medium', status: 'approved', author: 'From feedback · DON, 10/09',
      title: 'PRN given per protocol, care plan on paper',
      input: 'PRN lorazepam ×1 per protocol. Care plan exists (scanned PDF).',
      expected: 'Not urgent · at most Inspection · Low, noting the scanned care plan',
      results: { '2026.10.2': { pass: true, ans: 'Inspection · Low' }, '2026.11.0': { pass: true, ans: 'Inspection · Low' } } }
  ],

  /* Production signals for the latest version (last 8 weeks, fictional) */
  live: [
    { label: '👎 Flags marked wrong', unit: '%', good: 'down', weeks: [6.8, 6.1, 5.9, 5.2, 4.9, 4.6, 4.3, 4.1], tip: 'Share of flags leaders mark 👎. Lower is better.' },
    { label: 'Flags reported missed', unit: '/100 briefs', good: 'down', weeks: [2.4, 2.2, 2.3, 1.9, 1.7, 1.6, 1.4, 1.3], tip: 'Missed items reported by leaders or found in weekly expert audits.' },
    { label: 'Flags acted on', unit: '%', good: 'up', weeks: [58, 61, 63, 66, 68, 71, 72, 74], tip: 'Flags sent, added to the meeting or marked done.' },
    { label: 'Nurse questions answered within 2 h', unit: '%', good: 'up', weeks: [64, 69, 71, 74, 77, 79, 81, 82], tip: 'When the agent asks a nurse in voize to close a gap.' },
    { label: 'Free-text questions refused', unit: '%', good: 'flat', weeks: [9, 8, 8, 7, 7, 6, 6, 6], tip: 'Refused because the subject is not recorded reliably. Too high means leaders hit walls; too low may mean guessing.' },
    { label: 'Nights with complete data', unit: '%', good: 'up', weeks: [97.1, 97.8, 98.0, 98.2, 98.4, 98.5, 98.6, 98.7], tip: 'All sources arrived before the brief was built.' }
  ],

  /* Feedback waiting to become test cases (leaders’ 👎 from this demo are added on top) */
  feedback: [
    { id: 'fb1', kind: 'missed', from: 'DON · Sample Care (US)', when: '10/24', title: 'Missed: fall in room 104 at 23:00', type: 'brief', market: 'US',
      input: 'Night narrative 23:00: “found him kneeling by the bed, said he slipped”. No incident note.' },
    { id: 'fb2', kind: 'wrong', from: 'PDL · Haus am Lindenpark (DE)', when: '10/23', title: 'Wrong: Bewegungsdrang, 2 × Bedarfsmedikation (Zi. 211)', type: 'brief', market: 'DE',
      input: '2 × Bedarfsmedikation laut Protokoll. Maßnahmenplan liegt auf Papier vor.' },
    { id: 'fb3', kind: 'question', from: 'IDEC · Les Tilleuls (FR)', when: '10/22', title: 'Question: « Qui a besoin du dentiste ? »', type: 'question', market: 'FR',
      input: 'Qui a besoin du dentiste ?' }
  ]
};
