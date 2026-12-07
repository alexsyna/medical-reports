# Leader brief: agentic daily brief prototype

An interactive, static prototype of an agentic daily brief for care home leaders (DON / PDL / IDEC).
In about 3 minutes it shows how a leader:

1. sees what needs action today,
2. understands where each item comes from, and trusts it,
3. creates their own report as a variation of an existing one (no free-text questions yet),

and what is configurable, at which of five layers (voize core → market → operator → facility → personal),
plus how voize sets up a new home and a new country.

> **All data is fictional and all agent responses are simulated in the browser.**
> No backend, no API keys, nothing leaves the page. The US facility is based on a fictional sample 24 Hour Report
> (10/24/2026 07:00 – 10/25/2026 07:00). The voize captures are fictional additions.

## Open it locally

Double-click `index.html`. That's it.

Data is loaded as plain JS files (`window.DATA = …`), not with `fetch()`, so it works from `file://`.
State (feedback, assignments, saved reports, rule changes, chosen facility) is kept in `localStorage`.
If storage is blocked, the demo still works and keeps state in memory until reload.

## Deploy to GitHub Pages

1. Create a repository and push this folder's contents to the `main` branch (with `index.html` at the root).
2. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**, branch `main`, folder `/ (root)`.
3. Open `https://<user>.github.io/<repo-name>/`.

All paths are relative, so it works from a subpath. No build step.

## Screens (hash routes)

| Route | Screen |
|---|---|
| `#/today` | The brief: date panel (date, when it was generated, links to your reports) → **Assistant**: a short typed summary of the morning with chips (Everything, ✦ Only via voize, Urgent, Contradictions, Follow-ups, Revenue, Inspection, ? Not sure, ↻ Overnight changes) → Room and Priority filters (ⓘ explains High / Medium / Low) → one list, most urgent first. Each card shows its category. The Overnight changes chip shows admissions, discharges, transfers and falls instead of the list |
| `#/week` | Week ahead as a 7-day calendar starting today (appointments, labs, transport), with “To sort out this week” for missing transport and similar gaps. ‹ › moves by week |
| `#/evidence/204` | Evidence for one item: sources (EHR vs voize), rule (layer, version, lock), what was checked, and "Not sure" reasons only when the agent has doubts. The agent trace and audit record are still returned by `getEvidence` for logging, but not shown to the leader |
| `#/meeting` | The DON's meeting agenda: items she added, grouped by who should hear them. Mark discussed, move to someone else, send by email, remove. Alongside: items not on the agenda yet (one-click add), carried over, calls to make |
| `#/reports` | My reports: **Ask the assistant** first (free-text question → the agent asks only for missing dimensions, with chips and defaults → answer on today’s data → save as report, or adjust in the builder). Then your saved reports, each with **Run now**, **Edit**, **Delete**, and **Run a template once** |
| `#/reports/new` | Report builder: pick a template → change its dimensions (time window, units, sections, residents, stricter thresholds, schedule, recipients) with a live preview on today’s data → save as personal / facility / propose to group. Includes **Resident history and trends** |
| `#/reports/r1` | Edit a saved report (same builder, “Save changes”) |
| `#/rules` | Five-layer rules tree with locks, "inherited from / changed at", edit (stricter only), switch off (refused for locked rules), revert |
| `#/setup` | Setup overview and the building blocks (each mapped to an event-storming sticky). voize-internal, reached from the ☰ menu |
| `#/setup/home` | New home (7 steps, forms): home and units → data sources → map records to events → residents (imported from the EHR; linked to voize’s own list only if voize was already used) → people and routing → rules and daily brief → dry run, hidden week, go live. Each step lists the events it creates; an event log shows them as you go |
| `#/setup/country` | New country (7 steps, forms): basics → local words → local job titles → care level and national rules → templates → EHR connectors and mapping → legal, release gate, publish |

