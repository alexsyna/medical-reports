/* Generic functions, and the local titles each market maps to them.
   Items are routed by function, so the same rule works in every market. */
window.DATA = window.DATA || {};

window.DATA.functions = [
  'nursing_lead', 'unit_lead', 'medical_lead', 'quality_lead', 'facility_director',
  'group_management', 'care_staff', 'dietitian', 'therapy', 'social_work', 'admin'
];

/* Functions an item can be assigned to in the brief and meeting view */
window.DATA.assignable = [
  'unit_lead', 'nursing_lead', 'medical_lead', 'quality_lead', 'facility_director',
  'dietitian', 'therapy', 'social_work', 'admin'
];

window.DATA.roleTitles = {
  US: {
    nursing_lead:      { short: 'DON', long: 'Director of Nursing (DON)' },
    unit_lead:         { short: 'Unit Manager', long: 'Unit Manager / Charge Nurse' },
    medical_lead:      { short: 'Physician', long: 'Medical Director / attending physician' },
    quality_lead:      { short: 'MDS / QA', long: 'MDS Coordinator / QA Nurse' },
    facility_director: { short: 'Administrator', long: 'Administrator (NHA)' },
    group_management:  { short: 'Regional Ops', long: 'Regional Operations' },
    care_staff:        { short: 'CNA / LPN', long: 'CNA / LPN / RN' },
    dietitian:         { short: 'Dietitian', long: 'Registered Dietitian' },
    therapy:           { short: 'Therapy', long: 'Therapy (PT / OT / SLP)' },
    social_work:       { short: 'Social Services', long: 'Social Services' },
    admin:             { short: 'Business Office', long: 'Business Office / Admissions' }
  },
  DE: {
    nursing_lead:      { short: 'PDL', long: 'Pflegedienstleitung (PDL)' },
    unit_lead:         { short: 'WBL', long: 'Wohnbereichsleitung (WBL)' },
    medical_lead:      { short: 'Hausarzt', long: 'Hausarzt / ärztliche Versorgung' },
    quality_lead:      { short: 'QMB', long: 'Qualitätsmanagementbeauftragte (QMB)' },
    facility_director: { short: 'Einrichtungsleitung', long: 'Einrichtungsleitung (Heimleitung)' },
    group_management:  { short: 'Geschäftsführung', long: 'Geschäftsführung / zentrales QM' },
    care_staff:        { short: 'Pflegekraft', long: 'Pflegefachkraft / Pflegehilfskraft' },
    dietitian:         { short: 'Ernährung', long: 'Ernährungsberatung' },
    therapy:           { short: 'Therapie', long: 'Therapie (Physio / Ergo / Logo)' },
    social_work:       { short: 'Sozialdienst', long: 'Sozialer Dienst / Betreuung' },
    admin:             { short: 'Verwaltung', long: 'Verwaltung / Heimaufnahme' }
  },
  FR: {
    nursing_lead:      { short: 'IDEC', long: 'Infirmière coordinatrice (IDEC)' },
    unit_lead:         { short: 'IDE référente', long: 'IDE référente d’unité' },
    medical_lead:      { short: 'Médecin co', long: 'Médecin coordonnateur / médecin traitant' },
    quality_lead:      { short: 'Qualité', long: 'Responsable qualité' },
    facility_director: { short: 'Direction', long: 'Directeur / Directrice d’établissement' },
    group_management:  { short: 'Direction groupe', long: 'Direction du groupe / qualité centrale' },
    care_staff:        { short: 'AS / IDE', long: 'Aide-soignant(e) / IDE' },
    dietitian:         { short: 'Diététicienne', long: 'Diététicien(ne)' },
    therapy:           { short: 'Rééducation', long: 'Kiné / ergothérapeute / orthophoniste' },
    social_work:       { short: 'Psychologue', long: 'Psychologue / animation' },
    admin:             { short: 'Admissions', long: 'Accueil / admissions' }
  }
};

/* People in each home, by function. Fictional. Items are sent to a person by email. */
window.DATA.people = {
  us: { domain: 'samplecare.example',
    unit_lead: 'Marcus Reid', nursing_lead: 'Dana Whitman', medical_lead: 'Dr. Brooks', quality_lead: 'Renee Holloway',
    facility_director: 'Michael Tran', dietitian: 'Priya Nair', therapy: 'Jordan Ellis', social_work: 'Carla Mendes', admin: 'Steven Park' },
  de: { domain: 'haus-lindenpark.example',
    unit_lead: 'Jana Wolf', nursing_lead: 'Sabine Krüger', medical_lead: 'Dr. Thomas Berger', quality_lead: 'Petra Hahn',
    facility_director: 'Frank Meier', dietitian: 'Lena Vogt', therapy: 'Moritz Klein', social_work: 'Aylin Demir', admin: 'Kerstin Roth' },
  fr: { domain: 'ehpad-tilleuls.example',
    unit_lead: 'Isabelle Faure', nursing_lead: 'Claire Moreau', medical_lead: 'Dr Laurent Masson', quality_lead: 'Céline Roux',
    facility_director: 'Olivier Blanc', dietitian: 'Manon Leroy', therapy: 'Hugo Lefèvre', social_work: 'Sarah Benali', admin: 'Nadia Chevalier' }
};
