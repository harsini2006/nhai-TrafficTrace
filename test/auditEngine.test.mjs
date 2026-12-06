import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialStore } from '../lib/seedData.mjs';
import {
  evaluateSurveyIntegrity,
  evaluateReconciliation,
  evaluateSeasonalAdjustment,
  evaluateEvidenceCard,
  evaluateForecastAuditor,
  computeEscalation,
  computeForecastUncertainty,
  evaluateAccountabilityGate,
  buildEvidenceReportSnapshot,
  computePatternReport
} from '../lib/auditEngine.mjs';

test('Module 1: Survey Integrity Checker passes complete 7-day survey and fails incomplete 5-day survey', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const srv1 = evaluateSurveyIntegrity(nh44.surveys[0], store.config);
  const srv2 = evaluateSurveyIntegrity(nh44.surveys[1], store.config);

  assert.equal(srv1.overallStatus, 'PASS');
  assert.equal(srv1.passedCount, 5);
  assert.equal(srv2.overallStatus, 'CRITICAL FAIL');
  assert.ok(srv2.failedCount >= 3);
});

test('Module 2: Multi-Source Reconciliation identifies unexplained variance', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const rec2 = evaluateReconciliation(nh44.reconciliations[1], store.config);
  assert.equal(rec2.status, 'FAIL');
  assert.equal(rec2.unexplainedVeh, 5155);
});

test('Module 3: Seasonal Adjustment Validator flags unsourced blanket factor', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const sea1 = evaluateSeasonalAdjustment(nh44.seasonalAdjustments[0], store.config);
  const sea2 = evaluateSeasonalAdjustment(nh44.seasonalAdjustments[1], store.config);
  assert.equal(sea1.status, 'PASS');
  assert.equal(sea2.status, 'CRITICAL FAIL');
});

test('Module 4 & 6: Evidence Card Gate blocks incomplete/failed cards from forecast', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const card1 = evaluateEvidenceCard(nh44.evidenceCards[0]);
  const card2 = evaluateEvidenceCard(nh44.evidenceCards[1]);
  const audit = evaluateForecastAuditor(nh44);

  assert.equal(card1.canEnterForecast, true);
  assert.equal(card2.isComplete, false);
  assert.equal(card2.canEnterForecast, false);
  assert.equal(audit.overallPass, false);
  assert.ok(audit.blockedCardCount >= 1);
});

test('Module 5: Forecast Uncertainty Engine propagates research bias (-6%) and accepted risks into spread', () => {
  const store = createInitialStore();
  const nh48 = store.projects[1]; // Has Risk Accepted FND-2026-101 (+6.7%)
  const u = computeForecastUncertainty(nh48, store.config);

  assert.equal(u.researchBiasPct, -6.0);
  assert.equal(u.acceptedRiskFindings.length, 1);
  assert.ok(u.effectiveStdDevPct > 16.0);
  assert.ok(u.planningImpacts.yr10P10Pcu < u.planningImpacts.yr10P50Pcu);
  assert.ok(u.planningImpacts.yr10P50Pcu < u.planningImpacts.yr10P90Pcu);
  assert.ok(u.planningImpacts.yr10P50Pcu < u.planningImpacts.yr10DetPcu);
});

test('Module 7, 8 & 10: Escalation tiers, Critical approval block, and Payment hold', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const nh48 = store.projects[1];

  // NH-44 has overdue Critical findings -> Tier 2 & Tier 3 escalation, blocked approval & payment hold
  const gate44 = evaluateAccountabilityGate(nh44, store.config, '2026-12-06');
  assert.equal(gate44.approvalAllowed, false);
  assert.equal(gate44.paymentHold, true);
  const f1Esc = computeEscalation(nh44.findings[0], store.config, '2026-12-06');
  const f2Esc = computeEscalation(nh44.findings[1], store.config, '2026-12-06');
  assert.equal(f1Esc.tier, 2);
  assert.equal(f2Esc.tier, 3);

  // NH-48 has 0 open critical and 1 Risk Accepted major -> approval allowed & no payment hold
  const gate48 = evaluateAccountabilityGate(nh48, store.config, '2026-12-06');
  assert.equal(gate48.approvalAllowed, true);
  assert.equal(gate48.paymentHold, false);
});

test('Module 9 & 10: Evidence Report SHA-256 lock and Cross-Project Pattern Report', () => {
  const store = createInitialStore();
  const nh44 = store.projects[0];
  const rpt = buildEvidenceReportSnapshot(nh44, store.config, 'Checkpoint 2: Post-Audit Checks', 'Lead Traffic Auditor');

  assert.equal(rpt.version, 'v2.0');
  assert.match(rpt.sha256, /^[a-f0-9]{64}$/);
  assert.ok(rpt.changesFromPrev.includes('v1.0'));

  const pattern = computePatternReport(store.projects, store.config, '2026-12-06');
  assert.equal(pattern.byProject.length, 5);
  assert.equal(pattern.byConsultant.length, 5);
  assert.ok(pattern.byConsultant.some((c) => c.name.includes('NorthEast GeoInfra')));

  const nh27 = store.projects[3];
  const esc27 = computeEscalation(nh27.findings[0], store.config, '2026-12-06');
  assert.equal(esc27.tier, 1);

  const tnPort = store.projects[4];
  const gatePort = evaluateAccountabilityGate(tnPort, store.config, '2026-12-06');
  assert.equal(gatePort.approvalAllowed, true);
  assert.equal(gatePort.paymentHold, false);
  assert.equal(gatePort.approvalStatusLabel, 'APPROVED & SIGNED OFF');
});

test('Vercel serverless handler (api/index.mjs) handles /api/state and /api/config without crashing', async () => {
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  const { default: handler } = await import('../api/index.mjs');

  const callHandler = (method, url, body = null) =>
    new Promise((resolve) => {
      const req = {
        method,
        url,
        headers: { host: 'nhai-traffictrace.vercel.app' },
        body,
        on() {}
      };
      let status = 200;
      let raw = '';
      const res = {
        writeHead(code) { status = code; },
        end(chunk) {
          raw += chunk || '';
          resolve({ status, body: raw ? JSON.parse(raw) : null });
        }
      };
      handler(req, res);
    });

  const stateRes = await callHandler('GET', '/api/state');
  assert.equal(stateRes.status, 200);
  assert.equal(stateRes.body.projects.length, 5);

  const rewrittenRes = await callHandler('GET', '/api/index.mjs?__tt_path=state');
  assert.equal(rewrittenRes.status, 200);
  assert.equal(rewrittenRes.body.projects.length, 5);

  const cfgRes = await callHandler('POST', '/api/config', { surveyMinDays: 10 });
  assert.equal(cfgRes.status, 200);
  assert.equal(cfgRes.body.state.config.surveyMinDays, 10);

  if (prevVercel === undefined) delete process.env.VERCEL;
  else process.env.VERCEL = prevVercel;
});
