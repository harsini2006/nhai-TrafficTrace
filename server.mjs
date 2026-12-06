import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialStore, ROLES, STORE_SCHEMA_VERSION } from './lib/seedData.mjs';
import {
  CURRENT_AUDIT_DATE,
  evaluateSurveyIntegrity,
  evaluateReconciliation,
  evaluateSeasonalAdjustment,
  evaluateEvidenceCard,
  evaluateForecastAuditor,
  computeForecastUncertainty,
  evaluateAccountabilityGate,
  buildEvidenceReportSnapshot,
  runAutomatedDetectionSweep,
  computePatternReport
} from './lib/auditEngine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 4173;

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const existing = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
  if (!existing.schemaVersion || existing.schemaVersion < STORE_SCHEMA_VERSION) {
    const upgraded = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(upgraded, null, 2), 'utf8');
    return upgraded;
  }
  return existing;
}

function saveStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function enrichProject(project, config) {
  return {
    ...project,
    computed: {
      surveys: (project.surveys || []).map((s) => evaluateSurveyIntegrity(s, config)),
      reconciliations: (project.reconciliations || []).map((r) => evaluateReconciliation(r, config)),
      seasonalAdjustments: (project.seasonalAdjustments || []).map((sa) => evaluateSeasonalAdjustment(sa, config)),
      evidenceCards: (project.evidenceCards || []).map(evaluateEvidenceCard),
      forecastAudit: evaluateForecastAuditor(project),
      uncertainty: computeForecastUncertainty(project, config),
      gate: evaluateAccountabilityGate(project, config, CURRENT_AUDIT_DATE)
    }
  };
}

