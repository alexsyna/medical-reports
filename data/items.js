/* Pre-computed brief items per facility (what the agent would produce overnight).
   section: urgent | contradictions | followups | revenue | inspection
   sev: high | medium | low      conf: confirmed | not_sure
   fn: suggested generic function (see roles.js)
   voizeOnly: true when the item can only be found in voize capture, not in EHR fields
   asked: when the brief found a gap it could not close from the records, the agent asked the nurse in the voize app.
          { to, at, q, status: answered | waiting, a, aAt, effect } */
window.DATA = window.DATA || {};

window.DATA.items = {
  us: [
    { id: '204', room: '204', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'confirmed',
      title: 'Metoprolol given at HR 56, below the order’s hold limit',
      why: 'The order says hold if HR is under 60. Dizziness was reported 15 minutes later. No physician notification found.',
      rules: ['core.med_hold'], notes: ['us-204-1', 'us-204-2', 'us-204-3'],
      checked: [
        { q: 'Hold parameters on the active order', a: 'Hold if SBP < 100 or HR < 60' },
        { q: 'Vitals at the 21:10 dose', a: 'HR 56, BP 108/64 → below the HR limit' },
        { q: 'Physician notification after 21:10', a: 'None found' },
        { q: 'Symptoms after the dose', a: 'Dizziness at 21:25 (voize)' }
      ], asked: { to: 'Grace Adeyemi, LPN (night shift)', at: '05:30', q: 'Was a physician told about the 21:10 metoprolol dose given at HR 56?',
        status: 'answered', aAt: '05:52', a: 'No. I wrote it in the report for day shift to call. He said he felt fine after.',
        effect: 'Confirms the gap: nobody has called the physician yet.' },
      notSure: [] },

    { id: '212', room: '212', section: 'urgent', sev: 'high', fn: 'medical_lead', conf: 'confirmed',
      title: 'Sleepy, poor intake for 3 meals, T 99.9, dark urine. No doctor contact',
      why: 'Possible UTI or dehydration in a resident with recurrent UTI and CKD 3. The rule asks for doctor contact within 4 h. None after almost 18 h.',
      rules: ['core.infection'], notes: ['us-212-2', 'us-212-1', 'us-212-3', 'us-212-4'],
      checked: [
        { q: 'Signs present', a: 'New sleepiness, intake 25/25/20 %, T 99.9 ax, dark urine (4 of 4)' },
        { q: 'Fluid intake', a: '≈ 300 mL documented' },
        { q: 'Doctor or NP contact since 13:15', a: 'None found' },
        { q: 'Who saw it first', a: 'CNA at 12:40 (voize), nurse note at 13:15' }
      ], notSure: [] },

    { id: '210', room: '210', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'not_sure',
      title: 'Unwitnessed fall on a blood thinner, floor mat not in place, family not told',
      why: 'Apixaban plus an uncertain head strike means a possible bleed. Family call deferred to the morning against the 2 h operator rule. Up to 2 h 40 min on the floor.',
      rules: ['core.fall_anticoag', 'op.fall_family'], notes: ['us-210-1', 'us-210-2', 'us-210-3', 'us-210-4'],
      checked: [
        { q: 'Anticoagulant', a: 'Apixaban (on admission list)' },
        { q: 'Physician notified', a: 'Yes, 03:10' },
        { q: 'Neuro checks', a: '2 documented (02:50, 03:50). Protocol continues' },
        { q: 'Family notified', a: 'No. “To be notified in AM”' },
        { q: 'Prevention step in care plan', a: 'Floor mat: not in place (EHR), rolled up in corner (voize)' }
      ],
      asked: { to: 'Grace Adeyemi, LPN (night shift)', at: '05:31', q: 'When did you last see Mr. Mbeki before you found him at 02:40? Was the floor mat in place then?',
        status: 'answered', aAt: '05:44', a: 'Midnight round, he was asleep. The mat was rolled up against the wall already, I didn’t put it back.',
        effect: 'Time on the floor: up to 2 h 40 min. The mat was out of place before the fall.' },
      notSure: [
        'Head strike unclear: resident denies, but BIMS 6 and the nurse is not sure. Treated as a possible head injury.',
        'Time on floor unknown: last check at midnight (voize), found 02:40. Up to 2 h 40 min.'
      ] },

    { id: '107', room: '107', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'confirmed',
      title: 'Thin coffee served on a nectar-thick liquid diet',
      why: 'Aspiration risk after stroke with dysphagia. He coughed after about half a cup. Watch for aspiration pneumonia for 72 h. The coffee came from the kitchen cart.',
      rules: ['core.diet_texture'], notes: ['us-107-1', 'us-107-3', 'us-107-2'],
      checked: [
        { q: 'Liquid order', a: 'Nectar thick (SLP 10/24)' },
        { q: 'What was served', a: 'Thin coffee, ~half cup taken (voize)' },
        { q: 'Follow-up', a: 'Lungs clear, SpO2 96 %, T 98.4 at 04:10' },
        { q: 'Root cause', a: 'Kitchen cart, not unit staff (voize)' }
      ], notSure: [] },

    { id: '208', room: '208', section: 'contradictions', sev: 'medium', fn: 'unit_lead', conf: 'confirmed',
      title: 'IV removed at 11:00, “NS infusing at 75 mL/hr” at 20:30',
      why: 'Both cannot be true. Either the evening note was copied forward, or an IV was restarted without an order. Either way the record is wrong.',
      rules: ['core.contradiction'], notes: ['us-208-1', 'us-208-2', 'us-208-3'],
      checked: [
        { q: 'Order status', a: 'IV fluids and peripheral IV discontinued 10:15' },
        { q: 'Removal documented', a: 'Yes, 11:00, catheter intact' },
        { q: 'New IV order after 11:00', a: 'None found' }
      ], notSure: [] },

    { id: '106', room: '106', section: 'followups', sev: 'high', fn: 'nursing_lead', conf: 'not_sure',
      title: 'Skin check deferred despite known Stage 2 pressure injury. Weight-bearing order conflicts with hospital',
      why: 'Admission skin assessment still not done 10 h after a known sacral injury. Facility order says TTWB, hospital says WBAT: PT may start on the wrong order today.',
      rules: ['us.skin', 'op.reconcile'], notes: ['us-106-1', 'us-106-2', 'us-106-3', 'us-106-4'],
      checked: [
        { q: 'Pressure injury on admission', a: 'Stage 2 sacrum per hospital records' },
        { q: 'Admission skin assessment', a: 'Deferred 21:15, not completed by 07:00' },
        { q: 'Why not done', a: 'Pain and fatigue on turning (voize)' },
        { q: 'Weight-bearing orders', a: 'Facility TTWB LLE ↔ hospital WBAT LLE' }
      ],
      asked: { to: 'Tomasz Nowak, LPN (day shift)', at: '06:45', q: 'Which weight-bearing order is on Mr. Haddad’s hospital discharge papers: toe-touch (TTWB) or as tolerated (WBAT)?',
        status: 'waiting', effect: 'Tomasz starts at 07:00. His answer will update this item before PT.' },
      notSure: ['Which weight-bearing order is correct is unknown until ortho confirms. The agent does not pick one.'] },

    { id: '202', room: '202', section: 'followups', sev: 'medium', fn: 'dietitian', conf: 'confirmed',
      title: '−5.6 % weight in 30 days, not escalated',
      why: '136.0 → 128.4 lb. Above the operator’s 5 % threshold, with no dietitian or doctor referral. voize says chewing hurts: likely dental, not appetite (“prefers sweets”).',
      rules: ['op.weight'], notes: ['us-202-1', 'us-202-2', 'us-202-3'],
      checked: [
        { q: 'Weight change', a: '−7.6 lb (−5.6 %) since 09/24' },
        { q: 'Dietitian or MD referral in 30 days', a: 'None found' },
        { q: 'Supplement', a: 'Refused 10/24 dinner' },
        { q: 'Cause in notes', a: 'Chewing pain, left side (voize only)' }
      ], notSure: [] },

    { id: '211', room: '211', section: 'inspection', sev: 'medium', fn: 'quality_lead', conf: 'confirmed',
      title: 'New exit-seeking, 2 as-needed lorazepam doses in one evening',
      why: 'New behavior treated with PRN psychotropics before a care plan or non-drug approach. A surveyor would ask for both. voize shows walking and talking about her garden helped.',
      rules: ['us.prn'], notes: ['us-211-1', 'us-211-2', 'us-211-3', 'us-211-4'],
      checked: [
        { q: 'PRN psychotropic doses in 24 h', a: '2 (20:15, 22:40)' },
        { q: 'Behavior new?', a: 'Yes, “new for resident”' },
        { q: 'Non-drug intervention documented in EHR', a: 'None (one in voize: walk + garden talk)' },
        { q: 'Care plan updated', a: 'No' }
      ], notSure: [] },

    { id: '108', room: '108', section: 'followups', sev: 'medium', fn: 'social_work', conf: 'confirmed',
      title: 'Code status not confirmed by the facility',
      why: 'Full Code per hospital paperwork only. The facility advance directive is due within 24 h of the 02:10 admission.',
      rules: ['us.code'], notes: ['us-108-1'],
      checked: [
        { q: 'Admitted', a: '10/25 02:10' },
        { q: 'Code status source', a: 'Hospital paperwork only' },
        { q: 'Due', a: '10/26 02:10' }
      ], notSure: [] },

    { id: '209', room: '209', section: 'revenue', sev: 'medium', fn: 'quality_lead', conf: 'confirmed', voizeOnly: true,
      title: 'Needs have outgrown the care level over 4 weeks',
      why: 'Mobility, self-care, eating and night cognition all worsened since late September. The EHR shows “no complaints” and an unchanged skin check. A Significant Change assessment is likely due.',
      impact: 'Case-mix: higher PDPM nursing level (≈ $1,100 / month, simulated)',
      rules: ['us.care'], notes: ['us-209-3', 'us-209-4', 'us-209-5', 'us-209-6', 'us-209-7', 'us-209-1', 'us-209-2'],
      checked: [
        { q: 'Areas with more need than the last MDS', a: '4: transfer, ADLs, eating, cognition' },
        { q: 'Trend', a: '5 captures over 4 weeks, all getting worse' },
        { q: 'Visible in EHR fields?', a: 'No. EHR notes read “resting quietly, no complaints”' },
        { q: 'Last MDS', a: 'Quarterly, 08/2026' }
      ], notSure: [] },

    { id: '201', room: '201', section: 'revenue', sev: 'high', fn: 'facility_director', conf: 'confirmed', voizeOnly: true,
      title: 'Daughter is considering moving her mother',
      why: 'Second complaint in 8 days (glasses, no call about a bruise). The EHR only says “pleasant and cooperative”. Complaint and lost-bed risk: call today.',
      impact: 'Occupancy risk: 1 long-term bed',
      rules: ['op.family'], notes: ['us-201-2', 'us-201-3', 'us-201-1'],
      checked: [
        { q: 'Family reaction', a: 'Upset, looking at other places (voize 10/24)' },
        { q: 'Earlier signals', a: '10/17: unhappy about glasses (voize)' },
        { q: 'In EHR', a: 'No family entry, no complaint logged' }
      ], notSure: [] },

    { id: '105', room: '105', section: 'revenue', sev: 'medium', fn: 'facility_director', conf: 'confirmed', voizeOnly: true,
      title: 'Husband says he will complain to the state about the hearing aid',
      why: 'Third time the hearing-aid batteries were flat at his visit. He mentioned the state ombudsman. The EHR only shows “batteries replaced”.',
      impact: 'Complaint risk and a family losing trust',
      rules: ['op.family'], notes: ['us-105-2', 'us-105-1'],
      checked: [
        { q: 'Family reaction', a: 'Angry, mentions the ombudsman (voize 10/24)' },
        { q: 'Earlier signals', a: '10/11 and 10/18: batteries flat at visit (voize)' },
        { q: 'In EHR', a: '“Batteries replaced”, no family entry' }
      ], notSure: [] },

    { id: '203', room: '203', section: 'inspection', sev: 'medium', fn: 'unit_lead', conf: 'confirmed', voizeOnly: true,
      title: 'Near-fall in the bathroom, no incident report',
      why: 'The CNA caught her as her knees gave way at the toilet. Not reported, so no fall-risk review. A surveyor would expect one after a near-miss.',
      rules: ['op.near_miss'], notes: ['us-203-1', 'us-203-2'],
      checked: [
        { q: 'Near-fall described', a: 'Yes, 10/24 19:50 (voize)' },
        { q: 'Incident report', a: 'None' },
        { q: 'Fall-risk review', a: 'Last 08/2026' }
      ], notSure: [] },

    { id: '205', room: '205', section: 'followups', sev: 'medium', fn: 'medical_lead', conf: 'not_sure', voizeOnly: true,
      title: 'Hip pain on turning, charted as pain 0/10',
      why: 'She winces and says her right hip hurts every time she is turned. The EHR pain score is 0 three times. Possible untreated pain or an injury nobody has looked at.',
      rules: ['op.pain'], notes: ['us-205-2', 'us-205-3', 'us-205-1'],
      checked: [
        { q: 'Pain described during care', a: '2 times in 24 h (voize)' },
        { q: 'Pain score in EHR', a: '0/10 at 08:00, 14:00, 20:00' },
        { q: 'Recent fall or injury', a: 'None recorded' }
      ], notSure: ['Pain scores may be taken at rest, pain shows on movement. Not sure which reflects her state.'],
      asked: { to: 'Maria Lopes, CNA (evening shift)', at: '05:33', q: 'When Mrs. Santangelo said her hip hurts, was it only when turning, or also at rest?',
        status: 'answered', aAt: '06:02', a: 'Only when we turn her or lift the right leg. At rest she says it is fine.',
        effect: 'Pain on movement only: the 0/10 at rest does not rule it out. Ask the physician to examine the hip.' } }
  ],

  de: [
    { id: 'de-104', room: '104', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'confirmed',
      title: 'Bisoprolol bei Puls 52 gegeben, unter der Haltegrenze',
      why: 'Die Verordnung sagt: nicht geben unter Puls 55. Danach Schwindel beim Aufstehen. Keine Arztinformation gefunden.',
      rules: ['core.med_hold'], notes: ['de-104-1', 'de-104-2', 'de-104-3'],
      checked: [
        { q: 'Haltegrenze laut Verordnung', a: 'Puls < 55 oder RR syst. < 100' },
        { q: 'Werte bei Gabe', a: 'Puls 52, RR 108/66' },
        { q: 'Arzt informiert', a: 'Nicht gefunden' }
      ], notSure: [] },

    { id: 'de-203', room: '203', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'not_sure',
      title: 'Unbeobachteter Sturz unter Rivaroxaban, Sensormatte ausgesteckt, Angehörige nicht informiert',
      why: 'Blutverdünner plus unklarer Kopfanprall: mögliche Blutung. Angehörige nicht informiert (Trägerregel 2 Std.). Bis zu 2 Std. 10 Min. am Boden.',
      rules: ['core.fall_anticoag', 'op.fall_family'], notes: ['de-203-1', 'de-203-2', 'de-203-3'],
      checked: [
        { q: 'Antikoagulation', a: 'Rivaroxaban 20 mg' },
        { q: 'Arzt informiert', a: 'Nicht gefunden' },
        { q: 'Angehörige informiert', a: 'Nein' },
        { q: 'Prophylaxe laut Maßnahmenplan', a: 'Sensormatte: ausgesteckt (voize)' }
      ],
      notSure: ['Kopfanprall unklar: Bewohnerin verneint, Pflegekraft unsicher. Wird als möglicher Kopfanprall behandelt.'] },

    { id: 'de-105', room: '105', section: 'followups', sev: 'medium', fn: 'dietitian', conf: 'confirmed',
      title: '−6,1 % Gewicht in 30 Tagen, keine Ernährungsberatung',
      why: '61,0 → 57,3 kg, über der Trägerschwelle von 5 %. voize: Kauen tut weh, eher ein Zahnproblem als Appetitlosigkeit.',
      rules: ['op.weight'], notes: ['de-105-1', 'de-105-2'],
      checked: [
        { q: 'Gewichtsverlauf', a: '−3,7 kg (−6,1 %) seit 26.09.' },
        { q: 'Ernährungsberatung / Arzt', a: 'Nicht gefunden' }
      ], notSure: [] },

    { id: 'de-206', room: '206', section: 'inspection', sev: 'medium', fn: 'quality_lead', conf: 'confirmed',
      title: 'Dekubitus Kat. 2: nachts 6 Std. ohne dokumentierten Positionswechsel',
      why: 'Lücke 22:00–04:10 bei 2-stündlichem Bewegungsplan. Bei einer MD-Prüfung ein Defizit. voize nennt den Grund: Schlaf und 2 Pflegekräfte für 28 Bewohner.',
      rules: ['de.skin'], notes: ['de-206-1', 'de-206-2', 'de-206-3'],
      checked: [
        { q: 'Bewegungsplan', a: 'Alle 2 Std. nachts' },
        { q: 'Dokumentierte Lücke', a: '6 Std. 10 Min.' },
        { q: 'Grund', a: 'Schlaf / Personal (nur voize)' }
      ], notSure: [] },

    { id: 'de-202', room: '202', section: 'revenue', sev: 'medium', fn: 'quality_lead', conf: 'confirmed', voizeOnly: true,
      title: 'Bedarf passt zu Pflegegrad 4 statt 3',
      why: 'Mobilität, Selbstversorgung und Kognition haben sich in 4 Wochen verschlechtert. Pflegegrad 3 seit 03/2025, keine Neubegutachtung beantragt.',
      impact: 'Höherstufung PG 3 → 4: ca. +510 € Leistungsbetrag pro Monat (Beispielrechnung)',
      rules: ['de.care'], notes: ['de-202-2', 'de-202-3', 'de-202-4', 'de-202-1'],
      checked: [
        { q: 'Module über aktuellem Pflegegrad', a: '3: Mobilität, Selbstversorgung, Kognition' },
        { q: 'In EHR-Feldern sichtbar?', a: 'Nein' }
      ], notSure: [] },

    { id: 'de-101', room: '101', section: 'revenue', sev: 'high', fn: 'facility_director', conf: 'confirmed', voizeOnly: true,
      title: 'Tochter erwägt Umzug der Mutter in ein anderes Heim',
      why: 'Brille wieder weg, kein Anruf nach dem Sturz. Im EHR steht nur „Besuch der Tochter“. Beschwerde- und Belegungsrisiko: heute anrufen.',
      impact: 'Belegungsrisiko: 1 Platz',
      rules: ['op.family'], notes: ['de-101-2', 'de-101-1'],
      checked: [
        { q: 'Reaktion der Angehörigen', a: 'Verärgert, schaut sich andere Heime an' },
        { q: 'Im EHR', a: 'Nur „Besuch der Tochter“' }
      ], notSure: [] }
  ],

  fr: [
    { id: 'fr-12', room: '12', section: 'urgent', sev: 'high', fn: 'unit_lead', conf: 'confirmed',
      title: 'Eau plate servie malgré une prescription d’eau gélifiée',
      why: 'Risque de fausse route (troubles de la déglutition). Toux après quelques gorgées. Surveiller une pneumopathie d’inhalation pendant 72 h.',
      rules: ['core.diet_texture'], notes: ['fr-12-1', 'fr-12-2'],
      checked: [
        { q: 'Texture prescrite', a: 'Mixée, eau gélifiée' },
        { q: 'Ce qui a été servi', a: 'Eau plate (voize)' }
      ], notSure: [] },

    { id: 'fr-23', room: '23', section: 'urgent', sev: 'high', fn: 'medical_lead', conf: 'confirmed',
      title: 'Somnolente, mange peu sur 3 repas, T 37,9 °C, urines foncées. Pas d’appel au médecin',
      why: 'Infection ou déshydratation possible. La règle demande un contact médecin sous 4 h. Aucun après 12 h.',
      rules: ['core.infection'], notes: ['fr-23-3', 'fr-23-1', 'fr-23-2', 'fr-23-4'],
      checked: [
        { q: 'Signes présents', a: 'Somnolence, apports 25/25 %, T 37,9, urines foncées' },
        { q: 'Contact médecin', a: 'Aucun' }
      ], notSure: [] },

    { id: 'fr-14', room: '14', section: 'followups', sev: 'medium', fn: 'dietitian', conf: 'confirmed',
      title: '−5,8 % de poids en 30 jours, pas d’avis diététique',
      why: '55,2 → 52,0 kg, au-dessus du seuil du groupe (5 %). voize : douleur à la mastication, plutôt dentaire que perte d’appétit.',
      rules: ['op.weight'], notes: ['fr-14-1', 'fr-14-2'],
      checked: [
        { q: 'Évolution du poids', a: '−3,2 kg (−5,8 %) depuis le 26/09' },
        { q: 'Avis diététique / médecin', a: 'Aucun' }
      ], notSure: [] },

    { id: 'fr-25', room: '25', section: 'inspection', sev: 'medium', fn: 'medical_lead', conf: 'confirmed',
      title: 'Barrières de lit la nuit sans réévaluation de la prescription depuis 11 jours',
      why: 'Prescription du 14/10 « à réévaluer », jamais réévaluée. Il essaie d’enjamber les barrières : risque de chute plus grave. Point sensible en inspection.',
      rules: ['fr.restraint'], notes: ['fr-25-1', 'fr-25-2'],
      checked: [
        { q: 'Dernière réévaluation', a: '14/10 (11 jours)' },
        { q: 'Risque observé', a: 'Tente d’enjamber (voize)' }
      ], notSure: [] },

    { id: 'fr-22', room: '22', section: 'revenue', sev: 'medium', fn: 'medical_lead', conf: 'confirmed', voizeOnly: true,
      title: 'Dépendance accrue : candidate à une réévaluation GIR (GIR 3 → GIR 2)',
      why: 'Transferts, toilette et orientation se dégradent depuis 4 semaines. GIR 3 depuis 03/2026. Invisible dans les champs du DPI.',
      impact: 'Forfait dépendance : GIR 3-4 → GIR 1-2, environ +330 € / mois (exemple)',
      rules: ['fr.care'], notes: ['fr-22-2', 'fr-22-3', 'fr-22-4', 'fr-22-1'],
      checked: [
        { q: 'Variables AGGIR au-dessus du GIR actuel', a: '4 : transferts, toilette, orientation, élimination' },
        { q: 'Visible dans les champs du DPI ?', a: 'Non' }
      ], notSure: [] },

    { id: 'fr-16', room: '16', section: 'revenue', sev: 'high', fn: 'facility_director', conf: 'confirmed', voizeOnly: true,
      title: 'La fille envisage de changer d’établissement',
      why: 'Lunettes perdues, pas d’appel après la chute. Le DPI indique seulement « Visite de la fille ». Risque de plainte et de lit vacant : appeler aujourd’hui.',
      impact: 'Risque d’occupation : 1 lit',
      rules: ['op.family'], notes: ['fr-16-2', 'fr-16-1'],
      checked: [
        { q: 'Réaction de la famille', a: 'Contrariée, regarde d’autres EHPAD' },
        { q: 'Dans le DPI', a: 'Seulement « Visite de la fille »' }
      ], notSure: [] }
  ]
};