Header: the DON's home (one facility), when the data was last refreshed (with a warning if a unit is missing), and the user.
The ☰ menu holds the demo controls, which are not part of the product: **Play guided demo** (10 steps),
**Simulate missing data** and **Reset demo**.
A DON oversees one home, so the product never shows other homes: no facility switcher, evidence links only open
this home's items, To show the same product in another market
(US SNF · German Pflegeheim · French EHPAD), use ☰ → "Show the same product in".

## States to try

- **Missing data**: ☰ menu → "Simulate missing data". The home's data stops at 04:00: the header says "Incomplete: nothing since 04:00", and the brief, meeting view and evidence pages explain what is missing.
- **Add to meeting / Send to…**: two separate actions on every item. "Add to meeting" puts it on the 08:30 agenda and asks who should hear it (the agent's suggestion is preselected there, not shown on the card). "Send to…" opens the email the person would receive; pick the recipient, add a note, send, and an "Email sent" confirmation appears (simulated). **Done** removes the item from the list, with Undo.
- **Only via voize**: 5 items found only in what nurses said (rooms 201, 209, 105, 203, 205), plus items where the brief found a gap and the agent **asked the nurse in voize** (204, 210, 205 answered; 106 still waiting). Each card shows the question, the answer and what it changed; the evidence page shows it on top.
- **Free-text questions** (My reports): try “Who lost weight this month?”, “Falls in Unit B”, “History of room 201”, or “Residents in a bad mood” (declined: not recorded consistently). Asking for “more than 5 %” weight loss is answered at 3 %: thresholds only get stricter.
- **Report chips on Today**: up to 5 of your saved reports, most used first, appear as 📄 chips after the standard ones. Tapping one shows its result in place of the list.
- **Chips, room and priority**: click a chip in the assistant's message to narrow the list (click again for everything). Priority: High = a safety rule or threshold not respected or a risk now (act today); Medium = a follow-up, deadline, revenue, family or inspection risk (act within days); Low = worth knowing.
- **Not sure**: rooms 210 (head strike unclear) and 106 (which weight-bearing order is right).
- **Empty section**: German and French homes (☰ → Show the same product in) have no contradictions; mark all urgent items Done to see "All done here".
- **Report variation**: My reports → New report → Daily brief → 48 h, Mondays only. The live preview updates as you change it. After saving you land on the list, where Run now runs it on demand.
- **Threshold loosened**: My reports → Weight watch → set 5 % → Preview is rejected (the operator template says ≤ 3 %).
- **Resident history**: My reports → Resident history and trends → 201 (family) or 209 (care level).
- **Rules**: Edit the group's weight-loss rule to 3% for this home (accepted, two new follow-ups appear in Today), try 8% (rejected: looser), or switch off a 🔒 core rule (rejected).

## Files

```
index.html
css/styles.css
js/app.js          routing, rendering, state, guided demo
js/mockAgent.js    the mocked agent API (Promises, 400–1200 ms delay, deterministic)
js/i18n.js         UI text in en / de / fr
data/facilities.js US SNF, DE Pflegeheim, FR EHPAD
data/residents.js  residents and the numbers the report preview uses
data/notes.js      source notes (EHR + voize capture)
data/items.js      pre-computed brief items, changes, week ahead, carried over, calls
data/rules.js      rules by layer, versions, locks
data/templates.js  report templates by layer, with their dimensions
data/history.js    resident history (care level, earlier EHR entries and voize captures)
data/setup.js      setup building blocks, common events, connectors, EHR record types and example values
js/setup.js        setup wizards (English; voize-internal)
data/roles.js      generic functions, local title mapping per market, and the (fictional) people in each home
```

## Mocked agent API

`js/mockAgent.js` exposes the functions a real backend would offer, each returning a Promise:
`getBrief`, `getEvidence`, `getMeetingView`, `getTemplates`, `newDefinition`, `previewReport`, `saveReport`, `getRules`,
`updateRule`, `submitFeedback`, `sendItem`, `addToMeeting`, `removeFromMeeting`, `setDiscussed`, `runSetupStep` (plus `setDone`, `deleteReport`, `revertRule`).
To connect a real API later, replace the function bodies with `fetch()` calls; the UI doesn't change.
