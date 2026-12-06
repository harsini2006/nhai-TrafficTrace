import { esc, severityBadge, statusBadge, escalationBadge, placeholderDisclaimer, simpleGuide } from './helpers.js';
import { renderUncertaintyFanChart } from '../charts.js';

export function renderOverview(project, state, navigate) {
  const { gate, uncertainty, surveys, reconciliations, seasonalAdjustments, evidenceCards, forecastAudit } = project.computed;

  const surveyPassCount = surveys.filter((s) => s.overallStatus === 'PASS').length;
  const recPassCount = reconciliations.filter((r) => r.status === 'PASS').length;
  const seaPassCount = seasonalAdjustments.filter((s) => s.status === 'PASS').length;
  const eligibleCards = evidenceCards.filter((c) => c.canEnterForecast).length;

  return `
    <div class="page-header">
      <div>
        <h1>${esc(project.name)}</h1>
        <div class="page-subtitle">
          <span class="mono">${esc(project.code)}</span> • ${esc(project.corridorLengthKm)} km • ${esc(project.state)} •
          Consultant: <strong>${esc(project.consultantFirm)}</strong> (${esc(project.consultantLead)}) •
          Office: <strong>${esc(project.approvingOffice)}</strong>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary" data-action="run-sweep">Run Automated Audit Sweep</button>
        <button class="btn btn-outline" data-nav="evidenceReport">View / Lock Evidence Report</button>
      </div>
    </div>

    ${placeholderDisclaimer(state.config)}

    ${simpleGuide(
      'Checks where every highway traffic number came from — from roadside counts and toll logs to future 20-year predictions.',
      'Bad traffic numbers lead to wasted money (building too many lanes) or sudden traffic jams and broken roads (building too few lanes).',
      'Runs 4 steps in order: 1) Analyse raw data, 2) Detect gaps as numbered findings, 3) Resolve & verify fixes on the ground, 4) Enforce payment holds and lock final reports.'
    )}

    ${
      gate.approvalAllowed
        ? `<div class="notice notice-success"><div><strong>APPROVAL GATE CLEAR:</strong> Zero open Critical findings and zero unaccepted Major findings. Ready for Checkpoint 3 sign-off.</div></div>`
        : `<div class="notice notice-danger"><div><strong>DPR APPROVAL &amp; PAYMENT BLOCKED:</strong> ${gate.blockingReasons.map(esc).join(' ')}</div></div>`
    }

    <div class="grid-4" style="margin-bottom:16px;">
      <div class="kpi-card">
        <div class="kpi-label">Approval Gate</div>
        <div class="kpi-value" style="font-size:17px;color:${gate.approvalAllowed ? 'var(--success)' : 'var(--danger)'};">
          ${esc(gate.approvalStatusLabel)}
        </div>
        <div class="kpi-note">${gate.counts.openCritical} Critical open • ${gate.counts.openMajorUnaccepted} Major unaccepted</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Consultant Milestone Payment</div>
        <div class="kpi-value" style="font-size:17px;color:${gate.paymentHold ? 'var(--danger)' : 'var(--success)'};">
          ${gate.paymentHold ? 'ON HOLD' : 'ELIGIBLE'}
        </div>
        <div class="kpi-note">₹${esc(project.milestoneAmountCr)} Cr (${esc(project.milestoneName)})</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Evidence Card Gate</div>
        <div class="kpi-value">${eligibleCards}/${evidenceCards.length}</div>
        <div class="kpi-note">${gate.counts.blockedCards} blocked from entering forecast</div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">Year-10 P50 vs DPR Forecast</div>
        <div class="kpi-value" style="color:${uncertainty.planningImpacts.yr10RevenueGapPct < 0 ? 'var(--warn)' : 'var(--navy)'};">
          ${uncertainty.planningImpacts.yr10RevenueGapPct}%
        </div>
        <div class="kpi-note">P50: ${uncertainty.planningImpacts.yr10P50Pcu.toLocaleString()} vs DPR ${uncertainty.planningImpacts.yr10DetPcu.toLocaleString()} PCU</div>
      </div>
    </div>

    <!-- Integrated Evidence-to-Forecast & Audit-to-Accountability Chain -->
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Integrated 4-Stage Evidence-to-Accountability Pipeline</h2>
        <span class="badge badge-info">Click any module to inspect &amp; edit</span>
      </div>
      <div class="grid-4">
        <div style="border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-alt);">
          <div style="font-weight:700;color:var(--navy);margin-bottom:8px;">Stage 1: Analyse</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
            <a href="#" data-nav="surveyChecker" style="color:var(--primary);text-decoration:none;font-weight:600;">1. Survey Integrity: ${surveyPassCount}/${surveys.length} Pass</a>
            <a href="#" data-nav="reconciliation" style="color:var(--primary);text-decoration:none;font-weight:600;">2. Multi-Source Reconciliation: ${recPassCount}/${reconciliations.length} Pass</a>
            <a href="#" data-nav="seasonalValidator" style="color:var(--primary);text-decoration:none;font-weight:600;">3. Seasonal Adjustment: ${seaPassCount}/${seasonalAdjustments.length} Pass</a>
            <a href="#" data-nav="forecastAuditor" style="color:var(--primary);text-decoration:none;font-weight:600;">4. Forecast Auditor: ${forecastAudit.passedCount}/${forecastAudit.totalCount} Checks</a>
            <a href="#" data-nav="uncertaintyEngine" style="color:var(--primary);text-decoration:none;font-weight:600;">5. Uncertainty Range: ±${uncertainty.effectiveStdDevPct}% σ</a>
          </div>
        </div>

        <div style="border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-alt);">
          <div style="font-weight:700;color:var(--navy);margin-bottom:8px;">Stage 2: Detect</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
            <a href="#" data-nav="evidenceCards" style="color:var(--primary);text-decoration:none;font-weight:600;">6. Evidence Cards: ${eligibleCards} Verified / ${gate.counts.blockedCards} Blocked</a>
            <a href="#" data-nav="findingsEngine" style="color:var(--primary);text-decoration:none;font-weight:600;">7. Numbered Findings: ${gate.counts.total} Logged</a>
            <div style="margin-top:4px;font-size:12px;color:var(--text-muted);">
              ${gate.counts.openCritical} Critical • ${gate.counts.openMajorUnaccepted} Major • ${gate.counts.overdue} Overdue
            </div>
          </div>
        </div>

        <div style="border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-alt);">
          <div style="font-weight:700;color:var(--navy);margin-bottom:8px;">Stage 3: Resolve</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
            <a href="#" data-nav="resolutionTracker" style="color:var(--primary);text-decoration:none;font-weight:600;">8. Resolution &amp; Field Tracker</a>
            <div>Closed &amp; Verified: <strong>${gate.counts.closed}</strong></div>
            <div>Risk Accepted (Written): <strong>${gate.counts.riskAccepted}</strong></div>
            <div style="font-size:12px;color:var(--text-muted);">Consultant cannot self-close findings.</div>
          </div>
        </div>

        <div style="border:1px solid var(--border);border-radius:8px;padding:12px;background:var(--surface-alt);">
          <div style="font-weight:700;color:var(--navy);margin-bottom:8px;">Stage 4: Enforce</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
            <a href="#" data-nav="evidenceReport" style="color:var(--primary);text-decoration:none;font-weight:600;">9. Locked Reports: ${project.evidenceReports.length}</a>
            <a href="#" data-nav="accountabilityGate" style="color:var(--primary);text-decoration:none;font-weight:600;">10. Accountability Gate &amp; Pattern</a>
            <div>Sign-Offs Recorded: <strong>${project.governance.signOffLedger.length}</strong></div>
            <div>Payment Hold: <strong>${gate.paymentHold ? 'ACTIVE' : 'CLEARED'}</strong></div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Forecast Uncertainty vs DPR Single-Point</h2>
          <a href="#" data-nav="uncertaintyEngine" class="btn btn-outline btn-sm">Open Module 5</a>
        </div>
        ${renderUncertaintyFanChart(uncertainty, project)}
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Active Findings &amp; Escalation Status</h2>
          <a href="#" data-nav="resolutionTracker" class="btn btn-outline btn-sm">Open Tracker</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID &amp; Gap</th>
                <th>Severity</th>
                <th>Status &amp; Escalation</th>
              </tr>
            </thead>
            <tbody>
              ${gate.enrichedFindings
                .map(
                  (f) => `
                <tr>
                  <td>
                    <div class="mono" style="font-weight:700;font-size:12px;">${esc(f.id)}</div>
                    <div>${esc(f.title)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);">Owner: ${esc(f.ownerName)} • Due: ${esc(f.deadline)}</div>
                  </td>
                  <td>${severityBadge(f.severity)}</td>
                  <td>
                    <div style="display:flex;flex-direction:column;gap:4px;">
                      ${statusBadge(f.status)}
                      ${escalationBadge(f.escalation)}
                    </div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Quick Plain-English Guide to Highway Terms</h2>
      </div>
      <div class="grid-3" style="font-size:12.5px;">
        <div><strong>DPR (Detailed Project Report):</strong> The master planning report prepared by engineers before widening or building a highway.</div>
        <div><strong>ADT vs AADT:</strong> <em>ADT</em> is a short 7-day traffic count; <em>AADT</em> adjusts that week for festivals/seasons to estimate the full year's daily average.</div>
        <div><strong>PCU (Passenger Car Unit):</strong> Converts big trucks, buses, and bikes into "car-sized" road-space units (e.g., 1 heavy truck ≈ 3 to 4.5 cars).</div>
        <div><strong>Evidence Card:</strong> A 5-part receipt attached to every number showing who counted it, where, when, and what math changed it.</div>
        <div><strong>P10 / P50 / P90 Range:</strong> Instead of guessing one single number for 2046, P10–P90 shows the realistic low, middle, and high traffic range.</div>
        <div><strong>Separation of Duties:</strong> The consultant who made the mistake cannot mark it "Fixed" — an independent officer must recount on the road first.</div>
      </div>
    </div>
  `;
}
