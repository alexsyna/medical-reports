/* Rules by layer: voize core → market → operator → facility → personal.
   locked: voize core safety checks. Identical in every home, never changed or switched off below.
   param.dir: 'min' = a lower value is stricter (thresholds, hours, days); 'max' = higher is stricter.
   Rules without a numeric param have a text value. */
window.DATA = window.DATA || {};

window.DATA.layers = ['core', 'market', 'operator', 'facility', 'personal'];

window.DATA.rules = [
  /* ── voize core (locked, all markets) ── */
  { id: 'core.med_hold', layer: 'core', locked: true, version: '3.2', start: '2026-07-01', owner: 'voize Care Experts',
    name: { en: "Medication given outside the order's hold limits → Urgent", de: 'Medikament trotz Haltegrenze der Verordnung gegeben → Dringend', fr: 'Médicament administré hors des seuils de la prescription → Urgent' },
    plain: { en: "If a medication is given when the order says to hold it (e.g. heart rate or blood pressure below the limit), flag it as urgent and check whether the doctor was told.",
             de: 'Wird ein Medikament gegeben, obwohl die Verordnung „nicht geben“ vorsieht (z. B. Puls oder Blutdruck unter Grenze), wird es dringend gemeldet und geprüft, ob der Arzt informiert wurde.',
             fr: 'Si un médicament est donné alors que la prescription demande de le suspendre (FC ou TA sous le seuil), le signaler en urgent et vérifier si le médecin a été prévenu.' },
    text: { en: 'per order', de: 'laut Verordnung', fr: 'selon prescription' } },

  { id: 'core.infection', layer: 'core', locked: true, version: '3.2', start: '2026-07-01', owner: 'voize Care Experts',
    name: { en: 'Signs of infection or dehydration → doctor contact required', de: 'Zeichen von Infektion oder Exsikkose → Arztkontakt erforderlich', fr: 'Signes d’infection ou de déshydratation → contact médecin requis' },
    plain: { en: 'Two or more signs (new sleepiness, low intake, raised temperature, dark urine) without a documented doctor contact within the limit → urgent.',
             de: 'Zwei oder mehr Zeichen (neue Schläfrigkeit, geringe Aufnahme, erhöhte Temperatur, dunkler Urin) ohne dokumentierten Arztkontakt innerhalb der Frist → dringend.',
             fr: 'Deux signes ou plus (somnolence nouvelle, apports faibles, température, urines foncées) sans contact médecin tracé dans le délai → urgent.' },
    param: { v: 4, unit: 'h', op: '≤', dir: 'min' } },

  { id: 'core.fall_anticoag', layer: 'core', locked: true, version: '3.1', start: '2026-05-15', owner: 'voize Care Experts',
    name: { en: 'Fall on a blood thinner → neuro checks, doctor, family', de: 'Sturz unter Blutverdünner → neurologische Kontrollen, Arzt, Angehörige', fr: 'Chute sous anticoagulant → surveillance neurologique, médecin, famille' },
    plain: { en: 'Any fall in a resident on an anticoagulant is treated as a possible head injury unless a head strike is clearly ruled out. Doubt is reported, never hidden.',
             de: 'Jeder Sturz unter Antikoagulation gilt als möglicher Kopfanprall, solange dieser nicht sicher ausgeschlossen ist. Zweifel werden angezeigt, nicht versteckt.',
             fr: 'Toute chute sous anticoagulant est traitée comme un traumatisme crânien possible tant qu’il n’est pas clairement exclu. Le doute est signalé, jamais masqué.' },
    text: { en: 'protocol', de: 'Protokoll', fr: 'protocole' } },

  { id: 'core.diet_texture', layer: 'core', locked: true, version: '3.0', start: '2026-03-01', owner: 'voize Care Experts',
    name: { en: 'Food or drink against the texture / liquid order → Urgent', de: 'Kost oder Getränk entgegen Konsistenzverordnung → Dringend', fr: 'Aliment ou boisson non conforme à la texture prescrite → Urgent' },
    plain: { en: 'Any serving that does not match the diet texture or liquid thickness order (aspiration risk).',
             de: 'Jede Gabe, die nicht der verordneten Kostform oder Andickung entspricht (Aspirationsrisiko).',
             fr: 'Toute prise ne respectant pas la texture ou l’épaississement prescrits (risque de fausse route).' },
    text: { en: 'every serving', de: 'jede Gabe', fr: 'chaque prise' } },

  { id: 'core.contradiction', layer: 'core', locked: true, version: '3.2', start: '2026-07-01', owner: 'voize Care Experts',
    name: { en: 'Contradicting entries → flag', de: 'Widersprüchliche Einträge → melden', fr: 'Transmissions contradictoires → signaler' },
    plain: { en: 'Two entries that cannot both be true within the window (e.g. device removed, later described as running).',
             de: 'Zwei Einträge, die im Zeitfenster nicht beide stimmen können (z. B. Zugang entfernt, später „läuft“).',
             fr: 'Deux transmissions qui ne peuvent pas être vraies toutes les deux dans la fenêtre (ex. voie retirée puis « en cours »).' },
    param: { v: 24, unit: 'h', op: '', dir: 'max' } },

  { id: 'core.source', layer: 'core', locked: true, version: '3.2', start: '2026-07-01', owner: 'voize Care Experts',
    name: { en: "Every claim links to a source; weak evidence is shown as 'Not sure'", de: 'Jede Aussage mit Quelle; schwache Belege als „Unsicher“', fr: 'Chaque affirmation sourcée ; preuve faible affichée « Incertain »' },
    plain: { en: 'The agent never states something as fact without a source note. When evidence is weak or data is missing, it says so.',
             de: 'Der Agent stellt nichts ohne Quelle als Tatsache dar. Bei schwachen Belegen oder fehlenden Daten sagt er das.',
             fr: 'L’agent n’affirme rien sans transmission source. Si la preuve est faible ou les données manquent, il le dit.' },
    text: { en: 'always', de: 'immer', fr: 'toujours' } },

  /* ── Market: United States ── */
  { id: 'us.skin', layer: 'market', market: 'US', version: 'US 2026.10', start: '2026-10-01', owner: 'voize Care Experts (US)', ref: 'CMS F686',
    name: { en: 'Known or suspected pressure injury: skin assessment completed within' },
    plain: { en: 'A resident admitted with a known or suspected pressure injury needs a documented skin assessment within the limit, and weekly after.' },
    param: { v: 24, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'us.prn', layer: 'market', market: 'US', version: 'US 2026.10', start: '2026-10-01', owner: 'voize Care Experts (US)', ref: 'CMS F758',
    name: { en: 'New behavior with as-needed psychotropics → inspection-sensitive' },
    plain: { en: 'PRN psychotropics need a documented behavior, non-drug interventions first, and a 14-day limit. Flag when doses in 24 h reach the threshold.' },
    param: { v: 2, unit: 'doses', op: '≥', dir: 'min' } },
  { id: 'us.code', layer: 'market', market: 'US', version: 'US 2026.10', start: '2026-10-01', owner: 'voize Care Experts (US)', ref: 'CMS F578',
    name: { en: 'Code status / advance directive confirmed after admission within' },
    plain: { en: 'Each new admission needs code status confirmed by the facility (not only hospital paperwork) within the limit.' },
    param: { v: 24, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'us.care', layer: 'market', market: 'US', version: 'US 2026.10', start: '2026-10-01', owner: 'voize Care Experts (US)', ref: 'MDS 3.0 / PDPM',
    name: { en: 'Needs exceed last MDS → significant-change (SCSA) candidate' },
    plain: { en: 'When documented needs exceed the last MDS in enough areas (ADLs, mobility, eating, cognition), suggest a Significant Change in Status Assessment, with evidence.' },
    param: { v: 2, unit: 'areas', op: '≥', dir: 'min' } },

  /* ── Market: Deutschland ── */
  { id: 'de.skin', layer: 'market', market: 'DE', version: 'DE 2026.09', start: '2026-09-01', owner: 'voize Care Experts (DE)', ref: 'Expertenstandard Dekubitusprophylaxe',
    name: { de: 'Bekannter Dekubitus: Lücke im Bewegungsplan höchstens' },
    plain: { de: 'Bei bekanntem Dekubitus muss der Bewegungsplan lückenlos dokumentiert sein. Längere Lücken sind prüfungsrelevant (QPR).' },
    param: { v: 4, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'de.prn', layer: 'market', market: 'DE', version: 'DE 2026.09', start: '2026-09-01', owner: 'voize Care Experts (DE)', ref: 'QPR Qualitätsbereich 2',
    name: { de: 'Neue Verhaltensauffälligkeit mit Bedarfsmedikation (Psychopharmaka) → prüfungsrelevant' },
    plain: { de: 'Bedarfsmedikation braucht ein dokumentiertes Verhalten und zuerst nicht-medikamentöse Maßnahmen.' },
    param: { v: 2, unit: 'doses', op: '≥', dir: 'min' } },
  { id: 'de.code', layer: 'market', market: 'DE', version: 'DE 2026.09', start: '2026-09-01', owner: 'voize Care Experts (DE)', ref: 'Notfallbogen / Patientenverfügung',
    name: { de: 'Patientenverfügung / Notfallbogen nach Einzug geklärt innerhalb' },
    plain: { de: 'Nach Einzug muss der Notfallbogen mit Bewohner oder Angehörigen geklärt sein.' },
    param: { v: 72, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'de.care', layer: 'market', market: 'DE', version: 'DE 2026.09', start: '2026-09-01', owner: 'voize Care Experts (DE)', ref: 'NBA / SGB XI',
    name: { de: 'Bedarf über aktuellem Pflegegrad (NBA-Module) → Höherstufung prüfen' },
    plain: { de: 'Liegt der dokumentierte Bedarf in genügend NBA-Modulen über dem aktuellen Pflegegrad, wird ein Höherstufungsantrag mit Belegen vorgeschlagen.' },
    param: { v: 2, unit: 'areas', op: '≥', dir: 'min' } },

  /* ── Marché : France ── */
  { id: 'fr.skin', layer: 'market', market: 'FR', version: 'FR 2026.10', start: '2026-10-01', owner: 'voize Care Experts (FR)', ref: 'HAS – escarres',
    name: { fr: 'Escarre connue : surveillance cutanée au moins tous les' },
    plain: { fr: 'Un résident avec une escarre connue doit avoir une surveillance cutanée tracée dans le délai.' },
    param: { v: 7, unit: 'days', op: '≤', dir: 'min' } },
  { id: 'fr.restraint', layer: 'market', market: 'FR', version: 'FR 2026.10', start: '2026-10-01', owner: 'voize Care Experts (FR)', ref: 'HAS – contention',
    name: { fr: 'Contention : prescription médicale réévaluée au moins tous les' },
    plain: { fr: 'Toute contention nécessite une prescription médicale motivée et réévaluée. Sujet sensible lors des inspections ARS.' },
    param: { v: 7, unit: 'days', op: '≤', dir: 'min' } },
  { id: 'fr.code', layer: 'market', market: 'FR', version: 'FR 2026.10', start: '2026-10-01', owner: 'voize Care Experts (FR)', ref: 'Directives anticipées',
    name: { fr: 'Directives anticipées et personne de confiance recueillies après l’entrée sous' },
    plain: { fr: 'Après l’entrée, recueillir les directives anticipées et désigner la personne de confiance.' },
    param: { v: 7, unit: 'days', op: '≤', dir: 'min' } },
  { id: 'fr.care', layer: 'market', market: 'FR', version: 'FR 2026.10', start: '2026-10-01', owner: 'voize Care Experts (FR)', ref: 'AGGIR / PATHOS',
    name: { fr: 'Dépendance supérieure au GIR actuel → réévaluation GIR' },
    plain: { fr: 'Si la dépendance documentée dépasse le GIR actuel sur assez de variables AGGIR, proposer une réévaluation avec les preuves.' },
    param: { v: 2, unit: 'areas', op: '≥', dir: 'min' } },

  /* ── Operator (each facility's own operator; same QM rule set for the demo) ── */
  { id: 'op.weight', layer: 'operator', version: '2.1', start: '2026-09-01', owner: 'Group QM',
    name: { en: 'Weight loss in 30 days → dietitian and doctor within 72 h', de: 'Gewichtsverlust in 30 Tagen → Ernährungsberatung und Arzt binnen 72 Std.', fr: 'Perte de poids sur 30 jours → diététicienne et médecin sous 72 h' },
    plain: { en: 'Residents who lost at least the threshold in 30 days are flagged until a dietitian and doctor referral is documented.',
             de: 'Bewohner mit Gewichtsverlust ab Schwelle in 30 Tagen werden gemeldet, bis Ernährungsberatung und Arzt dokumentiert sind.',
             fr: 'Les résidents ayant perdu au moins le seuil en 30 jours sont signalés jusqu’à l’avis diététique et médical.' },
    param: { v: 5, unit: '%', op: '≥', dir: 'min' } },
  { id: 'op.family', layer: 'operator', version: '2.1', start: '2026-09-01', owner: 'Group QM',
    name: { en: 'Family dissatisfaction signal → facility director contacts family within', de: 'Unzufriedenheit von Angehörigen → Einrichtungsleitung meldet sich innerhalb', fr: 'Mécontentement de la famille → la direction contacte la famille sous' },
    plain: { en: 'Upset families, complaints or talk of moving go to the facility director, the same day.',
             de: 'Verärgerte Angehörige, Beschwerden oder Umzugsgedanken gehen am selben Tag an die Einrichtungsleitung.',
             fr: 'Familles mécontentes, plaintes ou projet de départ : transmis à la direction le jour même.' },
    param: { v: 24, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'op.fall_family', layer: 'operator', version: '2.1', start: '2026-09-01', owner: 'Group QM',
    name: { en: 'Family informed after any fall within', de: 'Angehörige nach jedem Sturz informiert innerhalb', fr: 'Famille informée après toute chute sous' },
    plain: { en: 'Adds to the core fall rule: the family is called within the limit, at any hour if the resident is on a blood thinner.',
             de: 'Ergänzt die Kernregel: Angehörige werden innerhalb der Frist informiert, unter Blutverdünner zu jeder Uhrzeit.',
             fr: 'Complète la règle socle : la famille est prévenue dans le délai, à toute heure sous anticoagulant.' },
    param: { v: 2, unit: 'h', op: '≤', dir: 'min' } },
  { id: 'op.reconcile', layer: 'operator', version: '2.1', start: '2026-09-01', owner: 'Group QM',
    name: { en: 'Admission orders reconciled with hospital discharge within', de: 'Verordnungen nach Krankenhausentlassung abgeglichen innerhalb', fr: 'Prescriptions rapprochées avec la sortie d’hôpital sous' },
    plain: { en: 'Facility orders must match the hospital discharge summary, or the difference must be clarified with the prescriber.',
             de: 'Hausinterne Verordnungen müssen zum Entlassbrief passen oder mit dem Arzt geklärt sein.',
             fr: 'Les prescriptions de l’établissement doivent correspondre au compte rendu de sortie, ou l’écart être clarifié.' },
    param: { v: 24, unit: 'h', op: '≤', dir: 'min' } },

  /* ── Facility ── */
  { id: 'fac.night', layer: 'facility', version: '1.4', start: '2026-08-15', owner: 'DON',
    name: { en: 'Night rounds on high fall-risk residents at least every', de: 'Nachtrunden bei hohem Sturzrisiko mindestens alle', fr: 'Rondes de nuit pour risque de chute élevé au moins toutes les' },
    plain: { en: 'Set by this facility after two night falls in September.', de: 'Von dieser Einrichtung nach zwei Nachtstürzen im September festgelegt.', fr: 'Fixé par l’établissement après deux chutes nocturnes en septembre.' },
    param: { v: 2, unit: 'h', op: '≤', dir: 'min' } }
];