/* Changes since yesterday */
window.DATA.changes = {
  us: {
    admissions: ['104 Robert Lindqvist · HF exacerbation · from Riverside General', '106 Samir Haddad · s/p L hip ORIF · from Riverside General', '108 Gina Castellano · pneumonia (CAP) · from Riverside General'],
    discharges: ['103 Doris Whitfield · home with spouse, home health PT/OT/RN'],
    transfers:  ['207 Marta Delgado · to Riverside General ER at 21:20 · SOB, SpO2 86 % · bed hold reviewed'],
    falls:      ['210 Thomas Mbeki · 02:40 · unwitnessed → see Urgent now']
  },
  de: {
    admissions: ['103 Hildegard Vogel · Kurzzeitpflege → Dauerpflege'],
    discharges: [],
    transfers:  ['201 Helmut Schulz · Krankenhaus, 24.10. 19:40 · Atemnot'],
    falls:      ['203 Margarete Koch · 03:10 · unbeobachtet → siehe Dringend']
  },
  fr: {
    admissions: ['13 Simone Girard · entrée en hébergement permanent'],
    discharges: [],
    transfers:  [],
    falls:      []
  }
};

/* Week ahead (labs, appointments, transport) */
/* Past events (last week), shown when the calendar goes back in time */
window.DATA.weekPast = {
  us: [
    { date: '10/19', room: '202', text: 'Lab: albumin and prealbumin · results in chart' },
    { date: '10/21', room: '204', text: 'Cardiology follow-up · seen' },
    { date: '10/22', room: '209', text: 'Wound care consult' },
    { date: '10/23', room: '210', text: 'Fall-risk review with PT' },
    { date: '10/24', room: '207', text: 'Transport to Riverside General ER (unplanned, 21:20)' }
  ],
  de: [
    { date: '21.10.', room: '203', text: 'Hausarzt-Visite' },
    { date: '23.10.', room: '105', text: 'Ernährungsberatung' }
  ],
  fr: [
    { date: '20/10', room: '23', text: 'Bilan sanguin' },
    { date: '22/10', room: '12', text: 'Bilan de déglutition (orthophoniste)' }
  ]
};

