/* Resident history for the "Resident history and trends" template. Fictional.
   Numeric trends (weight, intake, falls, refusals, care-level gap, family signals) are generated
   deterministically from data/residents.js by the mocked agent. This file adds:
   - care: the current care level and since when
   - events: earlier entries, each with what the EHR form recorded (label) and, where voize captured it,
     what the nurse actually said. Source notes from the last 24 h (data/notes.js) are added automatically. */
window.DATA = window.DATA || {};

window.DATA.history = {
  us: {
    featured: '201',
    care: { label: 'last MDS', fallback: 'Quarterly MDS 08/2026' },
    residents: {
      '201': { care: 'Quarterly MDS 07/2026', events: [
        { date: '2026-08-14', sys: 'ehr', kind: 'Care conference', label: 'Family attended. No concerns.' },
        { date: '2026-09-30', sys: 'voize', kind: 'Voice capture', label: 'Family contacted',
          text: 'Daughter asked again why her mom is still in bed at ten. Said she pays for “more than this”. Seemed tired more than angry.' },
        { date: '2026-10-12', sys: 'voize', kind: 'Voice capture', label: 'Family visit',
          text: 'Daughter found the call light out of reach again. She took a photo. Asked who she should talk to.' }
      ] },
      '209': { care: 'Quarterly MDS 07/2026 · PDPM nursing: reduced physical function', events: [
        { date: '2026-07-22', sys: 'ehr', kind: 'MDS', label: 'ADL self-performance: limited assistance' }
      ] },
      '210': { care: 'Admission MDS 06/2026', events: [
        { date: '2026-06-11', sys: 'ehr', kind: 'Fall risk', label: 'Morse 55 (high). Floor mat, bed low.' },
        { date: '2026-08-03', sys: 'ehr', kind: 'Incident Note – Fall', label: 'Found sitting next to bed. No injury.' },
        { date: '2026-08-03', sys: 'voize', kind: 'Voice capture', label: 'Fall, no injury',
          text: 'He says he wanted the bathroom and didn’t want to ring. Third night this week he tried to get up alone around two.' },
        { date: '2026-09-19', sys: 'voize', kind: 'Voice capture', label: '— (not in EHR)',
          text: 'Mat was rolled up again when I came in, housekeeping moves it in the evening.' }
      ] },
      '102': { care: 'Quarterly MDS 09/2026', events: [
        { date: '2026-09-02', sys: 'ehr', kind: 'Weight', label: '61.4 kg' },
        { date: '2026-10-08', sys: 'voize', kind: 'Voice capture', label: 'Meal intake 50 %',
          text: 'She says the dentures hurt on the left, so she leaves the meat. Ate the soup and dessert.' },
        { date: '2026-10-20', sys: 'ehr', kind: 'Weight', label: '59.5 kg' }
      ] },
      '202': { care: 'Quarterly MDS 08/2026', events: [
        { date: '2026-09-15', sys: 'ehr', kind: 'Dietitian note', label: 'Supplement BID started.' },
        { date: '2026-10-10', sys: 'voize', kind: 'Voice capture', label: 'Supplement refused',
          text: 'Won’t take the vanilla one, says it tastes like medicine. Would try chocolate.' }
      ] }
    }
  },
  de: {
    featured: '202',
    care: { label: 'Pflegegrad', fallback: 'Pflegegrad 3 seit 01/2026' },
    residents: {
      '202': { care: 'Pflegegrad 3 seit 03/2025', events: [
        { date: '2026-05-20', sys: 'ehr', kind: 'SIS', label: 'Mobilität: geringe Beeinträchtigung' },
        { date: '2026-09-29', sys: 'voize', kind: 'Sprachdokumentation', label: 'Transfer mit Unterstützung',
          text: 'Braucht jetzt zwei Leute beim Aufstehen, steht nicht mehr allein auf die Beine.' },
        { date: '2026-10-14', sys: 'voize', kind: 'Sprachdokumentation', label: '— (nicht im PDV)',
          text: 'Weiß beim Waschen nicht mehr, was als Nächstes kommt, muss jeden Schritt gezeigt bekommen.' }
      ] },
      '101': { care: 'Pflegegrad 4 seit 11/2025', events: [
        { date: '2026-09-12', sys: 'ehr', kind: 'Angehörigenkontakt', label: 'Tochter informiert.' },
        { date: '2026-10-18', sys: 'voize', kind: 'Sprachdokumentation', label: 'Angehörige informiert',
          text: 'Tochter war verärgert, dass die Brille seit einer Woche fehlt. Will mit der PDL sprechen.' }
      ] }
    }
  },
  fr: {
    featured: '22',
    care: { label: 'GIR', fallback: 'GIR 4 depuis 01/2026' },
    residents: {
      '22': { care: 'GIR 3 depuis 03/2026', events: [
        { date: '2026-03-18', sys: 'ehr', kind: 'Évaluation AGGIR', label: 'GIR 3' },
        { date: '2026-09-30', sys: 'voize', kind: 'Dictée voize', label: 'Transfert aidé',
          text: 'Il faut maintenant deux personnes pour le lever, elle ne pousse plus sur les jambes.' },
        { date: '2026-10-16', sys: 'voize', kind: 'Dictée voize', label: '— (absent du DPI)',
          text: 'Ne sait plus où est sa chambre en sortant de la salle à manger.' }
      ] },
      '16': { care: 'GIR 2 depuis 10/2025', events: [
        { date: '2026-09-05', sys: 'ehr', kind: 'Contact famille', label: 'Fils informé.' },
        { date: '2026-10-19', sys: 'voize', kind: 'Dictée voize', label: 'Famille informée',
          text: 'Le fils était très mécontent, sa mère avait encore la même tenue que la veille. Demande un rendez-vous.' }
      ] }
    }
  }
};
