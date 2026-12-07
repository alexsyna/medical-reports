/* Source notes. sys: 'ehr' = entry in the EHR, 'voize' = what the nurse said into voize
   (including the structured detail that never reaches the EHR form).
   US EHR notes are taken from the fictional sample 24 Hour Report (10/24/2026 07:00 – 10/25/2026 07:00).
   voize captures are fictional additions. */
window.DATA = window.DATA || {};

window.DATA.notes = [
  /* ───────────── US · Sample Care and Rehabilitation Center ───────────── */

  /* 204 Oyelaran, Felix – metoprolol below hold limit */
  { id: 'us-204-1', room: '204', time: '10/24/2026 09:10', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'eMAR – Administration Note',
    text: 'Metoprolol tartrate 25 mg PO given. BP 112/70 HR 64. Order parameters: hold for SBP less than 100 or HR less than 60.' },
  { id: 'us-204-2', room: '204', time: '10/24/2026 21:10', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'eMAR – Administration Note',
    text: 'Metoprolol tartrate 25 mg PO given. BP 108/64 HR 56.', highlight: 'HR 56' },
  { id: 'us-204-3', room: '204', time: '10/24/2026 21:25', author: 'Grace Adeyemi, LPN', sys: 'voize', kind: 'Voice capture',
    text: '"Felix was a bit dizzy when I helped him to bed, sat with him a minute, he said he was fine after."',
    tags: ['symptom: dizziness', 'after medication'] },

  /* 212 Sorensen, Anna – possible infection / dehydration */
  { id: 'us-212-1', room: '212', time: '10/24/2026 13:15', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resident more sleepy than usual today, difficult to keep awake for meals. Ate 25% breakfast and 25% lunch. Fluids encouraged, took approx 300 mL. T 99.9 axillary. Urine dark amber. Intake has been poor for 3 meals in a row per CNA report.' },
  { id: 'us-212-2', room: '212', time: '10/24/2026 12:40', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"She\'s not herself today. Barely touched anything since breakfast, and she usually loves her lunch."',
    tags: ['firsthand: CNA', 'change from baseline'] },
  { id: 'us-212-3', room: '212', time: '10/24/2026 19:00', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Ate 20% dinner. Resting in bed. Encouraged fluids.' },
  { id: 'us-212-4', room: '212', time: '10/25/2026 03:30', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resident sleeping, arousable to voice. Incontinent of small amount dark urine. Peri care given.' },

  /* 210 Mbeki, Thomas – unwitnessed fall on apixaban */
  { id: 'us-210-1', room: '210', time: '10/25/2026 02:50', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Incident Note – Fall',
    text: 'At 0240 resident found sitting on floor beside bed, unwitnessed. Bed in low position, floor mat not in place. Resident states he was going to the bathroom. Denies hitting head, unable to reliably confirm due to cognitive status. No visible injury, ROM all extremities at baseline. VS BP 136/80 HR 78 irregular RR 18 SpO2 97% RA. Assisted back to bed with assist x2. Neuro checks initiated per protocol.' },
  { id: 'us-210-2', room: '210', time: '10/25/2026 02:55', author: 'Grace Adeyemi, LPN', sys: 'voize', kind: 'Voice capture',
    text: '"Last checked him at midnight. Found him at 2:40. The floor mat was rolled up in the corner. He says he didn\'t hit his head, but I\'m not sure. He\'s on apixaban."',
    tags: ['time on floor: up to 2 h 40 min', 'doubt: head strike', 'environment: mat'] },
  { id: 'us-210-3', room: '210', time: '10/25/2026 03:10', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Nursing Note – Notification',
    text: 'On-call MD Dr. Brooks (fictional) notified of unwitnessed fall, resident on apixaban. Order: continue neuro checks per protocol, monitor for change in condition. Family to be notified in AM.' },
  { id: 'us-210-4', room: '210', time: '10/25/2026 03:50', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Neuro Check',
    text: 'PERRLA. A&O to person. Grasps equal. Resting in bed.' },

  /* 107 Pham, Thanh – thin coffee on thickened-liquid diet */
  { id: 'us-107-1', room: '107', time: '10/24/2026 13:30', author: 'Lena Okoye, SLP', sys: 'ehr', kind: 'Speech Therapy Note',
    text: 'Dysphagia treatment session. Resident on mechanical soft diet with nectar thick liquids. Tolerated nectar thick via cup with chin tuck, no overt s/s aspiration. Continue current diet.' },
  { id: 'us-107-2', room: '107', time: '10/24/2026 18:50', author: 'Marisol Vega, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'CNA reported resident coughing during dinner. Noted thin coffee on tray, removed. Diet slip reviewed and correct. Lungs clear, SpO2 96% RA, afebrile. No further coughing. Will monitor.' },
  { id: 'us-107-3', room: '107', time: '10/24/2026 18:40', author: 'Jamal Reed, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Coffee came up on the tray from the kitchen cart, not from us. He drank about half before he started coughing."',
    tags: ['cause: kitchen cart', 'amount: ~half cup'] },

  /* 208 Fitzgerald, Bernard – IV contradiction */
  { id: 'us-208-1', room: '208', time: '10/24/2026 10:15', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Orders – Discontinued',
    text: 'D/C IV fluids NS. D/C peripheral IV L forearm. Encourage oral fluids 1500 mL/day.' },
  { id: 'us-208-2', room: '208', time: '10/24/2026 11:00', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Peripheral IV L forearm removed per order, catheter intact, site without redness. Resident drinking well, approx 600 mL this AM.' },
  { id: 'us-208-3', room: '208', time: '10/24/2026 20:30', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resident alert, confused at baseline. IV site L forearm intact, no s/s infiltration, NS infusing at 75 mL/hr. Tolerating oral fluids. Tremors at baseline. Will continue to monitor.' },

  /* 106 Haddad, Samir – skin check deferred, weight-bearing order conflict */
  { id: 'us-106-1', room: '106', time: '10/24/2026 21:15', author: 'Dwayne Pruitt, RN', sys: 'ehr', kind: 'Nursing Note – Admission',
    text: 'Resident admitted at 2105 from Riverside General Hospital (fictional) s/p L hip ORIF on 10/21. Per hospital records Stage 2 pressure injury noted to sacrum, to be assessed. Resident fatigued from transport and requested to rest. Admission skin assessment deferred, to be completed by day shift. Fall risk UDA completed, high risk.' },
  { id: 'us-106-2', room: '106', time: '10/24/2026 21:40', author: 'Dwayne Pruitt, RN', sys: 'ehr', kind: 'Orders – New',
    text: 'Enoxaparin 40 mg subcut daily x 28 days. Oxycodone 5 mg PO q4h PRN. Acetaminophen 650 mg PO q6h scheduled. Weight bearing status: TTWB LLE. Hip precautions. PT/OT eval and treat. Ortho follow up 11/04/2026.', highlight: 'TTWB LLE' },
  { id: 'us-106-3', room: '106', time: '10/25/2026 05:30', author: 'Dwayne Pruitt, RN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Slept intermittently. Repositioned q2h with assist x2, turned side to side, resident reports sacrum is sore. Hospital discharge summary states weight bearing as tolerated LLE, will clarify with ortho in AM.', highlight: 'weight bearing as tolerated' },
  { id: 'us-106-4', room: '106', time: '10/25/2026 05:35', author: 'Dwayne Pruitt, RN', sys: 'voize', kind: 'Voice capture',
    text: '"Didn\'t get to look at his sacrum, he was too sore and tired to turn fully. He winces when we roll him to the left."',
    tags: ['skin check not done: reason = pain/fatigue', 'pain on turning'] },

  /* 202 Kowalski, Helen – weight loss */
  { id: 'us-202-1', room: '202', time: '10/24/2026 10:40', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Weight',
    text: 'Monthly weight obtained, 128.4 lb, wheelchair scale. Previous weight 136.0 lb on 09/24/2026. Resident eating fair, takes approx 50% of meals, prefers sweets. Encouraged intake.' },
  { id: 'us-202-2', room: '202', time: '10/24/2026 17:45', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resident in dining room for dinner, ate 40%, refused supplement. Mood calm. No c/o pain.' },
  { id: 'us-202-3', room: '202', time: '10/24/2026 12:55', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Ate only the dessert, pushed the meat away. Said chewing hurts on the left side."',
    tags: ['cause: chewing pain', 'texture'] },

  /* 211 Chen-Whitaker, Olive – new exit-seeking, 2 PRN lorazepam */
  { id: 'us-211-1', room: '211', time: '10/24/2026 20:20', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'eMAR – Administration Note',
    text: 'Lorazepam 0.5 mg PO PRN given for agitation at 2015. Resident pacing hallway, attempting to open exit door. Effective.' },
  { id: 'us-211-2', room: '211', time: '10/24/2026 22:45', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'eMAR – Administration Note',
    text: 'Lorazepam 0.5 mg PO PRN given for agitation at 2240. Effective.' },
  { id: 'us-211-3', room: '211', time: '10/24/2026 23:30', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Nursing Note – Behavior',
    text: 'Resident restless and exit seeking from approx 1900 to 2300. This is new for resident, usually calm in evenings and in bed by 2000. Now sleeping. Will monitor.' },
  { id: 'us-211-4', room: '211', time: '10/24/2026 19:20', author: 'Jamal Reed, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Olive kept saying she had to get home to feed the cat. Calmed down a bit when I walked with her and talked about her garden."',
    tags: ['trigger: wants to go home', 'non-drug intervention helped'] },

  /* 108 Castellano, Gina – code status */
  { id: 'us-108-1', room: '108', time: '10/25/2026 02:45', author: 'Dwayne Pruitt, RN', sys: 'ehr', kind: 'Nursing Note – Admission',
    text: 'Resident admitted at 0210 from Riverside General Hospital (fictional) for skilled nursing after 4 day stay for CAP. Code status full code per hospital paperwork, facility advance directive to be reviewed with resident and family.', highlight: 'facility advance directive to be reviewed' },

  /* 209 Ivanova, Nadia – voize-only: needs outgrew care level */
  { id: 'us-209-1', room: '209', time: '10/24/2026 13:50', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Skin Assessment – Weekly',
    text: 'Weekly skin check completed. Purple and brown discoloration bilateral lower legs, origin unknown, non tender, no open areas. Heels intact. Sacrum intact. No new skin issues.' },
  { id: 'us-209-2', room: '209', time: '10/25/2026 02:00', author: 'Grace Adeyemi, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resting quietly. Legs elevated on pillow per resident preference. No complaints.' },
  { id: 'us-209-3', room: '209', time: '09/28/2026 08:10', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Nadia needed me to help her stand this morning. Last month she did it alone with the walker."',
    tags: ['mobility: more assist', 'effort'] },
  { id: 'us-209-4', room: '209', time: '10/07/2026 07:45', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Took forty minutes to wash and dress her. She couldn\'t hold the washcloth."',
    tags: ['self-care: 40 min', 'fine motor'] },
  { id: 'us-209-5', room: '209', time: '10/15/2026 14:20', author: 'Tomasz Nowak, LPN', sys: 'voize', kind: 'Voice capture',
    text: '"Two of us for the transfer today. Her legs gave way and she\'s scared now."',
    tags: ['transfer: 2 staff', 'fear'] },
  { id: 'us-209-6', room: '209', time: '10/21/2026 03:30', author: 'Grace Adeyemi, LPN', sys: 'voize', kind: 'Voice capture',
    text: '"Up four times tonight, confused, couldn\'t find the bathroom."',
    tags: ['cognition: night confusion', 'continence'] },
  { id: 'us-209-7', room: '209', time: '10/24/2026 12:30', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Fed her lunch. She can\'t manage the spoon anymore."',
    tags: ['eating: full assist', 'new'] },

  /* 201 Abernathy, Louise – voize-only: family considering moving */
  { id: 'us-105-1', room: '105', time: '10/24/2026 15:00', author: 'Maria Lopes, CNA', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Hearing aid batteries replaced. Resident visited by husband.' },
  { id: 'us-105-2', room: '105', time: '10/24/2026 15:10', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Her husband was angry, third time the hearing aid was dead when he came. He said if it happens again he is calling the state ombudsman."',
    tags: ['family reaction: angry', 'risk: complaint', 'repeat'], highlight: 'calling the state ombudsman' },
  { id: 'us-203-1', room: '203', time: '10/24/2026 19:50', author: 'Keisha Brown, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Her knees just gave way at the toilet, I caught her before she went down. She was shaky after but okay."',
    tags: ['near-fall', 'no injury'], highlight: 'I caught her before she went down' },
  { id: 'us-203-2', room: '203', time: '10/24/2026 20:05', author: 'Keisha Brown, CNA', sys: 'ehr', kind: 'ADL – Toileting',
    text: 'Toileting: extensive assistance x1. No issues.' },
  { id: 'us-205-1', room: '205', time: '10/24/2026 20:00', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Pain Assessment',
    text: 'Pain 0/10 (also 0/10 at 08:00 and 14:00). Resident denies pain.' },
  { id: 'us-205-2', room: '205', time: '10/24/2026 21:30', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"She winces every time we turn her, says her right hip hurts. Second time today."',
    tags: ['pain: right hip', 'on movement'], highlight: 'says her right hip hurts' },
  { id: 'us-205-3', room: '205', time: '10/24/2026 10:15', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Took two of us to reposition her, she grabbed her hip and asked us to stop."',
    tags: ['pain: hip', 'two-person assist'] },
  { id: 'us-201-1', room: '201', time: '10/24/2026 12:30', author: 'Tomasz Nowak, LPN', sys: 'ehr', kind: 'Nursing Note – Narrative',
    text: 'Resident pleasant and cooperative. Ate 75% breakfast and 50% lunch with set up and cues. Attended morning music activity. No behaviors noted.' },
  { id: 'us-201-2', room: '201', time: '10/24/2026 16:40', author: 'Tomasz Nowak, LPN', sys: 'voize', kind: 'Voice capture',
    text: '"Her daughter came by and was really upset. Mom\'s glasses are missing again and nobody called her about the bruise on her arm last week. She said she\'s looking at other places for her mother."',
    tags: ['family reaction: upset', 'risk: move-out', 'complaint: glasses, communication'] },
  { id: 'us-201-3', room: '201', time: '10/17/2026 15:05', author: 'Maria Lopes, CNA', sys: 'voize', kind: 'Voice capture',
    text: '"Daughter asked again who\'s looking after the glasses. She wasn\'t happy."',
    tags: ['family reaction: dissatisfied', 'repeat'] },

  /* ───────────── DE · Haus am Lindenpark ───────────── */
  { id: 'de-104-1', room: '104', time: '12.10.2026', author: 'Dr. Albers (Hausarzt)', sys: 'ehr', kind: 'Ärztliche Verordnung',
    text: 'Bisoprolol 5 mg 1-0-0. Nicht geben bei Puls < 55/min oder RR syst. < 100 mmHg, dann Arzt informieren.' },
  { id: 'de-104-2', room: '104', time: '25.10.2026 08:05', author: 'M. Yilmaz, Pflegefachkraft', sys: 'ehr', kind: 'Medikamentengabe',
    text: 'Bisoprolol 5 mg verabreicht. Puls 52/min, RR 108/66.', highlight: 'Puls 52/min' },
  { id: 'de-104-3', room: '104', time: '25.10.2026 08:20', author: 'M. Yilmaz, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Herr Hoffmann war beim Aufstehen schwindelig, hab ihn wieder hingesetzt, jetzt geht es ihm besser.“',
    tags: ['Symptom: Schwindel', 'nach Medikation'] },

  { id: 'de-203-1', room: '203', time: '25.10.2026 03:15', author: 'T. Becker, Pflegefachkraft', sys: 'ehr', kind: 'Sturzprotokoll',
    text: 'Unbeobachteter Sturz im Zimmer, vor dem Bett liegend aufgefunden. Keine sichtbare Verletzung. Mit 2 Personen ins Bett.' },
  { id: 'de-203-2', room: '203', time: '25.10.2026 03:20', author: 'T. Becker, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Letzte Runde war um eins. Um zehn nach drei lag sie vor dem Bett. Die Sensormatte war ausgesteckt. Sie sagt, sie hat den Kopf nicht angeschlagen, aber sicher bin ich mir nicht. Sie nimmt Xarelto.“',
    tags: ['Liegezeit: bis 2 Std. 10 Min.', 'Zweifel: Kopfanprall', 'Umgebung: Sensormatte'] },
  { id: 'de-203-3', room: '203', time: 'Dauermedikation', author: 'Medikationsplan', sys: 'ehr', kind: 'Medikation',
    text: 'Rivaroxaban 20 mg 0-0-1.' },

  { id: 'de-105-1', room: '105', time: '24.10.2026 10:30', author: 'S. Weber, Pflegefachkraft', sys: 'ehr', kind: 'Gewichtskontrolle',
    text: 'Gewicht 57,3 kg (Vormonat 26.09.: 61,0 kg). Isst mäßig, ca. 50 %.' },
  { id: 'de-105-2', room: '105', time: '24.10.2026 12:50', author: 'A. Nowak, Pflegehilfskraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Hat nur den Pudding gegessen, das Fleisch hat sie weggeschoben. Sagt, Kauen tut weh.“',
    tags: ['Ursache: Kauschmerz'] },

  { id: 'de-206-1', room: '206', time: '20.10.2026', author: 'Wundexpertin K. Lenz', sys: 'ehr', kind: 'Wunddokumentation',
    text: 'Dekubitus Kategorie 2 sakral, 2 × 1,5 cm. Bewegungsplan alle 2 Std. nachts.' },
  { id: 'de-206-2', room: '206', time: '24.10.2026 22:00 / 25.10.2026 04:10', author: 'Nachtdienst', sys: 'ehr', kind: 'Bewegungsplan',
    text: '22:00 Rückenlage 30°. Nächster Eintrag: 04:10 rechte Seite.', highlight: '04:10' },
  { id: 'de-206-3', room: '206', time: '25.10.2026 02:05', author: 'T. Becker, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Herr Becker hat tief geschlafen, wollte ihn nicht wecken. Wir waren zu zweit für 28 Bewohner, Lagerung mach ich später.“',
    tags: ['Grund nicht erbracht: Schlaf / Personal', 'Personal: 2 für 28'] },

  { id: 'de-202-1', room: '202', time: '03/2025', author: 'Pflegekasse', sys: 'ehr', kind: 'Stammdaten',
    text: 'Pflegegrad 3 seit 03/2025. Keine Neubegutachtung beantragt.' },
  { id: 'de-202-2', room: '202', time: '29.09.2026', author: 'A. Nowak, Pflegehilfskraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Frau Lange schafft das Aufstehen nicht mehr allein, ich muss sie hochziehen.“', tags: ['Modul 1: Mobilität'] },
  { id: 'de-202-3', room: '202', time: '08.10.2026', author: 'S. Weber, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Waschen und Anziehen hat 40 Minuten gedauert, sie konnte den Waschlappen nicht halten.“', tags: ['Modul 4: Selbstversorgung', 'Aufwand: 40 Min.'] },
  { id: 'de-202-4', room: '202', time: '22.10.2026', author: 'T. Becker, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Nachts viermal aufgestanden, verwirrt, hat das Bad nicht gefunden.“', tags: ['Modul 2: Kognition'] },

  { id: 'de-101-1', room: '101', time: '24.10.2026 18:00', author: 'S. Weber, Pflegefachkraft', sys: 'ehr', kind: 'Pflegebericht',
    text: 'Besuch der Tochter.' },
  { id: 'de-101-2', room: '101', time: '24.10.2026 17:45', author: 'S. Weber, Pflegefachkraft', sys: 'voize', kind: 'Sprachdokumentation',
    text: '„Die Tochter war sehr aufgebracht: die Brille ist wieder weg, und keiner hat sie wegen des Sturzes letzte Woche angerufen. Sie schaut sich andere Heime an.“',
    tags: ['Reaktion Angehörige: verärgert', 'Risiko: Auszug'] },

  /* ───────────── FR · EHPAD Les Tilleuls ───────────── */
  { id: 'fr-12-1', room: '12', time: '02/10/2026', author: 'Orthophoniste L. Martin', sys: 'ehr', kind: 'Prescription',
    text: 'Texture mixée, eau gélifiée (troubles de la déglutition).' },
  { id: 'fr-12-2', room: '12', time: '24/10/2026 15:30', author: 'J. Dupont, AS', sys: 'voize', kind: 'Saisie vocale',
    text: '« J’ai donné un verre d’eau plate à M. Dubois au goûter, il a toussé après quelques gorgées. »',
    tags: ['texture non respectée', 'toux'] },

  { id: 'fr-23-1', room: '23', time: '24/10/2026 13:20', author: 'N. Bernard, IDE', sys: 'ehr', kind: 'Transmission ciblée – Alimentation',
    text: 'D : petit-déjeuner 25 %, déjeuner 25 %. A : stimulation, hydratation proposée. R : 300 mL bus.' },
  { id: 'fr-23-2', room: '23', time: '24/10/2026 22:00', author: 'N. Bernard, IDE', sys: 'ehr', kind: 'Constantes',
    text: 'T 37,9 °C, FC 96, TA 118/70.' },
  { id: 'fr-23-3', room: '23', time: '24/10/2026 21:30', author: 'J. Dupont, AS', sys: 'voize', kind: 'Saisie vocale',
    text: '« Elle n’est pas comme d’habitude, très somnolente, presque rien mangé depuis ce matin. Les urines sont foncées. »',
    tags: ['changement par rapport à l’habitude', 'vu par : AS'] },
  { id: 'fr-23-4', room: '23', time: '25/10/2026 02:00', author: 'Équipe de nuit', sys: 'ehr', kind: 'Transmission',
    text: 'Repos, surveillance.' },

  { id: 'fr-14-1', room: '14', time: '24/10/2026 10:30', author: 'N. Bernard, IDE', sys: 'ehr', kind: 'Pesée mensuelle',
    text: 'Poids 52,0 kg (26/09 : 55,2 kg). Mange environ 50 %.' },
  { id: 'fr-14-2', room: '14', time: '24/10/2026 12:45', author: 'J. Dupont, AS', sys: 'voize', kind: 'Saisie vocale',
    text: '« Elle n’a mangé que le dessert, elle repousse la viande, elle dit que mâcher lui fait mal. »',
    tags: ['cause : douleur à la mastication'] },

  { id: 'fr-25-1', room: '25', time: '14/10/2026', author: 'Dr Lemoine', sys: 'ehr', kind: 'Prescription de contention',
    text: 'Barrières de lit la nuit. À réévaluer.' },
  { id: 'fr-25-2', room: '25', time: '24/10/2026 22:10', author: 'Équipe de nuit', sys: 'voize', kind: 'Saisie vocale',
    text: '« J’ai remonté les barrières pour M. Morel, il essaie de les enjamber, il s’agite. »',
    tags: ['risque : enjambement', 'agitation'] },

  { id: 'fr-22-1', room: '22', time: '03/2026', author: 'Évaluation AGGIR', sys: 'ehr', kind: 'GIR',
    text: 'GIR 3. Dernière évaluation 03/2026.' },
  { id: 'fr-22-2', room: '22', time: '29/09/2026', author: 'J. Dupont, AS', sys: 'voize', kind: 'Saisie vocale',
    text: '« Mme Petit ne se lève plus seule, il faut deux personnes pour le transfert. »', tags: ['transferts'] },
  { id: 'fr-22-3', room: '22', time: '09/10/2026', author: 'N. Bernard, IDE', sys: 'voize', kind: 'Saisie vocale',
    text: '« Toilette complète au lit, elle ne tient plus le gant. »', tags: ['toilette'] },
  { id: 'fr-22-4', room: '22', time: '23/10/2026', author: 'Équipe de nuit', sys: 'voize', kind: 'Saisie vocale',
    text: '« Désorientée la nuit, elle ne trouve plus les toilettes. »', tags: ['orientation', 'élimination'] },

  { id: 'fr-16-1', room: '16', time: '24/10/2026 18:00', author: 'N. Bernard, IDE', sys: 'ehr', kind: 'Transmission',
    text: 'Visite de la fille.' },
  { id: 'fr-16-2', room: '16', time: '24/10/2026 17:40', author: 'N. Bernard, IDE', sys: 'voize', kind: 'Saisie vocale',
    text: '« La fille est venue, très contrariée : les lunettes ont encore disparu et personne ne l’a appelée pour la chute de la semaine dernière. Elle regarde d’autres EHPAD. »',
    tags: ['réaction famille : mécontente', 'risque : départ'] }
];