window.DATA.week = {
  us: [
    { date: '10/26', room: '104', text: 'Lab: BMP in AM (monitor K on furosemide)' },
    { date: '10/27', room: '108', text: 'Lab: CBC and BMP' },
    { date: '10/27', room: '203', text: 'Podiatry follow-up' },
    { date: '10/28', room: '204', text: 'Salon (requested by daughter)' },
    { date: '10/29', room: '204', text: 'Cardiology 10:00 · transport arranged' },
    { date: '10/30', room: '104', text: 'Cardiology consult, Dr. Haskins', warn: 'Transport not documented' },
    { date: '11/04', room: '106', text: 'Orthopedics follow-up (weight-bearing to clarify before)' }
  ],
  de: [
    { date: '27.10.', room: '104', text: 'Kardiologie 10:00 · Fahrdienst gebucht' },
    { date: '28.10.', room: '102', text: 'Zahnarzt (Hausbesuch)' },
    { date: '30.10.', room: '204', text: 'Labor: Blutbild' },
    { date: '31.10.', room: '206', text: 'Wundsprechstunde', warn: 'Transport nicht gebucht' }
  ],
  fr: [
    { date: '26/10', room: '23', text: 'Bilan sanguin (prévu)' },
    { date: '27/10', room: '14', text: 'Dentiste (sur place)' },
    { date: '29/10', room: '12', text: 'Bilan orthophonique' },
    { date: '31/10', room: '25', text: 'Consultation gériatrique', warn: 'Transport à réserver' }
  ]
};

