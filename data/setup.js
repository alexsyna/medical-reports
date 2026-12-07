/* Setup: how an admin creates a new home, or a new country package, in the system. Fictional.
   The building blocks follow the event-storming vocabulary used in the case study:
   events, actions (commands), functions (actors), rules (policies), the brief (read model),
   sources and connectors (external systems), homes, units and residents (aggregates). */
window.DATA = window.DATA || {};

window.DATA.setup = {

  /* Definitions shown on the Setup overview. `es` = the event-storming sticky it maps to. */
  concepts: [
    { term: 'Home', es: 'Aggregate', def: 'One care home (SNF, Pflegeheim, EHPAD). Belongs to one care group and one country. Has units, residents, people and its own settings.' },
    { term: 'Unit', es: 'Aggregate (part of Home)', def: 'A ward or floor inside a home. Residents live in one unit; leaders can scope reports to units.' },
    { term: 'Resident', es: 'Aggregate', def: 'A person living in the home. Imported from the EHR, which is the list of record; voize uses the same list. If a home already used voize with its own list, the two are linked once.' },
    { term: 'Source', es: 'External system', def: 'A system the home documents in: its EHR, and voize. The agent only reads from sources.' },
    { term: 'Connector', es: 'External system adapter', def: 'Turns one EHR’s records into common events. Built once per EHR and reused by every home on that EHR.' },
    { term: 'Common event', es: 'Domain event', def: 'Something that happened, with one meaning in every EHR and country, e.g. fall.recorded or family.concern.' },
    { term: 'Record mapping', es: 'Translation (anti-corruption layer)', def: 'Which EHR record type becomes which common event. Unmapped records are hotspots the agent can’t use yet.' },
    { term: 'Function', es: 'Actor', def: 'A generic job such as nursing lead or medical lead. Local titles (DON, PDL, IDEC) map to it.' },
    { term: 'Person', es: 'Actor (instance)', def: 'Someone in the home who fills a function and receives items, emails and meeting topics.' },
    { term: 'Action', es: 'Command', def: 'What a leader does with an item: send to, add to meeting, mark done, give feedback.' },
    { term: 'Rule', es: 'Policy', def: '“When this happens, flag that within this time.” Set at five levels; lower levels can only make it stricter.' },
    { term: 'Brief and report', es: 'Read model', def: 'What the leader sees, built from events and rules: the daily brief, saved reports, the meeting agenda.' },
    { term: 'Country package', es: 'Bounded-context content', def: 'Everything country-specific: local words, local titles, care-level system, national rules, templates, connectors.' }
  ],

  /* The common events every connector maps to */
  events: [
    { id: 'fall.recorded', label: 'Fall recorded' },
    { id: 'incident.reported', label: 'Incident reported' },
    { id: 'vitals.recorded', label: 'Vitals recorded' },
    { id: 'weight.recorded', label: 'Weight recorded' },
    { id: 'intake.recorded', label: 'Meal / fluid intake recorded' },
    { id: 'medication.given', label: 'Medication given' },
    { id: 'medication.held', label: 'Medication held or refused' },
    { id: 'care.refused', label: 'Care refused' },
    { id: 'wound.assessed', label: 'Wound or skin assessed' },
    { id: 'family.contacted', label: 'Family contacted' },
    { id: 'family.concern', label: 'Family concern raised' },
    { id: 'care_level.assessed', label: 'Care level assessed' },
    { id: 'restraint.prescribed', label: 'Restraint prescribed' },
    { id: 'appointment.scheduled', label: 'Appointment or lab scheduled' },
    { id: 'resident.admitted', label: 'Resident admitted' },
    { id: 'resident.discharged', label: 'Resident discharged or transferred' },
    { id: 'note.free_text', label: 'Free-text note (agent reads, no structure)' },
    { id: '', label: '— Not mapped (ignored)' }
  ],

  countries: {
    US: { name: 'United States', lang: 'en', pack: 'US 2026.10', type: 'Skilled Nursing Facility (SNF)', careLevel: 'MDS 3.0 / PDPM', hosting: 'US (HIPAA BAA)',
          groups: ['Evergreen Senior Living'], connectors: [{ id: 'carechart', name: 'CareChart EHR (mock)', homes: 14 }] },
    DE: { name: 'Deutschland', lang: 'de', pack: 'DE 2026.09', type: 'Pflegeheim (vollstationär)', careLevel: 'Pflegegrad 1–5 (NBA)', hosting: 'EU (DE), C5',
          groups: ['Lindenhof Gruppe'], connectors: [{ id: 'pflegedok', name: 'PflegeDok (Mock)', homes: 9 }] },
    FR: { name: 'France', lang: 'fr', pack: 'FR 2026.10', type: 'EHPAD', careLevel: 'GIR 1–6 (AGGIR)', hosting: 'France (HDS)',
          groups: ['Résidences Azur'], connectors: [{ id: 'soinsplus', name: 'SoinsPlus (mock)', homes: 3 }, { id: 'dossiervie', name: 'DossierVie (mock)', homes: 0 }] }
  },

  /* Record types each country's EHRs send, with the connector's proposed mapping and confidence */
  records: {
    US: [
      { type: 'Incident Note – Fall', ev: 'fall.recorded', conf: 'high', n: 41 },
      { type: 'Vital Signs', ev: 'vitals.recorded', conf: 'high', n: 3120 },
      { type: 'Weights', ev: 'weight.recorded', conf: 'high', n: 288 },
      { type: 'Meal Intake %', ev: 'intake.recorded', conf: 'high', n: 5400 },
      { type: 'eMAR – Administration Note', ev: 'medication.given', conf: 'medium', n: 9800 },
      { type: 'Skin Assessment – Weekly', ev: 'wound.assessed', conf: 'high', n: 210 },
      { type: 'Nursing Note – Notification', ev: 'family.contacted', conf: 'medium', n: 360 },
      { type: 'Nursing Note – Narrative', ev: 'note.free_text', conf: 'high', n: 4100 },
      { type: 'MDS Assessment', ev: 'care_level.assessed', conf: 'high', n: 62 },
      { type: 'Misc. Observation', ev: '', conf: 'low', n: 95 }
    ],
    DE: [
      { type: 'Sturzprotokoll', ev: 'fall.recorded', conf: 'high', n: 38 },
      { type: 'Vitalwerte', ev: 'vitals.recorded', conf: 'high', n: 2900 },
      { type: 'Gewicht / BMI', ev: 'weight.recorded', conf: 'high', n: 250 },
      { type: 'Ess- und Trinkprotokoll', ev: 'intake.recorded', conf: 'high', n: 4700 },
      { type: 'Medikamentengabe', ev: 'medication.given', conf: 'high', n: 8800 },
      { type: 'Wunddokumentation', ev: 'wound.assessed', conf: 'high', n: 190 },
      { type: 'Angehörigenkontakt', ev: 'family.contacted', conf: 'medium', n: 300 },
      { type: 'Pflegebericht', ev: 'note.free_text', conf: 'high', n: 3900 },
      { type: 'Begutachtung (NBA)', ev: 'care_level.assessed', conf: 'high', n: 40 },
      { type: 'Sonstiges', ev: '', conf: 'low', n: 80 }
    ],
    FR: [
      { type: 'Transmission ciblée – Chute', ev: 'fall.recorded', conf: 'high', n: 36 },
      { type: 'Constantes', ev: 'vitals.recorded', conf: 'high', n: 2700 },
      { type: 'Pesée', ev: 'weight.recorded', conf: 'high', n: 240 },
      { type: 'Suivi alimentaire', ev: 'intake.recorded', conf: 'medium', n: 4300 },
      { type: 'Administration médicament', ev: 'medication.given', conf: 'high', n: 8100 },
      { type: 'Plan de soins – Refus', ev: 'care.refused', conf: 'high', n: 120 },
      { type: 'Contact famille', ev: 'family.contacted', conf: 'medium', n: 280 },
      { type: 'Évaluation AGGIR', ev: 'care_level.assessed', conf: 'high', n: 44 },
      { type: 'Contention – prescription', ev: 'restraint.prescribed', conf: 'high', n: 18 },
      { type: 'Divers', ev: '', conf: 'low', n: 70 }
    ]
  },

  /* Starting values for the example new home. The admin can change all of them. */
  homeExample: {
    name: 'EHPAD Les Glycines', city: 'Angers', country: 'FR', group: 'Résidences Azur', beds: 84,
    units: [{ name: 'Unité A', beds: 32 }, { name: 'Unité B', beds: 32 }, { name: 'PASA', beds: 20 }],
    connector: 'soinsplus', briefAt: '07:00', meetingAt: '09:15',
    people: { nursing_lead: 'Julie Lambert', unit_lead: 'Karim Benali', medical_lead: 'Dr Antoine Roux', quality_lead: 'Hélène Simon',
              facility_director: 'Nathalie Garnier', dietitian: 'Élodie Petit', therapy: '', social_work: 'Marion Faure', admin: 'Thomas Girard' }
  },

  /* Which function receives which kind of item, by default */
  routing: [
    { kind: 'Owns the daily brief', fn: 'nursing_lead' },
    { kind: 'Medical items (medication, infection signs, falls on anticoagulants)', fn: 'medical_lead' },
    { kind: 'Family items and complaints', fn: 'facility_director' },
    { kind: 'Care-level and revenue items', fn: 'quality_lead' },
    { kind: 'Weight and intake follow-ups', fn: 'dietitian' },
    { kind: 'Unit follow-ups', fn: 'unit_lead' }
  ],

  /* Linking voize's own resident list to the EHR's, only for homes that already used voize */
  match: {
    FR: [
      { id: 'm1', ehr: 'DUBOIS Marie Thérèse · ch. 14', voize: 'Marie-Thérèse Dubois · ch. 14', why: 'Name written differently' },
      { id: 'm2', ehr: 'LEROY Jean · ch. 31', voize: 'Jean Leroy · ch. 27', why: 'Room changed on 10/19' },
      { id: 'm3', ehr: 'MARTIN Paul · ch. 8', voize: 'Paul Martin · ch. 8 and ch. 44', why: 'Two residents with the same name' }
    ],
    DE: [
      { id: 'm1', ehr: 'Müller, Anna-Lena · Zi. 12', voize: 'Anna Lena Mueller · Zi. 12', why: 'Name written differently' },
      { id: 'm2', ehr: 'Schmidt, Karl · Zi. 105', voize: 'Karl Schmidt · Zi. 108', why: 'Room changed on 19.10.' },
      { id: 'm3', ehr: 'Weber, Hans · Zi. 3', voize: 'Hans Weber · Zi. 3 and Zi. 21', why: 'Two residents with the same name' }
    ],
    US: [
      { id: 'm1', ehr: 'O’BRIEN, MARY K · 114', voize: 'Mary Kate O’Brien · 114', why: 'Name written differently' },
      { id: 'm2', ehr: 'JOHNSON, ROBERT · 207', voize: 'Robert Johnson · 203', why: 'Room changed on 10/19' },
      { id: 'm3', ehr: 'SMITH, JOHN · 9', voize: 'John Smith · 9 and 41', why: 'Two residents with the same name' }
    ]
  },

  /* Country package example: France, compared with Germany */
  countryExample: {
    code: 'FR', name: 'France', lang: 'fr', dateFormat: 'DD/MM/YYYY', hosting: 'France (HDS-certified)', from: 'DE',
    careLevel: { name: 'GIR (grille AGGIR)', scale: ['GIR 1', 'GIR 2', 'GIR 3', 'GIR 4', 'GIR 5', 'GIR 6'], note: 'GIR 1 = most dependent. Re-assessment proposed when documented dependency exceeds the current GIR on ≥ 2 AGGIR variables.' },
    words: [
      { generic: 'Home', de: 'Pflegeheim', fr: 'EHPAD' },
      { generic: 'Unit', de: 'Wohnbereich (WB)', fr: 'Unité' },
      { generic: 'Leader who owns the brief', de: 'PDL', fr: 'IDEC' },
      { generic: 'Care level', de: 'Pflegegrad', fr: 'GIR' },
      { generic: 'Shift notes', de: 'Pflegebericht', fr: 'Transmissions ciblées' },
      { generic: 'Daily brief', de: 'Tagesbericht', fr: 'Transmissions 24 h' },
      { generic: 'EHR', de: 'PDV', fr: 'DPI' },
      { generic: 'Inspection authority', de: 'MD / Heimaufsicht', fr: 'ARS / HAS' }
    ],
    legal: [
      { id: 'hds', label: 'Hosting in France on HDS-certified infrastructure' },
      { id: 'aipd', label: 'Data protection impact assessment (AIPD) done' },
      { id: 'dpa', label: 'French data processing agreement template ready' },
      { id: 'cse', label: 'Staff council (CSE) information pack ready' }
    ]
  },

  results: {
    access: { granted: true, scope: 'read-only, no write-back' },
    mapping: { days: 7, coverage: '96 %', unmapped: 70, note: 'Unmapped records are kept out of the brief. The agent can still read free-text notes.' },
    residents: { total: 81 },
    link: { total: 81, matched: 78 },
    dryrun: { sections: [{ id: 'urgent', n: 3 }, { id: 'contradictions', n: 1 }, { id: 'followups', n: 4 }, { id: 'revenue', n: 2 }, { id: 'inspection', n: 1 }], voizeOnly: 4, notSure: 1 },
    shadow: { days: 7, items: 66, confirmed: '89 %', critical: 0, cited: '100 %', nurseTime: 'no change' },
    gate: [
      { metric: 'Safety recall (core rules)', value: '99.1 %', gate: 'no drop vs. 99.0 %', ok: true },
      { metric: 'Precision', value: '87 %', gate: '≥ 80 %', ok: true },
      { metric: 'Groundedness (every claim cited)', value: '100 %', gate: '100 %', ok: true },
      { metric: 'Regression set (all past failures)', value: '1,240 / 1,240', gate: 'all pass', ok: true }
    ]
  }
};
