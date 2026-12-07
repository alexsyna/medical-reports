/* Fictional residents. The numbers feed the report builder's preview.
   intake: meal intake % for [2 days ago, yesterday, today so far]
   weight30: weight change % over 30 days
   falls7 / refusals7: counts over the last 7 days
   needAreas: assessment areas where documented needs exceed the current care level
   family: family dissatisfaction signals in the last 14 days
   appts: upcoming appointments, `in` = days from today
   status: 'away' = in hospital or discharged (excluded from reports) */
window.DATA = window.DATA || {};

window.DATA.residents = {
  us: [
    { room: '101', name: 'James Okafor',          unit: 'Unit A', intake: [100, 90, 100], weight30: 0.4,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '102', name: 'Patricia Brennan',      unit: 'Unit A', intake: [70, 65, 70],  weight30: -3.1, falls7: 0, refusals7: 0, needAreas: 1, family: 0, appts: [] },
    { room: '103', name: 'Doris Whitfield',       unit: 'Unit A', intake: [90, 90, 0],   weight30: 0,    falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 10, label: 'Orthopedics follow-up (discharged home)' }], status: 'away' },
    { room: '104', name: 'Robert Lindqvist',      unit: 'Unit A', intake: [60, 70, 75],  weight30: 0,    falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 1, label: 'Lab: BMP (AM)' }, { in: 5, label: 'Cardiology consult, Dr. Haskins (transport not documented)' }], note: 'new' },
    { room: '105', name: 'Alicia Moreno-Diaz',    unit: 'Unit A', intake: [75, 70, 70],  weight30: -0.8, falls7: 0, refusals7: 0, needAreas: 0, family: 3, appts: [] },
    { room: '106', name: 'Samir Haddad',          unit: 'Unit A', intake: [60, 55, 60],  weight30: 0,    falls7: 0, refusals7: 0, needAreas: 1, family: 0, appts: [{ in: 10, label: 'Orthopedics follow-up' }], note: 'new' },
    { room: '107', name: 'Thanh Pham',            unit: 'Unit A', intake: [80, 70, 75],  weight30: -0.9, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '108', name: 'Gina Castellano',       unit: 'Unit A', intake: [50, 45, 40],  weight30: 0,    falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 2, label: 'Lab: CBC and BMP' }], note: 'new' },
    { room: '201', name: 'Louise Abernathy',      unit: 'Unit B', intake: [70, 75, 50],  weight30: -1.5, falls7: 0, refusals7: 0, needAreas: 0, family: 2, appts: [] },
    { room: '202', name: 'Helen Kowalski',        unit: 'Unit B', intake: [50, 50, 40],  weight30: -5.6, falls7: 0, refusals7: 2, needAreas: 1, family: 0, appts: [] },
    { room: '203', name: 'Evelyn Nguyen-Baptiste', unit: 'Unit B', intake: [80, 85, 80], weight30: -0.4, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 2, label: 'Podiatry follow-up' }] },
    { room: '204', name: 'Felix Oyelaran',        unit: 'Unit B', intake: [75, 80, 70],  weight30: 0.5,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 3, label: 'Salon (requested by daughter)' }, { in: 4, label: 'Cardiology 10:00 (transport arranged)' }] },
    { room: '205', name: 'Vera Santangelo',       unit: 'Unit B', intake: [60, 55, 60],  weight30: -3.4, falls7: 0, refusals7: 4, needAreas: 1, family: 0, appts: [] },
    { room: '206', name: 'Karl Rasmussen',        unit: 'Unit B', intake: [20, 15, 10],  weight30: -2.0, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [], note: 'hospice' },
    { room: '207', name: 'Marta Delgado',         unit: 'Unit B', intake: [70, 60, 0],   weight30: -0.7, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [], status: 'away' },
    { room: '208', name: 'Bernard Fitzgerald',    unit: 'Unit B', intake: [65, 70, 70],  weight30: -1.9, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '209', name: 'Nadia Ivanova',         unit: 'Unit B', intake: [60, 55, 50],  weight30: -2.1, falls7: 0, refusals7: 0, needAreas: 4, family: 0, appts: [] },
    { room: '210', name: 'Thomas Mbeki',          unit: 'Unit B', intake: [75, 70, 60],  weight30: -0.6, falls7: 1, refusals7: 0, needAreas: 1, family: 0, appts: [] },
    { room: '211', name: 'Olive Chen-Whitaker',   unit: 'Unit B', intake: [70, 60, 65],  weight30: -1.3, falls7: 0, refusals7: 3, needAreas: 1, family: 0, appts: [] },
    { room: '212', name: 'Anna Sorensen',         unit: 'Unit B', intake: [70, 25, 20],  weight30: -1.8, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] }
  ],

  de: [
    { room: '101', name: 'Ingrid Schäfer',   unit: 'WB 1', intake: [50, 60, 55], weight30: -1.4, falls7: 0, refusals7: 0, needAreas: 0, family: 2, appts: [] },
    { room: '102', name: 'Werner Braun',     unit: 'WB 1', intake: [70, 65, 60], weight30: -3.2, falls7: 0, refusals7: 1, needAreas: 1, family: 0, appts: [{ in: 3, label: 'Zahnarzt (Hausbesuch)' }] },
    { room: '103', name: 'Hildegard Vogel',  unit: 'WB 1', intake: [80, 85, 80], weight30: 0.4,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [], note: 'new' },
    { room: '104', name: 'Klaus Hoffmann',   unit: 'WB 1', intake: [75, 80, 75], weight30: 0.2,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 2, label: 'Kardiologie 10:00 (Fahrdienst gebucht)' }] },
    { room: '105', name: 'Erika Neumann',    unit: 'WB 1', intake: [45, 40, 45], weight30: -6.1, falls7: 0, refusals7: 2, needAreas: 1, family: 0, appts: [] },
    { room: '106', name: 'Gerda Wolf',       unit: 'WB 1', intake: [85, 90, 85], weight30: 0.6,  falls7: 1, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '201', name: 'Helmut Schulz',    unit: 'WB 2', intake: [60, 50, 0],  weight30: -0.8, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [], status: 'away' },
    { room: '202', name: 'Ursula Lange',     unit: 'WB 2', intake: [60, 55, 50], weight30: -2.0, falls7: 0, refusals7: 0, needAreas: 3, family: 0, appts: [] },
    { room: '203', name: 'Margarete Koch',   unit: 'WB 2', intake: [75, 70, 65], weight30: -0.5, falls7: 1, refusals7: 0, needAreas: 1, family: 0, appts: [] },
    { room: '204', name: 'Heinz Richter',    unit: 'WB 2', intake: [80, 75, 80], weight30: -1.1, falls7: 0, refusals7: 3, needAreas: 0, family: 0, appts: [{ in: 5, label: 'Labor: Blutbild' }] },
    { room: '205', name: 'Elfriede Wagner',  unit: 'WB 2', intake: [70, 65, 70], weight30: -0.9, falls7: 0, refusals7: 0, needAreas: 2, family: 1, appts: [] },
    { room: '206', name: 'Günter Becker',    unit: 'WB 2', intake: [65, 60, 55], weight30: -2.6, falls7: 0, refusals7: 0, needAreas: 1, family: 0, appts: [{ in: 6, label: 'Wundsprechstunde (Transport offen)' }] }
  ],

  fr: [
    { room: '11', name: 'Odette Lefèvre',    unit: 'Unité A', intake: [85, 80, 85], weight30: 0.3,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '12', name: 'Marcel Dubois',     unit: 'Unité A', intake: [70, 65, 70], weight30: -1.2, falls7: 0, refusals7: 1, needAreas: 0, family: 0, appts: [{ in: 4, label: 'Bilan orthophonique' }] },
    { room: '13', name: 'Simone Girard',     unit: 'Unité A', intake: [80, 85, 80], weight30: 0,    falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [], note: 'new' },
    { room: '14', name: 'Lucienne Roux',     unit: 'Unité A', intake: [45, 40, 45], weight30: -5.8, falls7: 0, refusals7: 2, needAreas: 1, family: 0, appts: [{ in: 2, label: 'Dentiste (sur place)' }] },
    { room: '15', name: 'Henri Fontaine',    unit: 'Unité A', intake: [75, 70, 75], weight30: -0.4, falls7: 1, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '16', name: 'Paulette Mercier',  unit: 'Unité A', intake: [60, 55, 60], weight30: -1.0, falls7: 0, refusals7: 0, needAreas: 0, family: 2, appts: [] },
    { room: '21', name: 'Germaine Laurent',  unit: 'Unité B', intake: [80, 80, 75], weight30: -0.2, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] },
    { room: '22', name: 'Raymonde Petit',    unit: 'Unité B', intake: [60, 50, 55], weight30: -2.2, falls7: 0, refusals7: 0, needAreas: 4, family: 0, appts: [] },
    { room: '23', name: 'Yvonne Garnier',    unit: 'Unité B', intake: [70, 25, 20], weight30: -1.5, falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [{ in: 1, label: 'Bilan sanguin (prévu)' }] },
    { room: '24', name: 'René Chevalier',    unit: 'Unité B', intake: [60, 60, 55], weight30: -3.6, falls7: 0, refusals7: 1, needAreas: 1, family: 0, appts: [] },
    { room: '25', name: 'Albert Morel',      unit: 'Unité B', intake: [75, 70, 70], weight30: -0.8, falls7: 1, refusals7: 2, needAreas: 2, family: 0, appts: [{ in: 6, label: 'Consultation gériatrique (transport à réserver)' }] },
    { room: '26', name: 'Suzanne Blanc',     unit: 'Unité B', intake: [90, 85, 90], weight30: 0.5,  falls7: 0, refusals7: 0, needAreas: 0, family: 0, appts: [] }
  ]
};