function buildStatePayload(store) {
  return {
    auditDate: CURRENT_AUDIT_DATE,
    roles: ROLES,
    config: store.config,
    activeProjectId: store.activeProjectId,
    projects: store.projects.map((p) => enrichProject(p, store.config)),
    patternReport: computePatternReport(store.projects, store.config, CURRENT_AUDIT_DATE)
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function serveStatic(reqPath, res) {
  const cleanPath = reqPath === '/' ? '/index.html' : reqPath.split('?')[0];
  const fullPath = path.normalize(path.join(PUBLIC_DIR, cleanPath));
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && pathname === '/api/state') {
      const store = ensureStore();
      return sendJson(res, 200, buildStatePayload(store));
    }

    if (req.method === 'POST' && pathname === '/api/reset') {
      const fresh = createInitialStore();
      saveStore(fresh);
      return sendJson(res, 200, { ok: true, state: buildStatePayload(fresh) });
    }

    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      const store = ensureStore();
      store.config = {
        ...store.config,
        surveyMinDays: Number(body.surveyMinDays) || store.config.surveyMinDays,
        surveyMinHours: (Number(body.surveyMinDays) || store.config.surveyMinDays) * 24,
        reconciliationVarianceWarnPct: Number(body.reconciliationVarianceWarnPct) || store.config.reconciliationVarianceWarnPct,
        reconciliationVarianceFailPct: Number(body.reconciliationVarianceFailPct) || store.config.reconciliationVarianceFailPct,
        seasonalFactorMin: Number(body.seasonalFactorMin) || store.config.seasonalFactorMin,
        seasonalFactorMax: Number(body.seasonalFactorMax) || store.config.seasonalFactorMax,
        escalationRules: {
          ...store.config.escalationRules,
          tier1DaysOverdue: Number(body.tier1DaysOverdue) || store.config.escalationRules.tier1DaysOverdue,
          tier2DaysOverdue: Number(body.tier2DaysOverdue) || store.config.escalationRules.tier2DaysOverdue,
          tier3DaysOverdue: Number(body.tier3DaysOverdue) || store.config.escalationRules.tier3DaysOverdue
        }
      };
      saveStore(store);
      return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
    }

    if (req.method === 'POST' && pathname === '/api/projects/select') {
      const body = await readJsonBody(req);
      const store = ensureStore();
      if (!store.projects.some((p) => p.id === body.projectId)) {
        return sendJson(res, 404, { error: 'Project not found' });
      }
      store.activeProjectId = body.projectId;
      saveStore(store);
      return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
    }

    if (req.method === 'POST' && pathname === '/api/projects') {
      const body = await readJsonBody(req);
      const store = ensureStore();
      const id = `dpr-${Date.now()}`;
      const baseAdt = Number(body.observedAdtVeh) || 24000;
      const sf = Number(body.seasonalFactor) || 1.04;
      const aadtVeh = Math.round(baseAdt * sf);
      const basePcu = Math.round(aadtVeh * 1.55);

      const newProj = {
        id,
        code: body.code || `NHAI/DPR/2026/NEW-${store.projects.length + 1}`,
        name: body.name || 'New Highway DPR Corridor Audit',
        corridorLengthKm: Number(body.corridorLengthKm) || 75.0,
        state: body.state || 'India',
        consultantFirm: body.consultantFirm || 'InfraTech DPR Consultants',
        consultantLead: body.consultantLead || 'Er. S. Deshpande',
        approvingOffice: body.approvingOffice || 'RO / PIU Office',
        projectDirector: body.projectDirector || 'Project Director (PIU)',
        authorityHead: 'CGM (Tech), NHAI HQ',
        milestoneName: 'Milestone 2: Draft DPR Traffic Validation',
        milestoneAmountCr: 2.50,
        baseYear: 2026,
        horizonYear: 2046,
        designLaneThresholdPcu: 40000,
        proposedLanes: 6,
        currentLanes: 4,
        surveys: [
          {
            id: 'SRV-01',
            stationName: body.stationName || 'Km 15+000 (Mainline Station)',
            statedLocation: body.stationName || 'Km 15+000 (Mainline Station)',
            coveredLocation: body.stationName || 'Km 15+000 (Mainline Station)',
            method: 'ATCC + Manual CVC',
            startDate: '2026-10-01',
            endDate: '2026-10-07',
            observationDays: Number(body.observationDays) || 7,
            observationHours: (Number(body.observationDays) || 7) * 24,
            observedAdtVeh: baseAdt,
            observedAdtPcu: Math.round(baseAdt * 1.5),
            vehicleClassesCovered: store.config.requiredVehicleClasses,
            seasonalAccounted: Boolean(body.seasonalBasis),
            seasonalNote: body.seasonalBasis || '',
            abnormalConditionsFlagged: true,
            abnormalConditionsDesc: 'Normal traffic observed.',
            statusNote: 'Initial survey submission.'
          }
        ],
        reconciliations: [
          {
            id: 'REC-01',
            corridorSegment: body.stationName || 'Km 15+000 Section',
            primarySource: 'DPR Survey',
            primaryAadtVeh: aadtVeh,
            secondarySource: 'Nearest Toll Plaza FASTag',
            secondaryAadtVeh: Math.round(aadtVeh * 0.85),
            tollExemptEstimateVeh: Math.round(aadtVeh * 0.08),
            competingRouteNote: '',
            periodDiffNote: 'Needs verification',
            explanationStatus: 'Partially Explained',
            explainedVarianceVeh: Math.round(aadtVeh * 0.08),
            unexplainedNote: 'Residual difference needs reconciliation.'
          }
        ],
        seasonalAdjustments: [
          {
            id: 'SEA-01',
            stationId: 'SRV-01',
            stationName: body.stationName || 'Km 15+000 (Mainline Station)',
            adtVeh: baseAdt,
            seasonalFactor: sf,
            aadtVeh,
            basisDataset: body.seasonalBasis || '',
            historicalYearsCovered: body.seasonalBasis ? 2 : 0,
            classWiseApplied: Boolean(body.seasonalBasis),
            supportingNotes: body.seasonalBasis || 'No historical seasonal dataset entered yet.'
          }
        ],
        forecastAudit: {
          baseYearAadtPcu: basePcu,
          dprDeterministicGrowthPct: Number(body.growthPct) || 6.5,
          baseYearSurveyLinked: Boolean(body.seasonalBasis),
          growthFactorSources: [
            { category: 'Combined Traffic', ratePct: Number(body.growthPct) || 6.5, elasticity: 1.05, sourceCited: body.growthSource || '', verified: Boolean(body.growthSource) }
          ],
          trafficComponentsSeparated: false,
          normalTrafficPct: 90,
          generatedTrafficPct: 10,
          developmentalTrafficPct: 0,
          competingCorridorsConsidered: false,
          competingCorridorNote: 'Pending competing corridor check.',
          assumptionsDocumented: true,
          sensitivityAnalysisPerformed: false,
          sensitivityNotes: 'Sensitivity check not yet attached.'
        },
        evidenceCards: [
          {
            id: 'EC-01',
            figureName: 'Base-Year AADT',
            figureValue: `${aadtVeh.toLocaleString()} veh/day (${basePcu.toLocaleString()} PCU)`,
            figureRole: 'base_aadt',
            source: `${body.observationDays || 7}-day count at ${body.stationName || 'Km 15+000'}`,
            transformation: `ADT ${baseAdt} × SF ${sf} = ${aadtVeh}`,
            assumption: body.seasonalBasis ? 'Toll seasonal index applied.' : '',
            owner: body.consultantLead || 'Er. S. Deshpande',
            checkResult: body.seasonalBasis ? 'Pass' : 'Incomplete',
            checkNotes: 'Initial card.'
          }
        ],
        findings: [],
        evidenceReports: [],
        governance: {
          proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
          signOffLedger: [],
          disclosureLog: [],
          finalApproved: false
        }
      };

      const autoFindings = runAutomatedDetectionSweep(newProj, store.config);
      newProj.findings.push(...autoFindings);
      store.projects.unshift(newProj);
      store.activeProjectId = id;
      saveStore(store);
      return sendJson(res, 201, { ok: true, projectId: id, state: buildStatePayload(store) });
    }

    const projectMatch = pathname.match(/^\/api\/projects\/([^/]+)(\/.*)?$/);
    if (projectMatch && req.method === 'POST') {
      const projectId = decodeURIComponent(projectMatch[1]);
      const subPath = projectMatch[2] || '';
      const store = ensureStore();
      const project = store.projects.find((p) => p.id === projectId);
      if (!project) return sendJson(res, 404, { error: 'Project not found' });
      const body = await readJsonBody(req);

      // Module 1: Survey Integrity
      if (subPath === '/surveys') {
        const idx = project.surveys.findIndex((s) => s.id === body.id);
        if (idx >= 0) {
          project.surveys[idx] = { ...project.surveys[idx], ...body };
        } else {
          project.surveys.push({ ...body, id: body.id || `SRV-${project.surveys.length + 1}` });
        }
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 2: Reconciliation
      if (subPath === '/reconciliations') {
        const idx = project.reconciliations.findIndex((r) => r.id === body.id);
        if (idx >= 0) {
          project.reconciliations[idx] = { ...project.reconciliations[idx], ...body };
        } else {
          project.reconciliations.push({ ...body, id: body.id || `REC-${project.reconciliations.length + 1}` });
        }
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 3: Seasonal Adjustment
      if (subPath === '/seasonal') {
        const idx = project.seasonalAdjustments.findIndex((sa) => sa.id === body.id);
        if (idx >= 0) {
          project.seasonalAdjustments[idx] = { ...project.seasonalAdjustments[idx], ...body };
        } else {
          project.seasonalAdjustments.push({ ...body, id: body.id || `SEA-${project.seasonalAdjustments.length + 1}` });
        }
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 4: Forecast Auditor
      if (subPath === '/forecast-audit') {
        project.forecastAudit = { ...project.forecastAudit, ...body };
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 6: Evidence Cards
      if (subPath === '/evidence-cards') {
        const idx = project.evidenceCards.findIndex((c) => c.id === body.id);
        if (idx >= 0) {
          project.evidenceCards[idx] = { ...project.evidenceCards[idx], ...body };
        } else {
          project.evidenceCards.push({
            ...body,
            id: body.id || `EC-${String(project.evidenceCards.length + 1).padStart(2, '0')}`
          });
        }
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 7: Automated Sweep & Manual Finding
      if (subPath === '/sweep') {
        const added = runAutomatedDetectionSweep(project, store.config);
        project.findings.push(...added);
        saveStore(store);
        return sendJson(res, 200, { ok: true, addedCount: added.length, added, state: buildStatePayload(store) });
      }

      if (subPath === '/findings') {
        const id = `FND-2026-${String(project.findings.length + 1).padStart(3, '0')}`;
        project.findings.push({
          id,
          title: body.title,
          description: body.description,
          severity: body.severity || 'Major',
          moduleOrigin: body.moduleOrigin || 'Manual Audit Review',
          linkedFigureId: body.linkedFigureId || '',
          ownerName: body.ownerName || project.consultantLead,
          ownerOrg: project.consultantFirm,
          createdAt: CURRENT_AUDIT_DATE,
          deadline: body.deadline || '2026-12-20',
          status: 'Open',
          consultantResponse: null,
          fieldVerification: null,
          reviewerDecision: null,
          riskAcceptance: null,
          history: [{ date: CURRENT_AUDIT_DATE, actor: body.actor || 'Lead Traffic Auditor', action: `Logged ${body.severity} finding ${id}.` }]
        });
        saveStore(store);
        return sendJson(res, 201, { ok: true, state: buildStatePayload(store) });
      }

      // Module 8: Finding Resolution Workflow with Separation of Duties
      const findingActionMatch = subPath.match(/^\/findings\/([^/]+)\/(respond|field-verify|review|accept-risk)$/);
      if (findingActionMatch) {
        const fid = decodeURIComponent(findingActionMatch[1]);
        const action = findingActionMatch[2];
        const finding = project.findings.find((f) => f.id === fid);
        if (!finding) return sendJson(res, 404, { error: 'Finding not found' });

        if (action === 'respond') {
          if (!['consultant', 'auditor'].includes(body.roleId)) {
            return sendJson(res, 403, { error: 'Only DPR Consultant can submit consultant responses.' });
          }
          finding.consultantResponse = {
            submittedBy: body.submittedBy || project.consultantLead,
            submittedAt: CURRENT_AUDIT_DATE,
            note: body.note,
            correctedValue: body.correctedValue || 'Unchanged',
            evidenceRef: body.evidenceRef || 'Attached dataset'
          };
          finding.status = 'Field Verification Pending';
          finding.history.push({
            date: CURRENT_AUDIT_DATE,
            actor: body.submittedBy || project.consultantLead,
            action: `Submitted response (${body.correctedValue || 'see note'}). Cannot self-close; routed to Field Verification.`
          });
        }

        if (action === 'field-verify') {
          if (body.roleId !== 'monitoring') {
            return sendJson(res, 403, { error: 'Separation of Duties: Only an independent Field Monitoring Officer can record ground verification.' });
          }
          finding.fieldVerification = {
            officerName: body.officerName || 'Sh. Vikramaditya Rao (Field Monitoring Officer)',
            visitDate: CURRENT_AUDIT_DATE,
            unannounced: body.unannounced !== false,
            recountHours: Number(body.recountHours) || 8,
            recountObservedVehPerHr: Number(body.recountObservedVehPerHr) || 1100,
            tollComparisonNote: body.tollComparisonNote,
            fixObservedInData: Boolean(body.fixObservedInData),
            photoRef: body.photoRef || `IMG_${fid}_FIELD.jpg`,
            verdict: body.fixObservedInData ? 'Verified on Ground' : 'Discrepancy Persists'
          };
          finding.status = 'Response Submitted';
          finding.history.push({
            date: CURRENT_AUDIT_DATE,
            actor: body.officerName || 'Field Monitoring Officer',
            action: `Unannounced ${finding.fieldVerification.recountHours}-hr recount (${finding.fieldVerification.verdict}). Forwarded to Independent Reviewer.`
          });
        }

        if (action === 'review') {
          if (body.roleId === 'consultant') {
            return sendJson(res, 403, { error: 'SEPARATION OF DUTIES VIOLATION: DPR Consultant cannot close or review their own finding!' });
          }
          if (!['reviewer', 'authority'].includes(body.roleId)) {
            return sendJson(res, 403, { error: 'Only an Independent Reviewer or Approving Authority can accept/reject responses.' });
          }
          const accepted = body.decision === 'Accepted';
          if (accepted && !finding.consultantResponse) {
            return sendJson(res, 400, { error: 'Cannot close finding before consultant submits evidence/response.' });
          }
          finding.reviewerDecision = {
            reviewerName: body.reviewerName || 'Dr. Anand Narayanan (Independent Reviewer)',
            decision: accepted ? 'Accepted' : 'Rejected',
            decidedAt: CURRENT_AUDIT_DATE,
            note: body.note || ''
          };
          finding.status = accepted ? 'Closed - Verified' : 'Rejected - Returned';
          finding.history.push({
            date: CURRENT_AUDIT_DATE,
            actor: body.reviewerName || 'Independent Reviewer',
            action: accepted ? `Verified & Closed finding ${fid}.` : `Rejected response and returned to consultant: ${body.note}`
          });
        }

        if (action === 'accept-risk') {
          if (body.roleId !== 'authority') {
            return sendJson(res, 403, { error: 'Only the Approving Authority (PD / CGM) can sign written Risk Acceptance.' });
          }
          if (finding.severity === 'Critical') {
            return sendJson(res, 400, { error: 'CRITICAL BLOCK: Critical findings CANNOT be risk-accepted or waived; base-year evidence must be fixed and verified.' });
          }
          finding.riskAcceptance = {
            acceptedBy: body.acceptedBy || project.projectDirector,
            role: body.role || 'Project Director (Approving Authority)',
            acceptedAt: CURRENT_AUDIT_DATE,
            rationale: body.rationale,
            varianceImpactPct: Number(body.varianceImpactPct) || 5.0
          };
          finding.status = 'Risk Accepted';
          project.governance.signOffLedger.push({
            id: `SIG-${project.governance.signOffLedger.length + 10}`,
            type: 'Written Risk Acceptance',
            officerName: finding.riskAcceptance.acceptedBy,
            role: finding.riskAcceptance.role,
            date: CURRENT_AUDIT_DATE,
            status: 'Active in Forecast',
            notes: `Accepted ${finding.id} risk (+${finding.riskAcceptance.varianceImpactPct}% uncertainty spread): ${body.rationale}`
          });
          finding.history.push({
            date: CURRENT_AUDIT_DATE,
            actor: finding.riskAcceptance.acceptedBy,
            action: `Signed written Risk Acceptance (+${finding.riskAcceptance.varianceImpactPct}% carried into Forecast Uncertainty Engine).`
          });
        }

        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      // Module 9: Lock Evidence Report
      if (subPath === '/reports/lock') {
        const report = buildEvidenceReportSnapshot(
          project,
          store.config,
          body.checkpoint || 'Checkpoint 2: Post-Audit Checks',
          body.lockedBy || 'Lead Traffic Auditor'
        );
        project.evidenceReports.push(report);
        saveStore(store);
        return sendJson(res, 201, { ok: true, report, state: buildStatePayload(store) });
      }

      // Module 10: Government Accountability Gate
      if (subPath === '/governance/approve') {
        if (body.roleId !== 'authority') {
          return sendJson(res, 403, { error: 'Only the Approving Authority (PD / CGM) can sign final DPR approval.' });
        }
        const gate = evaluateAccountabilityGate(project, store.config, CURRENT_AUDIT_DATE);
        if (!gate.approvalAllowed) {
          return sendJson(res, 403, {
            error: `APPROVAL GATE BLOCKED: ${gate.blockingReasons.join(' ')}`
          });
        }
        project.governance.finalApproved = true;
        project.governance.signOffLedger.push({
          id: `SIG-${project.governance.signOffLedger.length + 10}`,
          type: 'Final DPR Traffic Approval',
          officerName: body.officerName || project.projectDirector,
          role: body.role || 'Approving Authority (PD / CGM)',
          date: CURRENT_AUDIT_DATE,
          status: 'Approved',
          notes: body.notes || 'All Critical findings closed; Major risks accounted in Uncertainty Range & Evidence Report.'
        });
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }

      if (subPath === '/governance/disclose') {
        project.governance.disclosureLog.push({
          target: body.target || 'Oversight Body & Public Disclosure Portal',
          status: 'Disclosed',
          lastSent: CURRENT_AUDIT_DATE
        });
        saveStore(store);
        return sendJson(res, 200, { ok: true, state: buildStatePayload(store) });
      }
    }

    if (req.method === 'GET') {
      return serveStatic(pathname, res);
    }

    sendJson(res, 404, { error: 'Endpoint not found' });
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`TrafficTrace server listening at http://localhost:${PORT}`);
  });
}

export { server };
