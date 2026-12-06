import { esc } from './views/helpers.js';
import { renderOverview } from './views/overview.js';
import {
  renderSurveyChecker,
  renderReconciliation,
  renderSeasonalValidator,
  renderForecastAuditor,
  renderUncertaintyEngine
} from './views/analyseModules.js';
import {
  renderEvidenceCards,
  renderFindingsEngine,
  renderResolutionTracker
} from './views/detectResolveModules.js';
import {
  renderEvidenceReport,
  renderAccountabilityGate
} from './views/enforceModules.js';

const NAV_ITEMS = [
  { section: 'Command Center', items: [{ id: 'overview', num: '0', label: 'Audit Overview & Pipeline', stage: 'overview' }] },
  {
    section: 'Stage 1: Analyse (Core)',
    items: [
      { id: 'surveyChecker', num: '1', label: 'Survey Integrity Checker', stage: 'analyse' },
      { id: 'reconciliation', num: '2', label: 'Multi-Source Reconciliation', stage: 'analyse' },
      { id: 'seasonalValidator', num: '3', label: 'Seasonal Adjustment', stage: 'analyse' },
      { id: 'forecastAuditor', num: '4', label: 'Traffic Forecast Auditor', stage: 'analyse' },
      { id: 'uncertaintyEngine', num: '5', label: 'Forecast Uncertainty', stage: 'analyse' }
    ]
  },
  {
    section: 'Stage 2: Detect (Accountability)',
    items: [
      { id: 'evidenceCards', num: '6', label: 'Evidence Card Builder', stage: 'detect' },
      { id: 'findingsEngine', num: '7', label: 'Findings & Detection', stage: 'detect' }
    ]
  },
  {
    section: 'Stage 3: Resolve (Ground Truth)',
    items: [{ id: 'resolutionTracker', num: '8', label: 'Resolution & Field Tracker', stage: 'resolve' }]
  },
  {
    section: 'Stage 4: Enforce (Governance)',
    items: [
      { id: 'evidenceReport', num: '9', label: 'Evidence Report Generator', stage: 'enforce' },
      { id: 'accountabilityGate', num: '10', label: 'Accountability Gate & Pattern', stage: 'enforce' }
    ]
  }
];

let appState = null;
let activeView = 'overview';
let activeRoleId = 'auditor';

const els = {
  projectSelect: document.getElementById('project-select'),
  roleSelect: document.getElementById('role-select'),
  pipelineStrip: document.getElementById('pipeline-strip'),
  sidebar: document.getElementById('sidebar'),
  main: document.getElementById('main-content'),
  modalRoot: document.getElementById('modal-root'),
  toastRoot: document.getElementById('toast-root'),
  btnNewProject: document.getElementById('btn-new-project'),
  btnResetDemo: document.getElementById('btn-reset-demo')
};

function toast(msg, type = 'info') {
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = msg;
  els.toastRoot.appendChild(div);
  setTimeout(() => div.remove(), 4800);
}

