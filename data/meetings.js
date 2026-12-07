/* AI meeting: what voize hears when the morning meeting is recorded, and the tasks it extracts. Fictional.
   transcript: { t: seconds into the meeting, who: function, text, task: index of the task this line creates (optional) }
   tasks: what voize proposes after the meeting (who, what, due, linked brief item) — the leader confirms them.
   earlier: tasks from yesterday's meeting, already in the calendar. Dates are ISO (yyyy-mm-dd). */
window.DATA = window.DATA || {};

window.DATA.meetings = {
  us: {
    transcript: [
      { t: 4, who: 'nursing_lead', text: 'Morning everyone. Four urgent items, let’s start with 204.' },
      { t: 15, who: 'unit_lead', text: 'Felix got his metoprolol at a heart rate of 56 last night and was dizzy after. Nobody called.' },
      { t: 27, who: 'medical_lead', text: 'I’ll see him before twelve and look at the hold parameters on the order.', task: 0 },
      { t: 41, who: 'nursing_lead', text: 'Thanks. 210, Mr. Mbeki, the fall at 02:40. The mat was rolled up before he fell.' },
      { t: 55, who: 'unit_lead', text: 'I’ll put the mat back in his room and add it to the night checklist. I’ll also call his family by ten.', task: 1 },
      { t: 70, who: 'nursing_lead', text: 'Good. 201, the daughter is touring another home on Thursday.' },
      { t: 82, who: 'facility_director', text: 'I’ll call her today and offer a meeting before her tour.', task: 2 },
      { t: 96, who: 'dietitian', text: 'For 202, Mrs. Kowalski refuses the vanilla supplement. I can start a chocolate one tomorrow.', task: 3 },
      { t: 110, who: 'quality_lead', text: 'And 209: her needs have gone up in four areas. I’ll open a significant change assessment by Wednesday.', task: 4 },
      { t: 124, who: 'nursing_lead', text: 'Perfect. That’s everything for today, thank you.' }
    ],
    tasks: [
      { fn: 'medical_lead', text: 'See Felix Oyelaran and review the metoprolol hold parameters', room: '204', item: '204', due: '2026-10-25', time: '12:00' },
      { fn: 'unit_lead', text: 'Put the floor mat back for Thomas Mbeki, add it to the night checklist, call the family', room: '210', item: '210', due: '2026-10-25', time: '10:00' },
      { fn: 'facility_director', text: 'Call Louise Abernathy’s daughter and offer a meeting before her Thursday tour', room: '201', item: '201', due: '2026-10-25', time: '' },
      { fn: 'dietitian', text: 'Start a chocolate supplement trial for Helen Kowalski', room: '202', item: '202', due: '2026-10-26', time: '' },
      { fn: 'quality_lead', text: 'Open a significant change assessment (MDS) for Nadia Ivanova', room: '209', item: '209', due: '2026-10-28', time: '' }
    ],
    earlier: [
      { id: 'us-e1', fn: 'admin', text: 'Bed hold paperwork for Marta Delgado (hospital transfer)', room: '207', due: '2026-10-26', source: 'AI meeting 10/24' },
      { id: 'us-e2', fn: 'social_work', text: 'Confirm the family visit plan with the hospice RN for Karl Rasmussen', room: '206', due: '2026-10-27', source: 'AI meeting 10/24' },
      { id: 'us-e3', fn: 'nursing_lead', text: 'Update the care plan: looser compression stockings for Vera Santangelo', room: '205', due: '2026-10-24', source: 'AI meeting 10/23' }
    ]
  },
  de: {
    transcript: [
      { t: 5, who: 'nursing_lead', text: 'Guten Morgen. Wir starten mit Zimmer 104.' },
      { t: 16, who: 'unit_lead', text: 'Das Bisoprolol wurde bei Puls 54 gegeben. Der Hausarzt weiß es noch nicht.' },
      { t: 28, who: 'medical_lead', text: 'Ich schaue mir Herrn Hoffmann heute Vormittag an.', task: 0 },
      { t: 44, who: 'facility_director', text: 'Die Tochter von Frau Schäfer rufe ich heute noch an, wegen der Brille.', task: 1 },
      { t: 60, who: 'quality_lead', text: 'Für Frau Lange stelle ich bis Mittwoch den Höherstufungsantrag.', task: 2 }
    ],
    tasks: [
      { fn: 'medical_lead', text: 'Zimmer 104 ansehen, Haltegrenze der Verordnung prüfen', room: '104', item: 'de-104', due: '2026-10-25', time: '11:00' },
      { fn: 'facility_director', text: 'Tochter von Frau Schäfer anrufen (fehlende Brille)', room: '101', item: 'de-101', due: '2026-10-25', time: '' },
      { fn: 'quality_lead', text: 'Höherstufungsantrag für Frau Lange stellen', room: '202', item: 'de-202', due: '2026-10-28', time: '' }
    ],
    earlier: [
      { id: 'de-e1', fn: 'admin', text: 'Platzfreihaltung für Herrn Schulz klären', room: '201', due: '2026-10-26', source: 'KI-Besprechung 24.10.' }
    ]
  },
  fr: {
    transcript: [
      { t: 5, who: 'nursing_lead', text: 'Bonjour à tous. On commence par la chambre 12.' },
      { t: 18, who: 'unit_lead', text: 'Le café servi liquide alors qu’il est en eau gélifiée. Il a toussé.' },
      { t: 30, who: 'unit_lead', text: 'Je revois les consignes avec la cuisine ce matin.', task: 0 },
      { t: 46, who: 'medical_lead', text: 'Pour la 23, je passe la voir avant midi.', task: 1 },
      { t: 62, who: 'facility_director', text: 'J’appelle le fils de Madame Mercier aujourd’hui.', task: 2 }
    ],
    tasks: [
      { fn: 'unit_lead', text: 'Revoir les consignes de texture avec la cuisine (chambre 12)', room: '12', item: 'fr-12', due: '2026-10-25', time: '11:00' },
      { fn: 'medical_lead', text: 'Voir la résidente de la chambre 23 (signes d’infection)', room: '23', item: 'fr-23', due: '2026-10-25', time: '12:00' },
      { fn: 'facility_director', text: 'Appeler le fils de Madame Mercier', room: '16', item: 'fr-16', due: '2026-10-25', time: '' }
    ],
    earlier: [
      { id: 'fr-e1', fn: 'nursing_lead', text: 'Revoir le projet de soins de la chambre 24 (refus répétés)', room: '24', due: '2026-10-27', source: 'Réunion IA 24/10' }
    ]
  }
};
