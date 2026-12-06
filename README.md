# TrafficTrace — Highway DPR Traffic Evidence, Uncertainty & Accountability Platform https://nhai-traffic-trace.vercel.app/

TrafficTrace independently validates the evidence behind traffic assumptions in highway Detailed Project Reports (DPRs). Instead of merely reading final predicted traffic figures, it audits how those figures were obtained, turns every gap into a numbered finding with a named owner and deadline, verifies fixes on the ground, keeps solvers separate from closers, and blocks approval and payment milestones while critical findings remain open.

## The Four Stages
1. **Analyse**: Test how each traffic figure was obtained (surveys, cross-source checks, seasonal adjustments, forecast logic, and uncertainty bands).
2. **Detect**: Attach a 5-part Evidence Card to every figure and turn every gap into a numbered finding.
3. **Resolve**: Require consultant evidence, unannounced Field Monitoring Officer recounts, independent reviewer decisions, and step-by-step overdue escalation.
4. **Enforce**: Lock tamper-evident SHA-256 Evidence Reports, block DPR approval and consultant milestone payments while critical findings are open, record every sign-off/waiver by name, and publish a quarterly Pattern Report.

## Implemented Modules (1–10)
### Core Modules
1. **Survey Integrity Checker** — Validates observation period, stated location coverage, vehicle classification, seasonal accounting, and abnormal survey conditions.
2. **Multi-Source Reconciliation Engine** — Compares DPR counts against FASTag/ETC, MoRTH census, weighbridge, or rail/DFC logs and flags unexplained variances.
3. **Seasonal Adjustment Validator** — Verifies `ADT × SF = AADT`, plausible bounds, class-wise factors, and historical dataset citations.
4. **Traffic Forecast Auditor** — Audits base-year survey linkage, growth factor sources, separation of normal/generated/developmental traffic, competing corridors, assumption documentation, and sensitivity analysis.
5. **Forecast Uncertainty Engine** — Produces interactive P10–P90 bands calibrated with research benchmarks and widened dynamically by accepted Major risks.

### Extension Modules (Detection to Accountability)
6. **Evidence Card Builder** — Requires *Source, Transformation, Assumption, Owner, Check Result*; blocks incomplete or failed figures from entering the forecast.
7. **Findings & Detection Engine** — Categorizes gaps into `Critical`, `Major`, `Minor`, and `Info` with named owners and deadlines.
8. **Resolution & Field Monitoring Tracker** — Enforces separation of duties across `DPR Consultant`, `Field Monitoring Officer`, `Independent Reviewer`, and `Approving Authority`, with 3-tier overdue escalation.
9. **Evidence Report Generator** — Locks immutable numbered versions at 3 checkpoints (*Post-Survey*, *Post-Audit Checks*, *Final Sign-Off*) with SHA-256 hashes, cross-version diffs, and print/JSON export.
10. **Government Accountability Gate** — Enforces proposed Approval Gate, Payment Hold, Named Sign-Off Ledger, Oversight/Public Disclosure, and a cross-project Quarterly Pattern Report.

## Quick Start (Zero External Dependencies)
Requires Node.js (v20+ / v24+):

```bash
# Run unit tests
npm test

# Start localhost server (http://localhost:4173)
npm start
```

## Important Disclaimers
- **Placeholder Thresholds**: Survey durations, variance thresholds, escalation windows, and governance enforcement gates are configurable placeholders pending verification against final IRC 2026 clauses and NHAI contract terms.
- **Proposed Governance Rules**: Approval Gate, Payment Hold, Disclosure, and Pattern Reporting are modeled as proposed procedure/contract mechanisms rather than existing statutory rules.
- **Research Backing**: Forecast uncertainty parameters (2021 study of 3,912 observations across 1,291 projects showing -6% median observed-vs-forecast traffic; 2020 review of 39 studies) are taken from the project brief and should be verified against the original papers prior to formal policy adoption.
