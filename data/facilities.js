/* Fictional facilities. One per market. All names and data are invented. */
window.DATA = window.DATA || {};

window.DATA.facilities = [
  {
    id: 'us',
    name: 'Sample Care and Rehabilitation Center',
    kind: 'Skilled Nursing Facility',
    city: 'fictional',
    market: 'US',
    lang: 'en',
    locale: 'en-US',
    operator: { id: 'evergreen', name: 'Evergreen Senior Living' },
    ehr: 'CareChart EHR (mock)',
    units: ['Unit A', 'Unit B'],
    unitNames: ['Unit A – Subacute', 'Unit B – Long-Term Care'],
    date: '2026-10-25',
    user: { name: 'Dana Whitman', fn: 'nursing_lead' },
    meeting: '08:30',
    loadedAt: '07:02',
    generatedAt: '07:10',
    lastReceived: '04:00',
    marketPack: {
      name: 'United States',
      version: 'US 2026.10',
      careLevel: 'MDS 3.0 / PDPM',
      inspection: 'CMS survey (F-tags)',
      standards: 'CMS Requirements of Participation, state rules',
      documentation: 'Progress notes, MAR, flow sheets',
      hosting: 'US hosting (HIPAA BAA)'
    }
  },
  {
    id: 'de',
    name: 'Haus am Lindenpark',
    kind: 'Pflegeheim',
    city: 'Kassel',
    market: 'DE',
    lang: 'de',
    locale: 'de-DE',
    operator: { id: 'lindenhof', name: 'Lindenhof Gruppe' },
    ehr: 'PflegeDok (Mock)',
    units: ['WB 1', 'WB 2'],
    date: '2026-10-25',
    user: { name: 'Sabine Krüger', fn: 'nursing_lead' },
    meeting: '09:00',
    loadedAt: '07:03',
    generatedAt: '07:11',
    lastReceived: '04:00',
    marketPack: {
      name: 'Deutschland',
      version: 'DE 2026.09',
      careLevel: 'Pflegegrad (NBA, SGB XI)',
      inspection: 'MD-Qualitätsprüfung (QPR)',
      standards: 'DNQP-Expertenstandards',
      documentation: 'SIS / Strukturmodell',
      hosting: 'EU-Hosting (DSGVO)'
    }
  },
  {
    id: 'fr',
    name: 'EHPAD Les Tilleuls',
    kind: 'EHPAD',
    city: 'Tours',
    market: 'FR',
    lang: 'fr',
    locale: 'fr-FR',
    operator: { id: 'azur', name: 'Résidences Azur' },
    ehr: 'SoinsPlus (maquette)',
    units: ['Unité A', 'Unité B'],
    date: '2026-10-25',
    user: { name: 'Claire Moreau', fn: 'nursing_lead' },
    meeting: '09:15',
    loadedAt: '07:03',
    generatedAt: '07:12',
    lastReceived: '04:00',
    marketPack: {
      name: 'France',
      version: 'FR 2026.10',
      careLevel: 'GIR (AGGIR) / PATHOS',
      inspection: 'HAS / ARS',
      standards: 'Recommandations HAS',
      documentation: 'Transmissions ciblées (DAR)',
      hosting: 'Hébergement HDS'
    }
  }
];