/* Carried over from yesterday (still open) */
window.DATA.carried = {
  us: [
    { room: '205', text: 'Compression stockings refused again. Care plan not updated, ask about a looser size', fn: 'nursing_lead', days: 2 },
    { room: '206', text: 'Hospice: confirm family visit plan and comfort orders with hospice RN', fn: 'social_work', days: 1 },
    { room: '207', text: 'Bed hold paperwork for hospital transfer', fn: 'admin', days: 1 }
  ],
  de: [
    { room: '204', text: 'Körperpflege 3× verweigert, Maßnahmenplan nicht angepasst', fn: 'nursing_lead', days: 2 },
    { room: '201', text: 'Platzfreihaltung nach Krankenhauseinweisung klären', fn: 'admin', days: 1 }
  ],
  fr: [
    { room: '24', text: 'Refus de soins répétés, projet de soins à revoir', fn: 'nursing_lead', days: 3 }
  ]
};

/* Calls to make today */
window.DATA.calls = {
  us: [
    { who: 'Louise Abernathy’s daughter', room: '201', why: 'Upset, looking at other places. Call before she decides', fn: 'facility_director', item: '201' },
    { who: 'Thomas Mbeki’s family', room: '210', why: 'Fall at 02:40 on apixaban, not yet told', fn: 'unit_lead', item: '210' },
    { who: 'Attending / on-call MD', room: '212, 204', why: '212 possible UTI or dehydration. 204 metoprolol given below hold limit', fn: 'unit_lead', item: '212' },
    { who: 'Orthopedics (Riverside)', room: '106', why: 'TTWB or WBAT? Needed before PT today', fn: 'nursing_lead', item: '106' },
    { who: 'Gina Castellano’s family', room: '108', why: 'Advance directive and code status', fn: 'social_work', item: '108' }
  ],
  de: [
    { who: 'Tochter von Ingrid Schäfer', room: '101', why: 'Verärgert, erwägt Umzug', fn: 'facility_director', item: 'de-101' },
    { who: 'Angehörige von Margarete Koch', room: '203', why: 'Sturz 03:10 unter Rivaroxaban, noch nicht informiert', fn: 'unit_lead', item: 'de-203' },
    { who: 'Hausarzt Dr. Albers', room: '104', why: 'Bisoprolol unter Haltegrenze gegeben', fn: 'unit_lead', item: 'de-104' }
  ],
  fr: [
    { who: 'Fille de Paulette Mercier', room: '16', why: 'Contrariée, envisage un autre EHPAD', fn: 'facility_director', item: 'fr-16' },
    { who: 'Médecin traitant', room: '23', why: 'Somnolence, fièvre, urines foncées', fn: 'unit_lead', item: 'fr-23' }
  ]
};