async function api(url, method = 'GET', body = null) {
  const opts = { method, headers: {} };
  if (body !== null) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(url, opts);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function getActiveProject() {
  return appState.projects.find((p) => p.id === appState.activeProjectId) || appState.projects[0];
}

function getActiveRole() {
  return appState.roles.find((r) => r.id === activeRoleId) || appState.roles[0];
}

function navigate(viewId) {
  activeView = viewId;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTopSelectors() {
  els.projectSelect.innerHTML = appState.projects
    .map((p) => `<option value="${esc(p.id)}" ${p.id === appState.activeProjectId ? 'selected' : ''}>${esc(p.code)} — ${esc(p.name.slice(0, 46))}</option>`)
    .join('');

  els.roleSelect.innerHTML = appState.roles
    .map((r) => `<option value="${esc(r.id)}" ${r.id === activeRoleId ? 'selected' : ''}>${esc(r.label)}</option>`)
    .join('');
}

function renderPipelineStrip(project) {
  const { gate, surveys, evidenceCards, forecastAudit } = project.computed;
  const currentItem = NAV_ITEMS.flatMap((s) => s.items).find((i) => i.id === activeView);
  const activeStage = currentItem?.stage || 'overview';

  const stages = [
    {
      id: 'analyse',
      num: '1',
      label: 'Analyse',
      meta: `${surveys.filter((s) => s.overallStatus === 'PASS').length}/${surveys.length} surveys • ${forecastAudit.passedCount}/${forecastAudit.totalCount} forecast`,
      target: 'surveyChecker'
    },
    {
      id: 'detect',
      num: '2',
      label: 'Detect',
      meta: `${evidenceCards.filter((c) => c.canEnterForecast).length}/${evidenceCards.length} cards • ${gate.counts.total} findings`,
      target: 'findingsEngine'
    },
    {
      id: 'resolve',
      num: '3',
      label: 'Resolve',
      meta: `${gate.counts.closed} closed • ${gate.counts.overdue} overdue`,
      target: 'resolutionTracker'
    },
    {
      id: 'enforce',
      num: '4',
      label: 'Enforce',
      meta: `${project.evidenceReports.length} locked • ${gate.approvalAllowed ? 'Gate Clear' : 'Gate Blocked'}`,
      target: 'accountabilityGate'
    }
  ];

  els.pipelineStrip.innerHTML = `
    <div class="stages-row">
      ${stages
        .map(
          (st, idx) => `
        ${idx > 0 ? '<span class="stage-arrow">&rarr;</span>' : ''}
        <div class="stage-pill ${activeStage === st.id ? 'active' : ''}" data-nav="${st.target}">
          <div class="stage-num">${st.num}</div>
          <div>
            <div class="stage-label">${st.label}</div>
            <div class="stage-meta">${esc(st.meta)}</div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
    <div class="gate-banner-mini">
      <span class="badge ${gate.approvalAllowed ? 'badge-pass' : 'badge-blocked'}">${esc(gate.approvalStatusLabel)}</span>
      <span class="badge ${gate.paymentHold ? 'badge-hold' : 'badge-pass'}">${gate.paymentHold ? 'PAYMENT ON HOLD' : 'PAYMENT ELIGIBLE'}</span>
    </div>
  `;
}

function getModuleBadge(id, project) {
  const c = project.computed;
  if (id === 'surveyChecker') {
    const fails = c.surveys.filter((s) => s.overallStatus !== 'PASS').length;
    return fails ? `<span class="badge badge-critical">${fails}</span>` : `<span class="badge badge-pass">OK</span>`;
  }
  if (id === 'reconciliation') {
    const fails = c.reconciliations.filter((r) => r.status !== 'PASS').length;
    return fails ? `<span class="badge badge-warn">${fails}</span>` : `<span class="badge badge-pass">OK</span>`;
  }
  if (id === 'seasonalValidator') {
    const fails = c.seasonalAdjustments.filter((s) => s.status !== 'PASS').length;
    return fails ? `<span class="badge badge-critical">${fails}</span>` : `<span class="badge badge-pass">OK</span>`;
  }
  if (id === 'forecastAuditor') {
    return `<span class="badge ${c.forecastAudit.overallPass ? 'badge-pass' : 'badge-warn'}">${c.forecastAudit.passedCount}/${c.forecastAudit.totalCount}</span>`;
  }
  if (id === 'evidenceCards') {
    return c.gate.counts.blockedCards ? `<span class="badge badge-critical">${c.gate.counts.blockedCards} Blk</span>` : `<span class="badge badge-pass">OK</span>`;
  }
  if (id === 'findingsEngine') {
    return `<span class="badge badge-neutral">${c.gate.counts.total}</span>`;
  }
  if (id === 'resolutionTracker') {
    return c.gate.counts.overdue ? `<span class="badge badge-critical">${c.gate.counts.overdue} Late</span>` : `<span class="badge badge-neutral">${c.gate.counts.closed}</span>`;
  }
  if (id === 'evidenceReport') {
    return `<span class="badge badge-info">${project.evidenceReports.length}</span>`;
  }
  if (id === 'accountabilityGate') {
    return c.gate.approvalAllowed ? `<span class="badge badge-pass">Clear</span>` : `<span class="badge badge-blocked">Hold</span>`;
  }
  return '';
}

function renderSidebar(project) {
  els.sidebar.innerHTML = NAV_ITEMS.map(
    (sec) => `
    <div>
      <div class="nav-section-title">${esc(sec.section)}</div>
      ${sec.items
        .map(
          (item) => `
        <div class="nav-item ${activeView === item.id ? 'active' : ''}" data-nav="${item.id}">
          <div class="nav-left">
            <span class="mod-num">${item.num}</span>
            <span>${esc(item.label)}</span>
          </div>
          ${getModuleBadge(item.id, project)}
        </div>
      `
        )
        .join('')}
    </div>
  `
  ).join('');
}

function renderMain(project) {
  const role = getActiveRole();
  switch (activeView) {
    case 'surveyChecker':
      els.main.innerHTML = renderSurveyChecker(project, appState);
      break;
    case 'reconciliation':
      els.main.innerHTML = renderReconciliation(project, appState);
      break;
    case 'seasonalValidator':
      els.main.innerHTML = renderSeasonalValidator(project, appState);
      break;
    case 'forecastAuditor':
      els.main.innerHTML = renderForecastAuditor(project, appState);
      break;
    case 'uncertaintyEngine':
      els.main.innerHTML = renderUncertaintyEngine(project, appState);
      break;
    case 'evidenceCards':
      els.main.innerHTML = renderEvidenceCards(project, appState);
      break;
    case 'findingsEngine':
      els.main.innerHTML = renderFindingsEngine(project, appState);
      break;
    case 'resolutionTracker':
      els.main.innerHTML = renderResolutionTracker(project, appState, role);
      break;
    case 'evidenceReport':
      els.main.innerHTML = renderEvidenceReport(project, appState);
      break;
    case 'accountabilityGate':
      els.main.innerHTML = renderAccountabilityGate(project, appState, role);
      break;
    default:
      els.main.innerHTML = renderOverview(project, appState, navigate);
  }
}

function render() {
  if (!appState) return;
  const project = getActiveProject();
  renderTopSelectors();
  renderPipelineStrip(project);
  renderSidebar(project);
  renderMain(project);
}

// Modal Helper
function openModal(title, bodyHtml, onSubmit) {
  els.modalRoot.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2>${esc(title)}</h2>
        <button class="btn btn-outline btn-sm" id="modal-close-btn">Close</button>
      </div>
      <form id="modal-form">
        ${bodyHtml}
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;border-top:1px solid var(--border);padding-top:12px;">
          <button type="button" class="btn btn-outline" id="modal-cancel-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save &amp; Run Checks</button>
        </div>
      </form>
    </div>
  `;
  els.modalRoot.classList.remove('hidden');

  const close = () => {
    els.modalRoot.classList.add('hidden');
    els.modalRoot.innerHTML = '';
  };
  document.getElementById('modal-close-btn').onclick = close;
  document.getElementById('modal-cancel-btn').onclick = close;
  document.getElementById('modal-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await onSubmit(new FormData(e.target), e.target);
      close();
    } catch (err) {
      toast(err.message, 'error');
    }
  };
}

// Modal Openers
function showNewProjectModal() {
  openModal(
    'Create New DPR Corridor Audit',
    `
      <div class="form-grid">
        <div class="field"><label>DPR Code</label><input name="code" value="NHAI/DPR/2026/KA-066" required /></div>
        <div class="field"><label>State / Region</label><input name="state" value="Karnataka" required /></div>
      </div>
      <div class="field"><label>Highway Corridor Name</label><input name="name" value="NH-66 Kundapura–Karwar 4-Laning DPR" required /></div>
      <div class="form-grid">
        <div class="field"><label>Consultant Firm</label><input name="consultantFirm" value="Deccan Infra Advisory Pvt. Ltd." required /></div>
        <div class="field"><label>Consultant Traffic Lead</label><input name="consultantLead" value="Er. Vivek Hegde" required /></div>
        <div class="field"><label>Approving Office</label><input name="approvingOffice" value="RO Bengaluru / PIU-Karwar" required /></div>
        <div class="field"><label>Primary Station Name</label><input name="stationName" value="Km 118+400 (Honnavar)" required /></div>
        <div class="field"><label>Survey Duration (Days)</label><input type="number" name="observationDays" value="5" min="1" max="30" required /></div>
        <div class="field"><label>Observed ADT (veh/day)</label><input type="number" name="observedAdtVeh" value="22400" required /></div>
        <div class="field"><label>Seasonal Factor</label><input type="number" step="0.01" name="seasonalFactor" value="1.12" required /></div>
        <div class="field"><label>DPR Forecast CAGR (%)</label><input type="number" step="0.1" name="growthPct" value="7.1" required /></div>
      </div>
      <div class="field"><label>Seasonal Factor Historical Basis (leave blank to trigger Critical gap)</label><input name="seasonalBasis" placeholder="e.g., Honnavar Toll 24-mo ETC index" /></div>
      <div class="field"><label>Growth Factor Source (leave blank to trigger Major gap)</label><input name="growthSource" placeholder="e.g., Karnataka Economic Survey GSDP" /></div>
    `,
    async (fd) => {
      const payload = Object.fromEntries(fd.entries());
      const res = await api('/api/projects', 'POST', payload);
      appState = res.state;
      toast('New DPR Audit created and initial automated sweep executed.', 'success');
      activeView = 'overview';
      render();
    }
  );
}

function showSurveyModal(project, surveyId = null) {
  const existing = surveyId ? project.surveys.find((s) => s.id === surveyId) : null;
  const reqClasses = appState.config.requiredVehicleClasses;
  const covered = new Set(existing?.vehicleClassesCovered || reqClasses);

  openModal(
    existing ? `Edit Survey ${existing.id}` : 'Add Survey Station',
    `
      <div class="form-grid">
        <div class="field"><label>Station Name</label><input name="stationName" value="${esc(existing?.stationName || 'Km 55+000 (New Station)')}" required /></div>
        <div class="field"><label>Method</label><input name="method" value="${esc(existing?.method || 'ATCC + Manual CVC')}" required /></div>
        <div class="field"><label>Stated Location in DPR</label><input name="statedLocation" value="${esc(existing?.statedLocation || 'Km 55+000 (Mainline)')}" required /></div>
        <div class="field"><label>Actual Covered Location</label><input name="coveredLocation" value="${esc(existing?.coveredLocation || 'Km 55+000 (Mainline)')}" required /></div>
        <div class="field"><label>Observation Days</label><input type="number" name="observationDays" value="${existing?.observationDays ?? 7}" required /></div>
        <div class="field"><label>Observation Hours</label><input type="number" name="observationHours" value="${existing?.observationHours ?? 168}" required /></div>
        <div class="field"><label>Observed ADT (Veh/day)</label><input type="number" name="observedAdtVeh" value="${existing?.observedAdtVeh ?? 25000}" required /></div>
        <div class="field"><label>Observed ADT (PCU/day)</label><input type="number" name="observedAdtPcu" value="${existing?.observedAdtPcu ?? 39000}" required /></div>
      </div>
      <div class="field">
        <label>Vehicle Classes Captured</label>
        <div class="checkbox-grid">
          ${reqClasses
            .map(
              (c) => `<label class="checkbox-item"><input type="checkbox" name="vc" value="${esc(c)}" ${covered.has(c) ? 'checked' : ''}/> ${esc(c)}</label>`
            )
            .join('')}
        </div>
      </div>
      <div class="form-grid">
        <label class="checkbox-item"><input type="checkbox" name="seasonalAccounted" ${existing?.seasonalAccounted ? 'checked' : ''}/> Seasonal Variation Accounted</label>
        <label class="checkbox-item"><input type="checkbox" name="abnormalConditionsFlagged" ${existing?.abnormalConditionsFlagged ? 'checked' : ''}/> Abnormal Conditions Checked/Logged</label>
      </div>
      <div class="field" style="margin-top:8px;"><label>Seasonal Note</label><input name="seasonalNote" value="${esc(existing?.seasonalNote || '')}" /></div>
      <div class="field"><label>Abnormal Conditions Log</label><input name="abnormalConditionsDesc" value="${esc(existing?.abnormalConditionsDesc || '')}" /></div>
    `,
    async (fd, form) => {
      const vc = [...form.querySelectorAll('input[name="vc"]:checked')].map((el) => el.value);
      const payload = {
        id: existing?.id,
        stationName: fd.get('stationName'),
        method: fd.get('method'),
        statedLocation: fd.get('statedLocation'),
        coveredLocation: fd.get('coveredLocation'),
        startDate: existing?.startDate || '2026-11-01',
        endDate: existing?.endDate || '2026-11-07',
        observationDays: Number(fd.get('observationDays')),
        observationHours: Number(fd.get('observationHours')),
        observedAdtVeh: Number(fd.get('observedAdtVeh')),
        observedAdtPcu: Number(fd.get('observedAdtPcu')),
        vehicleClassesCovered: vc,
        seasonalAccounted: form.querySelector('input[name="seasonalAccounted"]').checked,
        abnormalConditionsFlagged: form.querySelector('input[name="abnormalConditionsFlagged"]').checked,
        seasonalNote: fd.get('seasonalNote'),
        abnormalConditionsDesc: fd.get('abnormalConditionsDesc')
      };
      const res = await api(`/api/projects/${project.id}/surveys`, 'POST', payload);
      appState = res.state;
      toast('Survey Integrity checks updated.', 'success');
      render();
    }
  );
}

function showReconciliationModal(project, recId = null) {
  const existing = recId ? project.reconciliations.find((r) => r.id === recId) : null;
  openModal(
    existing ? `Update Reconciliation ${existing.id}` : 'Add Multi-Source Comparison',
    `
      <div class="field"><label>Corridor Segment</label><input name="corridorSegment" value="${esc(existing?.corridorSegment || '')}" required /></div>
      <div class="form-grid">
        <div class="field"><label>Primary Source</label><input name="primarySource" value="${esc(existing?.primarySource || 'DPR CVC Survey')}" required /></div>
        <div class="field"><label>Primary AADT (veh/day)</label><input type="number" name="primaryAadtVeh" value="${existing?.primaryAadtVeh ?? 25000}" required /></div>
        <div class="field"><label>Secondary Source (Toll/FASTag/MoRTH)</label><input name="secondarySource" value="${esc(existing?.secondarySource || 'FASTag Toll Log')}" required /></div>
        <div class="field"><label>Secondary AADT (veh/day)</label><input type="number" name="secondaryAadtVeh" value="${existing?.secondaryAadtVeh ?? 21000}" required /></div>
        <div class="field"><label>Explained Variance (veh/day)</label><input type="number" name="explainedVarianceVeh" value="${existing?.explainedVarianceVeh ?? 0}" required /></div>
        <div class="field"><label>Toll-Exempt Estimate (veh/day)</label><input type="number" name="tollExemptEstimateVeh" value="${existing?.tollExemptEstimateVeh ?? 0}" required /></div>
      </div>
      <div class="field">
        <label>Explanation Status</label>
        <select name="explanationStatus">
          ${['Fully Explained', 'Partially Explained', 'Unexplained']
            .map((opt) => `<option ${existing?.explanationStatus === opt ? 'selected' : ''}>${opt}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field"><label>Competing Routes / Toll-Exempt Note</label><textarea name="competingRouteNote">${esc(existing?.competingRouteNote || '')}</textarea></div>
      <div class="field"><label>Period Differences &amp; Audit Note</label><textarea name="unexplainedNote">${esc(existing?.unexplainedNote || '')}</textarea></div>
    `,
    async (fd) => {
      const payload = {
        id: existing?.id,
        corridorSegment: fd.get('corridorSegment'),
        primarySource: fd.get('primarySource'),
        primaryAadtVeh: Number(fd.get('primaryAadtVeh')),
        secondarySource: fd.get('secondarySource'),
        secondaryAadtVeh: Number(fd.get('secondaryAadtVeh')),
        explainedVarianceVeh: Number(fd.get('explainedVarianceVeh')),
        tollExemptEstimateVeh: Number(fd.get('tollExemptEstimateVeh')),
        explanationStatus: fd.get('explanationStatus'),
        competingRouteNote: fd.get('competingRouteNote'),
        periodDiffNote: existing?.periodDiffNote || 'Updated during audit',
        unexplainedNote: fd.get('unexplainedNote')
      };
      const res = await api(`/api/projects/${project.id}/reconciliations`, 'POST', payload);
      appState = res.state;
      toast('Reconciliation saved & recalculated.', 'success');
      render();
    }
  );
}

function showSeasonalModal(project, seaId = null) {
  const existing = seaId ? project.seasonalAdjustments.find((s) => s.id === seaId) : null;
  openModal(
    existing ? `Validate Seasonal Factor ${existing.id}` : 'Add Seasonal Adjustment',
    `
      <div class="form-grid">
        <div class="field"><label>Station Name</label><input name="stationName" value="${esc(existing?.stationName || '')}" required /></div>
        <div class="field"><label>Observed ADT (veh/day)</label><input type="number" name="adtVeh" value="${existing?.adtVeh ?? 20000}" required /></div>
        <div class="field"><label>Seasonal Factor (SF)</label><input type="number" step="0.01" name="seasonalFactor" value="${existing?.seasonalFactor ?? 1.05}" required /></div>
        <div class="field"><label>Reported AADT (veh/day)</label><input type="number" name="aadtVeh" value="${existing?.aadtVeh ?? 21000}" required /></div>
        <div class="field"><label>Historical Dataset Citation</label><input name="basisDataset" value="${esc(existing?.basisDataset || '')}" placeholder="e.g., Toll Plaza 36-Month ETC Index" /></div>
        <div class="field"><label>Historical Years Covered</label><input type="number" name="historicalYearsCovered" value="${existing?.historicalYearsCovered ?? 0}" min="0" /></div>
      </div>
      <label class="checkbox-item" style="margin-bottom:10px;"><input type="checkbox" name="classWiseApplied" ${existing?.classWiseApplied ? 'checked' : ''}/> Separate Class-Wise Factors Applied (Passenger vs Freight)</label>
      <div class="field"><label>Supporting Notes</label><textarea name="supportingNotes">${esc(existing?.supportingNotes || '')}</textarea></div>
    `,
    async (fd, form) => {
      const payload = {
        id: existing?.id,
        stationId: existing?.stationId || 'SRV-01',
        stationName: fd.get('stationName'),
        adtVeh: Number(fd.get('adtVeh')),
        seasonalFactor: Number(fd.get('seasonalFactor')),
        aadtVeh: Number(fd.get('aadtVeh')),
        basisDataset: fd.get('basisDataset'),
        historicalYearsCovered: Number(fd.get('historicalYearsCovered')),
        classWiseApplied: form.querySelector('input[name="classWiseApplied"]').checked,
        supportingNotes: fd.get('supportingNotes')
      };
      const res = await api(`/api/projects/${project.id}/seasonal`, 'POST', payload);
      appState = res.state;
      toast('Seasonal Adjustment validated.', 'success');
      render();
    }
  );
}

function showForecastAuditModal(project) {
  const a = project.forecastAudit;
  openModal(
    'Edit Traffic Forecast Audit Parameters',
    `
      <div class="form-grid">
        <div class="field"><label>Base-Year AADT (PCU/day)</label><input type="number" name="baseYearAadtPcu" value="${a.baseYearAadtPcu}" required /></div>
        <div class="field"><label>DPR Deterministic CAGR (%)</label><input type="number" step="0.1" name="dprDeterministicGrowthPct" value="${a.dprDeterministicGrowthPct}" required /></div>
        <div class="field"><label>Normal Traffic (%)</label><input type="number" name="normalTrafficPct" value="${a.normalTrafficPct}" required /></div>
        <div class="field"><label>Generated Traffic (%)</label><input type="number" name="generatedTrafficPct" value="${a.generatedTrafficPct}" required /></div>
        <div class="field"><label>Developmental Traffic (%)</label><input type="number" name="developmentalTrafficPct" value="${a.developmentalTrafficPct}" required /></div>
      </div>
      <div class="checkbox-grid" style="margin-bottom:10px;">
        <label class="checkbox-item"><input type="checkbox" name="baseYearSurveyLinked" ${a.baseYearSurveyLinked ? 'checked' : ''}/> Base-Year Supported by Survey</label>
        <label class="checkbox-item"><input type="checkbox" name="trafficComponentsSeparated" ${a.trafficComponentsSeparated ? 'checked' : ''}/> Normal/Gen/Dev Separated</label>
        <label class="checkbox-item"><input type="checkbox" name="competingCorridorsConsidered" ${a.competingCorridorsConsidered ? 'checked' : ''}/> Competing Corridors Modeled</label>
        <label class="checkbox-item"><input type="checkbox" name="assumptionsDocumented" ${a.assumptionsDocumented ? 'checked' : ''}/> Assumptions Documented</label>
        <label class="checkbox-item"><input type="checkbox" name="sensitivityAnalysisPerformed" ${a.sensitivityAnalysisPerformed ? 'checked' : ''}/> Sensitivity Analysis Done</label>
      </div>
      <div class="field"><label>Competing Corridor Notes</label><textarea name="competingCorridorNote">${esc(a.competingCorridorNote)}</textarea></div>
      <div class="field"><label>Sensitivity Analysis Notes</label><textarea name="sensitivityNotes">${esc(a.sensitivityNotes)}</textarea></div>
    `,
    async (fd, form) => {
      const payload = {
        baseYearAadtPcu: Number(fd.get('baseYearAadtPcu')),
        dprDeterministicGrowthPct: Number(fd.get('dprDeterministicGrowthPct')),
        normalTrafficPct: Number(fd.get('normalTrafficPct')),
        generatedTrafficPct: Number(fd.get('generatedTrafficPct')),
        developmentalTrafficPct: Number(fd.get('developmentalTrafficPct')),
        baseYearSurveyLinked: form.querySelector('input[name="baseYearSurveyLinked"]').checked,
        trafficComponentsSeparated: form.querySelector('input[name="trafficComponentsSeparated"]').checked,
        competingCorridorsConsidered: form.querySelector('input[name="competingCorridorsConsidered"]').checked,
        assumptionsDocumented: form.querySelector('input[name="assumptionsDocumented"]').checked,
        sensitivityAnalysisPerformed: form.querySelector('input[name="sensitivityAnalysisPerformed"]').checked,
        competingCorridorNote: fd.get('competingCorridorNote'),
        sensitivityNotes: fd.get('sensitivityNotes')
      };
      const res = await api(`/api/projects/${project.id}/forecast-audit`, 'POST', payload);
      appState = res.state;
      toast('Forecast Audit & Uncertainty bands recalculated.', 'success');
      render();
    }
  );
}

function showEvidenceCardModal(project, cardId = null) {
  const existing = cardId ? project.evidenceCards.find((c) => c.id === cardId) : null;
  openModal(
    existing ? `Edit Evidence Card ${existing.id}` : 'Create Evidence Card',
    `
      <div class="form-grid">
        <div class="field"><label>Figure Name</label><input name="figureName" value="${esc(existing?.figureName || '')}" required /></div>
        <div class="field"><label>Figure Value</label><input name="figureValue" value="${esc(existing?.figureValue || '')}" required /></div>
      </div>
      <div class="field">
        <label>Role in Forecast</label>
        <select name="figureRole">
          <option value="base_aadt" ${existing?.figureRole === 'base_aadt' ? 'selected' : ''}>Base-Year AADT</option>
          <option value="growth_rate" ${existing?.figureRole === 'growth_rate' ? 'selected' : ''}>Growth Rate</option>
          <option value="generated_split" ${existing?.figureRole === 'generated_split' ? 'selected' : ''}>Generated / Developmental Split</option>
        </select>
      </div>
      <div class="field"><label>1. Source (Dataset, Dates &amp; Locations)</label><textarea name="source">${esc(existing?.source || '')}</textarea></div>
      <div class="field"><label>2. Transformation (Adjustment, Factor &amp; Basis)</label><textarea name="transformation">${esc(existing?.transformation || '')}</textarea></div>
      <div class="field"><label>3. Assumption (Judgement &amp; Stated Origin)</label><textarea name="assumption">${esc(existing?.assumption || '')}</textarea></div>
      <div class="form-grid">
        <div class="field"><label>4. Owner (Named Party)</label><input name="owner" value="${esc(existing?.owner || project.consultantLead)}" /></div>
        <div class="field">
          <label>5. Check Result</label>
          <select name="checkResult">
            ${['Pass', 'Fail', 'Incomplete'].map((s) => `<option ${existing?.checkResult === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field"><label>Check Notes</label><input name="checkNotes" value="${esc(existing?.checkNotes || '')}" /></div>
    `,
    async (fd) => {
      const payload = { id: existing?.id, ...Object.fromEntries(fd.entries()) };
      const res = await api(`/api/projects/${project.id}/evidence-cards`, 'POST', payload);
      appState = res.state;
      toast('Evidence Card updated & forecast entry gate evaluated.', 'success');
      render();
    }
  );
}

function showConfigModal() {
  const c = appState.config;
  openModal(
    'Calibrate IRC 2026 & NHAI Placeholder Thresholds',
    `
      <div class="notice notice-warn"><div>${esc(c.thresholdStatus)}. Adjust thresholds below to simulate how audit flags and escalations react once final IRC 2026 clauses are adopted.</div></div>
      <div class="form-grid">
        <div class="field"><label>Minimum Survey Days</label><input type="number" name="surveyMinDays" value="${c.surveyMinDays}" min="1" max="30" required /></div>
        <div class="field"><label>Reconciliation Warn Variance (%)</label><input type="number" step="0.5" name="reconciliationVarianceWarnPct" value="${c.reconciliationVarianceWarnPct}" required /></div>
        <div class="field"><label>Reconciliation Fail Variance (%)</label><input type="number" step="0.5" name="reconciliationVarianceFailPct" value="${c.reconciliationVarianceFailPct}" required /></div>
        <div class="field"><label>Seasonal Factor Min</label><input type="number" step="0.01" name="seasonalFactorMin" value="${c.seasonalFactorMin}" required /></div>
        <div class="field"><label>Seasonal Factor Max</label><input type="number" step="0.01" name="seasonalFactorMax" value="${c.seasonalFactorMax}" required /></div>
        <div class="field"><label>Tier 1 Escalation (Days Overdue)</label><input type="number" name="tier1DaysOverdue" value="${c.escalationRules.tier1DaysOverdue}" required /></div>
        <div class="field"><label>Tier 2 Escalation (Days Overdue)</label><input type="number" name="tier2DaysOverdue" value="${c.escalationRules.tier2DaysOverdue}" required /></div>
        <div class="field"><label>Tier 3 Escalation (Days Overdue)</label><input type="number" name="tier3DaysOverdue" value="${c.escalationRules.tier3DaysOverdue}" required /></div>
      </div>
    `,
    async (fd) => {
      const res = await api('/api/config', 'POST', Object.fromEntries(fd.entries()));
      appState = res.state;
      toast('Placeholder thresholds updated and re-evaluated.', 'success');
      render();
    }
  );
}

function showTraceCardModal(project, cardId) {
  const card = project.evidenceCards.find((c) => c.id === cardId);
  if (!card) return;
  const ev = project.computed.evidenceCards.find((e) => e.id === cardId);
  const linkedFindings = (project.findings || []).filter((f) => f.linkedFigureId === cardId);
  const fieldVisits = linkedFindings.filter((f) => f.fieldVerification);

  els.modalRoot.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2>End-to-End Lineage Trace — ${esc(card.id)}</h2>
        <button class="btn btn-outline btn-sm" id="modal-close-btn">Close</button>
      </div>
      <div style="font-size:13px;">
        <div class="notice ${ev?.canEnterForecast ? 'notice-success' : 'notice-danger'}">
          <div><strong>${esc(card.figureName)} (${esc(card.figureValue)}):</strong> ${esc(ev?.gateLabel || '')}</div>
        </div>
        <div class="timeline">
          <div class="timeline-item"><strong>1. Field / Raw Source:</strong> ${esc(card.source || 'MISSING — untraceable to observation')}</div>
          <div class="timeline-item"><strong>2. Mathematical Transformation:</strong> ${esc(card.transformation || 'MISSING')}</div>
          <div class="timeline-item"><strong>3. Assumptions:</strong> ${esc(card.assumption || 'MISSING')}</div>
          <div class="timeline-item"><strong>4. Responsible Owner:</strong> ${esc(card.owner || 'MISSING')}</div>
          <div class="timeline-item"><strong>5. Linked Findings (${linkedFindings.length}):</strong> ${
            linkedFindings.length
              ? linkedFindings.map((f) => `${esc(f.id)} [${esc(f.severity)} — ${esc(f.status)}]`).join('; ')
              : 'None'
          }</div>
          <div class="timeline-item"><strong>6. Independent Field Recounts (${fieldVisits.length}):</strong> ${
            fieldVisits.length
              ? fieldVisits.map((f) => `${esc(f.fieldVerification.officerName)} on ${esc(f.fieldVerification.visitDate)} (${esc(f.fieldVerification.verdict)})`).join('; ')
              : 'No unannounced field visit logged for this card yet.'
          }</div>
          <div class="timeline-item"><strong>7. Locked Evidence Reports (${project.evidenceReports.length}):</strong> ${
            project.evidenceReports.length
              ? project.evidenceReports.map((r) => `${esc(r.reportNumber)} (${esc(r.version)} — ${esc(r.checkpoint)})`).join('; ')
              : 'Not yet locked.'
          }</div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:12px;">
        <button type="button" class="btn btn-primary" id="modal-cancel-btn">Done</button>
      </div>
    </div>
  `;
  els.modalRoot.classList.remove('hidden');
  const close = () => {
    els.modalRoot.classList.add('hidden');
    els.modalRoot.innerHTML = '';
  };
  document.getElementById('modal-close-btn').onclick = close;
  document.getElementById('modal-cancel-btn').onclick = close;
}

function showNewFindingModal(project) {
  openModal(
    'Log Numbered Audit Finding',
    `
      <div class="field"><label>Finding Title</label><input name="title" required placeholder="e.g., Missing 12-hr night count on Km 62 station" /></div>
      <div class="field"><label>Detailed Gap Description</label><textarea name="description" required></textarea></div>
      <div class="form-grid">
        <div class="field">
          <label>Severity</label>
          <select name="severity">
            <option>Critical</option>
            <option selected>Major</option>
            <option>Minor</option>
            <option>Info</option>
          </select>
        </div>
        <div class="field"><label>Linked Evidence Card ID</label><input name="linkedFigureId" value="${esc(project.evidenceCards[0]?.id || '')}" /></div>
        <div class="field"><label>Named Owner</label><input name="ownerName" value="${esc(project.consultantLead)}" required /></div>
        <div class="field"><label>Deadline (YYYY-MM-DD)</label><input type="date" name="deadline" value="2026-12-20" required /></div>
      </div>
    `,
    async (fd) => {
      const res = await api(`/api/projects/${project.id}/findings`, 'POST', Object.fromEntries(fd.entries()));
      appState = res.state;
      toast('Numbered finding created.', 'success');
      render();
    }
  );
}

function showFindingActionModal(project, fid, action) {
  const f = project.findings.find((x) => x.id === fid);
  const role = getActiveRole();

  if (action === 'respond') {
    openModal(
      `Consultant Response — ${fid}`,
      `
        <div class="notice notice-info"><div>Submitting evidence does <strong>not</strong> close the finding. It routes to Field Verification &amp; Independent Review.</div></div>
        <div class="field"><label>Submitted By</label><input name="submittedBy" value="${esc(project.consultantLead)}" required /></div>
        <div class="field"><label>Corrected Figure / Value</label><input name="correctedValue" value="${esc(f.consultantResponse?.correctedValue || '')}" required placeholder="e.g., Revised AADT 20,450 veh/day" /></div>
        <div class="field"><label>Evidence Reference / Uploaded File</label><input name="evidenceRef" value="${esc(f.consultantResponse?.evidenceRef || '')}" required placeholder="e.g., Revised_7Day_ATCC_Km84.csv" /></div>
        <div class="field"><label>Response Notes</label><textarea name="note" required>${esc(f.consultantResponse?.note || '')}</textarea></div>
      `,
      async (fd) => {
        const res = await api(`/api/projects/${project.id}/findings/${fid}/respond`, 'POST', {
          roleId: role.id,
          ...Object.fromEntries(fd.entries())
        });
        appState = res.state;
        toast(`Response logged for ${fid}; routed to Field Verification.`, 'success');
        render();
      }
    );
  }

  if (action === 'field-verify') {
    openModal(
      `Unannounced Field Verification — ${fid}`,
      `
        <div class="form-grid">
          <div class="field"><label>Field Monitoring Officer</label><input name="officerName" value="Sh. Vikramaditya Rao (Field Monitoring Officer)" required /></div>
          <div class="field"><label>Sample Recount Hours</label><input type="number" name="recountHours" value="12" required /></div>
          <div class="field"><label>Observed Hourly Volume (veh/hr)</label><input type="number" name="recountObservedVehPerHr" value="910" required /></div>
          <div class="field"><label>Geo-Tagged Photo Ref</label><input name="photoRef" value="IMG_${fid}_RECOUNT_20261206.jpg" required /></div>
        </div>
        <div class="field"><label>Toll / FASTag Reconciliation Note</label><textarea name="tollComparisonNote" required>Recounted 12 hours unannounced; compared against nearest plaza FASTag hourly logs.</textarea></div>
        <label class="checkbox-item"><input type="checkbox" name="fixObservedInData" checked /> Consultant's fix verified in revised count data</label>
      `,
      async (fd, form) => {
        const res = await api(`/api/projects/${project.id}/findings/${fid}/field-verify`, 'POST', {
          roleId: role.id,
          officerName: fd.get('officerName'),
          recountHours: Number(fd.get('recountHours')),
          recountObservedVehPerHr: Number(fd.get('recountObservedVehPerHr')),
          photoRef: fd.get('photoRef'),
          tollComparisonNote: fd.get('tollComparisonNote'),
          fixObservedInData: form.querySelector('input[name="fixObservedInData"]').checked
        });
        appState = res.state;
        toast(`Field recount recorded for ${fid}.`, 'success');
        render();
      }
    );
  }

  if (action === 'review-accept' || action === 'review-reject') {
    const decision = action === 'review-accept' ? 'Accepted' : 'Rejected';
    openModal(
      `Independent Reviewer Decision (${decision}) — ${fid}`,
      `
        <div class="field"><label>Independent Reviewer Name</label><input name="reviewerName" value="Dr. Anand Narayanan (Independent Reviewer)" required /></div>
        <div class="field"><label>Written Decision Rationale</label><textarea name="note" required>${decision === 'Accepted' ? 'Consultant evidence and field monitoring recount verified. Finding closed.' : 'Response insufficient; returned to consultant for corrected survey evidence.'}</textarea></div>
      `,
      async (fd) => {
        const res = await api(`/api/projects/${project.id}/findings/${fid}/review`, 'POST', {
          roleId: role.id,
          decision,
          ...Object.fromEntries(fd.entries())
        });
        appState = res.state;
        toast(`${fid} ${decision === 'Accepted' ? 'verified & closed' : 'rejected and returned to consultant'}.`, 'success');
        render();
      }
    );
  }

  if (action === 'accept-risk') {
    openModal(
      `Written Risk Acceptance (Major Finding) — ${fid}`,
      `
        <div class="notice notice-warn"><div>Accepted risks are permanently recorded with officer name/date and <strong>carried directly into the Forecast Uncertainty Range</strong>.</div></div>
        <div class="form-grid">
          <div class="field"><label>Accepting Official Name</label><input name="acceptedBy" value="${esc(project.projectDirector)}" required /></div>
          <div class="field"><label>Official Role</label><input name="role" value="Project Director (Approving Authority)" required /></div>
        </div>
        <div class="field"><label>Uncertainty Variance Spread Impact (%)</label><input type="number" step="0.5" name="varianceImpactPct" value="6.5" required /></div>
        <div class="field"><label>Written Risk Acceptance Rationale</label><textarea name="rationale" required>Accepted residual forecast risk in writing; variance carried into P10–P90 band and Evidence Report.</textarea></div>
      `,
      async (fd) => {
        const res = await api(`/api/projects/${project.id}/findings/${fid}/accept-risk`, 'POST', {
          roleId: role.id,
          ...Object.fromEntries(fd.entries())
        });
        appState = res.state;
        toast(`Risk accepted in writing for ${fid}; Uncertainty Range updated.`, 'success');
        render();
      }
    );
  }
}

function showLockReportModal(project) {
  openModal(
    'Lock Immutable Evidence Report Checkpoint',
    `
      <div class="notice notice-info"><div>Once locked, this numbered report receives a cryptographic SHA-256 fingerprint and cannot be edited afterwards.</div></div>
      <div class="field">
        <label>Checkpoint Stage</label>
        <select name="checkpoint">
          <option>Checkpoint 1: Post-Survey</option>
          <option selected>Checkpoint 2: Post-Audit Checks</option>
          <option>Checkpoint 3: Final Sign-Off</option>
        </select>
      </div>
      <div class="field"><label>Locked By (Name &amp; Role)</label><input name="lockedBy" value="${esc(getActiveRole().label)}" required /></div>
    `,
    async (fd) => {
      const res = await api(`/api/projects/${project.id}/reports/lock`, 'POST', Object.fromEntries(fd.entries()));
      appState = res.state;
      toast(`Locked ${res.report.reportNumber} (${res.report.version}) • SHA-256: ${res.report.sha256.slice(0, 14)}...`, 'success');
      render();
    }
  );
}

// Event Delegation
document.addEventListener('click', async (e) => {
  const navEl = e.target.closest('[data-nav]');
  if (navEl) {
    e.preventDefault();
    navigate(navEl.dataset.nav);
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;

  const action = actionEl.dataset.action;
  const id = actionEl.dataset.id;
  const project = getActiveProject();
  const role = getActiveRole();

  try {
    if (action === 'run-sweep') {
      const res = await api(`/api/projects/${project.id}/sweep`, 'POST', {});
      appState = res.state;
      toast(res.addedCount > 0 ? `Audit sweep added ${res.addedCount} new finding(s).` : 'Audit sweep complete: no unlogged gaps detected.', res.addedCount ? 'info' : 'success');
      render();
    } else if (action === 'open-survey-modal') {
      showSurveyModal(project, null);
    } else if (action === 'edit-survey') {
      showSurveyModal(project, id);
    } else if (action === 'open-rec-modal') {
      showReconciliationModal(project, null);
    } else if (action === 'edit-rec') {
      showReconciliationModal(project, id);
    } else if (action === 'open-sea-modal') {
      showSeasonalModal(project, null);
    } else if (action === 'edit-sea') {
      showSeasonalModal(project, id);
    } else if (action === 'edit-forecast-audit') {
      showForecastAuditModal(project);
    } else if (action === 'open-card-modal') {
      showEvidenceCardModal(project, null);
    } else if (action === 'edit-card') {
      showEvidenceCardModal(project, id);
    } else if (action === 'trace-card') {
      showTraceCardModal(project, id);
    } else if (action === 'open-config-modal') {
      showConfigModal();
    } else if (action === 'open-finding-modal') {
      showNewFindingModal(project);
    } else if (action === 'respond-finding') {
      showFindingActionModal(project, id, 'respond');
    } else if (action === 'field-verify-finding') {
      showFindingActionModal(project, id, 'field-verify');
    } else if (action === 'review-accept' || action === 'review-reject') {
      showFindingActionModal(project, id, action);
    } else if (action === 'accept-risk') {
      showFindingActionModal(project, id, 'accept-risk');
    } else if (action === 'open-lock-report-modal') {
      showLockReportModal(project);
    } else if (action === 'print-report') {
      window.print();
    } else if (action === 'download-report-json') {
      const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${project.id}-evidence-report.json`;
      a.click();
    } else if (action === 'approve-dpr') {
      const res = await api(`/api/projects/${project.id}/governance/approve`, 'POST', {
        roleId: role.id,
        officerName: project.projectDirector,
        role: role.label
      });
      appState = res.state;
      toast('Final DPR Traffic Approval signed and recorded!', 'success');
      render();
    } else if (action === 'disclose-report') {
      const res = await api(`/api/projects/${project.id}/governance/disclose`, 'POST', {
        target: 'Oversight Body & Public Disclosure Portal'
      });
      appState = res.state;
      toast('Evidence Report routed to Oversight Body & Public Disclosure log.', 'success');
      render();
    }
  } catch (err) {
    toast(err.message, 'error');
  }
});

els.projectSelect.addEventListener('change', async (e) => {
  try {
    const res = await api('/api/projects/select', 'POST', { projectId: e.target.value });
    appState = res.state;
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
});

els.roleSelect.addEventListener('change', (e) => {
  activeRoleId = e.target.value;
  toast(`Switched active role to ${getActiveRole().label}`, 'info');
  render();
});

els.btnNewProject.addEventListener('click', showNewProjectModal);

els.btnResetDemo.addEventListener('click', async () => {
  try {
    const res = await api('/api/reset', 'POST', {});
    appState = res.state;
    toast('Sample DPR datasets reset to initial state.', 'success');
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
});

async function init() {
  try {
    appState = await api('/api/state');
    render();
  } catch (err) {
    els.main.innerHTML = `<div class="notice notice-danger">Failed to load TrafficTrace backend: ${esc(err.message)}</div>`;
  }
}

init();
