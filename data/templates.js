/* Report templates by layer. A leader never writes a report from scratch: they start from a template
   and change its dimensions (time window, unit, sections, residents, stricter thresholds, schedule, recipients).
   Free-text questions come later, because they are harder to keep reliable.

   kind:   brief   = a variation of the daily brief (e.g. 48 h on Mondays)
           history = one resident's history and trends
           list    = residents matching a condition
   cond / strict:  threshold and which direction counts as stricter ('down' = lower value flags more,
                   'up' = higher value flags more). Thresholds can only be made stricter, never looser. */
window.DATA = window.DATA || {};

window.DATA.briefSections = ['changes', 'urgent', 'contradictions', 'followups', 'revenue', 'inspection'];
window.DATA.changeSections = ['admissions', 'discharges', 'transfers', 'falls'];
window.DATA.historySections = ['weight', 'intake', 'falls', 'refusals', 'care', 'family', 'events'];

window.DATA.templates = [
  { id: 't-core-brief', layer: 'core', kind: 'brief',
    name: { en: 'Daily brief (24 h report)', de: 'Tagesbericht (24-Stunden-Bericht)', fr: 'Transmissions 24 h' },
    desc: { en: 'The morning brief. Change the window (e.g. 48 h for Mondays), units, sections or recipients.',
            de: 'Der Morgenbericht. Zeitraum (z. B. 48 Std. für Montage), Wohnbereiche, Abschnitte oder Empfänger anpassen.',
            fr: 'Le point du matin. Changez la fenêtre (ex. 72 h le lundi), les unités, les sections ou les destinataires.' },
    def: { win: 24, winUnit: 'h', winOptions: [24, 48, 72], schedule: 'daily', recipients: ['nursing_lead'] } },

  { id: 't-core-changes', layer: 'core', kind: 'changes',
    name: { en: 'Changes since yesterday', de: 'Änderungen seit gestern', fr: 'Changements depuis hier' },
    desc: { en: 'Admissions, discharges, transfers and falls. Change the window (e.g. 72 h on Mondays) or the units.',
            de: 'Aufnahmen, Entlassungen, Verlegungen und Stürze. Zeitraum (z. B. 72 Std. am Montag) oder Wohnbereiche anpassen.',
            fr: 'Entrées, sorties, transferts et chutes. Changez la fenêtre (ex. 72 h le lundi) ou les unités.' },
    def: { win: 24, winUnit: 'h', winOptions: [24, 48, 72], schedule: 'daily', recipients: ['nursing_lead'] } },

  { id: 't-core-history', layer: 'core', kind: 'history',
    name: { en: 'Resident history and trends', de: 'Verlauf und Trends einer Bewohnerin / eines Bewohners', fr: 'Historique et tendances d’un résident' },
    desc: { en: 'Weight, intake, falls, refusals, care level and family over time, with what nurses said in their own words.',
            de: 'Gewicht, Essen, Stürze, Ablehnungen, Pflegegrad und Angehörige im Verlauf, mit den Worten der Pflegekräfte.',
            fr: 'Poids, apports, chutes, refus, dépendance et famille dans le temps, avec les mots des soignants.' },
    def: { win: 90, winUnit: 'days', winOptions: [30, 90, 180], schedule: 'demand', recipients: ['nursing_lead'] } },

  { id: 't-core-intake', layer: 'core', kind: 'list', intent: 'intake',
    name: { en: 'Low meal intake', de: 'Geringe Nahrungsaufnahme', fr: 'Apports alimentaires faibles' },
    desc: { en: 'Residents who ate less than half their meals two days in a row',
            de: 'Bewohner, die zwei Tage hintereinander weniger als die Hälfte gegessen haben',
            fr: 'Résidents ayant mangé moins de la moitié de leurs repas deux jours de suite' },
    def: { cond: 50, strict: 'up', win: 2, winUnit: 'consec', schedule: 'daily', recipients: ['nursing_lead'] } },
  { id: 't-core-week', layer: 'core', kind: 'list', intent: 'appts',
    name: { en: 'The week ahead', de: 'Die Woche im Blick', fr: 'La semaine à venir' },
    desc: { en: 'Appointments, labs and transport in the next 7 days',
            de: 'Termine, Labor und Transporte in den nächsten 7 Tagen',
            fr: 'Rendez-vous, bilans et transports des 7 prochains jours' },
    def: { win: 7, winUnit: 'next', schedule: 'mondays', recipients: ['nursing_lead'] } },

  { id: 't-us-care', layer: 'market', market: 'US', kind: 'list', intent: 'care_level',
    name: { en: 'MDS significant-change candidates' },
    desc: { en: 'Residents whose needs exceed their last assessment in at least 2 areas' },
    def: { cond: 2, strict: 'down', win: 28, winUnit: 'days', schedule: 'mondays', recipients: ['nursing_lead', 'quality_lead'] } },
  { id: 't-de-care', layer: 'market', market: 'DE', kind: 'list', intent: 'care_level',
    name: { de: 'Kandidaten für Höherstufung (Pflegegrad)' },
    desc: { de: 'Bewohner, deren Bedarf in mindestens 2 Modulen über dem Pflegegrad liegt' },
    def: { cond: 2, strict: 'down', win: 28, winUnit: 'days', schedule: 'mondays', recipients: ['nursing_lead', 'quality_lead'] } },
  { id: 't-fr-care', layer: 'market', market: 'FR', kind: 'list', intent: 'care_level',
    name: { fr: 'Résidents dont la dépendance semble sous-évaluée (GIR)' },
    desc: { fr: 'Résidents dont la dépendance dépasse le GIR actuel sur au moins 2 variables AGGIR' },
    def: { cond: 2, strict: 'down', win: 28, winUnit: 'days', schedule: 'mondays', recipients: ['nursing_lead', 'medical_lead'] } },

  { id: 't-op-family', layer: 'operator', kind: 'list', intent: 'family',
    name: { en: 'Families at risk', de: 'Angehörige mit Unzufriedenheit', fr: 'Familles à risque' },
    desc: { en: 'Families with dissatisfaction signals in the last 14 days',
            de: 'Angehörige mit Unzufriedenheit in den letzten 14 Tagen',
            fr: 'Familles avec des signes de mécontentement ces 14 derniers jours' },
    def: { cond: 1, min: 1, strict: 'down', win: 14, winUnit: 'days', schedule: 'daily', recipients: ['nursing_lead', 'facility_director'] } },
  { id: 't-op-weight', layer: 'operator', kind: 'list', intent: 'weight',
    name: { en: 'Weight watch', de: 'Gewichtsbeobachtung', fr: 'Surveillance du poids' },
    desc: { en: 'Residents who lost at least 3% weight in 30 days',
            de: 'Bewohner mit mindestens 3 % Gewichtsverlust in 30 Tagen',
            fr: 'Résidents ayant perdu au moins 3 % de poids en 30 jours' },
    def: { cond: 3, min: 0.5, strict: 'down', win: 30, winUnit: 'days', schedule: 'mondays', recipients: ['nursing_lead', 'dietitian'] } },

  { id: 't-fac-falls', layer: 'facility', kind: 'list', intent: 'falls',
    name: { en: 'Recent falls', de: 'Stürze der letzten Woche', fr: 'Chutes récentes' },
    desc: { en: 'Residents with at least one fall in the last 7 days',
            de: 'Bewohner mit mindestens einem Sturz in den letzten 7 Tagen',
            fr: 'Résidents avec au moins une chute ces 7 derniers jours' },
    def: { cond: 1, min: 1, strict: 'down', win: 7, winUnit: 'days', schedule: 'daily', recipients: ['nursing_lead'] } },
  { id: 't-fac-refused', layer: 'facility', kind: 'list', intent: 'refused',
    name: { en: 'Repeated refusals', de: 'Wiederholte Ablehnung', fr: 'Refus répétés' },
    desc: { en: 'Residents who refused care at least 3 times in the last 7 days',
            de: 'Bewohner, die in den letzten 7 Tagen mindestens 3 mal Pflege verweigert haben',
            fr: 'Résidents ayant refusé des soins au moins 3 fois ces 7 derniers jours' },
    def: { cond: 3, min: 1, strict: 'down', win: 7, winUnit: 'days', schedule: 'daily', recipients: ['nursing_lead'] } }
];
