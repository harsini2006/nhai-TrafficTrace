import { esc, severityBadge, statusBadge, simpleGuide } from './helpers.js';

export function renderEvidenceReport(project) {
  const { gate, uncertainty, evidenceCards } = project.computed;
  const reports = project.evidenceReports || [];
  const latest = reports[reports.length - 1];
  const fieldFindings = (project.findings || []).filter((f) => f.fieldVerification);
  const acceptedRisks = (project.findings || []).filter((f) => f.riskAcceptance);

  return `
    <div class="page-header no-print">
      <div>
        <h1>9. Evidence Report Generator</h1>
        <div class="page-subtitle">
          Produces one locked, numbered, SHA-256 verified record at three checkpoints (Post-Survey, Post-Audit Checks, Final Sign-Off). Anyone reading it can trace any forecast figure back to a field observation without asking the consultant.
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary" data-action="open-lock-report-modal">Lock New Checkpoint Version</button>
        <button class="btn btn-outline" data-action="print-report">Print / Save PDF</button>
        <button class="btn btn-outline" data-action="download-report-json">Export JSON Record</button>
      </div>
    </div>

    ${simpleGuide(
      'Packages every traffic number, field photo, finding, and official sign-off into one permanent, tamper-proof report.',
      'Years later, anyone reviewing the highway project can trace a traffic forecast straight back to roadside counts without calling the consultant.',
      'Locks a numbered snapshot at 3 stages (Post-Survey, Post-Audit, Final Sign-Off) with a unique SHA-256 digital seal so past versions can never be silently altered.'
    )}

    <!-- Locked Checkpoint Registry -->
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Locked Report Versions &amp; Change History</h2>
        <span class="badge badge-info">${reports.length} Locked Version(s)</span>
      </div>
      ${
        reports.length
          ? `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Report No. &amp; Version</th>
                    <th>Checkpoint</th>
                    <th>Locked By &amp; Timestamp</th>
                    <th>SHA-256 Fingerprint (Immutable)</th>
                    <th>Change History vs Previous</th>
                  </tr>
                </thead>
                <tbody>
                  ${reports
                    .map(
                      (r) => `
                    <tr>
                      <td class="mono"><strong>${esc(r.reportNumber)}</strong> (${esc(r.version)})</td>
                      <td><span class="badge badge-closed">${esc(r.checkpoint)}</span></td>
                      <td>${esc(r.lockedBy)}<div class="mono" style="font-size:11.5px;color:var(--text-muted);">${esc(r.lockedAt)}</div></td>
                      <td class="mono" style="font-size:11px;word-break:break-all;max-width:220px;">${esc(r.sha256)}</td>
                      <td style="font-size:12.5px;">${esc(r.changesFromPrev)}</td>
                    </tr>
                  `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          : `<div class="notice notice-warn"><div>No checkpoint version has been locked yet for this DPR. Click <strong>Lock New Checkpoint Version</strong> to create an immutable numbered record.</div></div>`
      }
    </div>

    <!-- Live Complete 7-Section Evidence Report Preview -->
    <div class="card">
      <div class="card-header" style="border-bottom:2px solid var(--navy);padding-bottom:10px;">
        <div>
          <h2 class="card-title" style="font-size:17px;">TRAFFICTRACE EVIDENCE REPORT — ${esc(project.code)}</h2>
          <div style="font-size:12.5px;color:var(--text-muted);">${esc(project.name)} • ${latest ? `Latest Lock: ${esc(latest.reportNumber)} (${esc(latest.version)})` : 'Draft Preview (Not Yet Locked)'}</div>
        </div>
        <span class="badge ${latest ? 'badge-closed' : 'badge-warn'}">${latest ? 'IMMUTABLE LOCK PRESENT' : 'UNLOCKED DRAFT PREVIEW'}</span>
      </div>

      <!-- 1. Figure Register with Evidence Cards -->
      <h3 style="margin:14px 0 8px;color:var(--navy);">Section 1. Figure Register &amp; Evidence Cards</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Card</th>
              <th>Figure &amp; Value</th>
              <th>Source (Dates &amp; Locations)</th>
              <th>Transformation &amp; Assumption</th>
              <th>Owner &amp; Check</th>
            </tr>
          </thead>
          <tbody>
            ${(project.evidenceCards || [])
              .map((c, idx) => {
                const ev = evidenceCards[idx];
                return `
                <tr>
                  <td class="mono"><strong>${esc(c.id)}</strong></td>
                  <td><strong>${esc(c.figureName)}</strong><div class="mono">${esc(c.figureValue)}</div></td>
                  <td>${esc(c.source || 'MISSING')}</td>
                  <td><strong>Trans:</strong> ${esc(c.transformation || 'MISSING')}<br><strong>Assump:</strong> ${esc(c.assumption || 'MISSING')}</td>
                  <td>${esc(c.owner)}<br><span class="badge ${ev.canEnterForecast ? 'badge-pass' : 'badge-fail'}">${esc(ev.gateLabel)}</span></td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <!-- 2. Findings Log -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 2. Findings Log (Owner, Deadline, Response &amp; Closure)</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID &amp; Severity</th>
              <th>Finding</th>
              <th>Owner &amp; Deadline</th>
              <th>Consultant Response</th>
              <th>Closing Proof / Closed By</th>
            </tr>
          </thead>
          <tbody>
            ${(project.findings || [])
              .map(
                (f) => `
              <tr>
                <td><span class="mono"><strong>${esc(f.id)}</strong></span><br>${severityBadge(f.severity)} ${statusBadge(f.status)}</td>
                <td>${esc(f.title)}</td>
                <td>${esc(f.ownerName)}<br><span class="mono">${esc(f.deadline)}</span></td>
                <td>${f.consultantResponse ? `${esc(f.consultantResponse.correctedValue)} (${esc(f.consultantResponse.evidenceRef)})` : '—'}</td>
                <td>${f.reviewerDecision ? `${esc(f.reviewerDecision.decision)} by ${esc(f.reviewerDecision.reviewerName)} (${esc(f.reviewerDecision.decidedAt)})` : f.riskAcceptance ? `Risk Accepted by ${esc(f.riskAcceptance.acceptedBy)}` : 'Open'}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <!-- 3. Field Verification -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 3. Independent Field Verification (Visits, Recounts, Photos &amp; Reconciliation)</h3>
      ${
        fieldFindings.length
          ? `<div class="table-wrap"><table><thead><tr><th>Finding</th><th>Monitoring Officer &amp; Date</th><th>Recount</th><th>Toll / FASTag Reconciliation</th><th>Photo &amp; Verdict</th></tr></thead><tbody>
              ${fieldFindings
                .map(
                  (f) => `
                <tr>
                  <td class="mono">${esc(f.id)}</td>
                  <td>${esc(f.fieldVerification.officerName)}<br><span class="mono">${esc(f.fieldVerification.visitDate)}</span></td>
                  <td class="mono">${f.fieldVerification.recountHours} hrs @ ${f.fieldVerification.recountObservedVehPerHr} veh/hr</td>
                  <td>${esc(f.fieldVerification.tollComparisonNote)}</td>
                  <td><span class="mono">${esc(f.fieldVerification.photoRef)}</span><br><strong>${esc(f.fieldVerification.verdict)}</strong></td>
                </tr>
              `
                )
                .join('')}
            </tbody></table></div>`
          : '<p style="color:var(--text-muted);">No field monitoring visits logged yet.</p>'
      }

      <!-- 4. Forecast Range & Assumptions -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 4. Forecast Range &amp; Key Assumptions</h3>
      <div class="grid-3">
        <div class="kpi-card">
          <div class="kpi-label">Base Year PCU</div>
          <div class="kpi-value">${uncertainty.basePcu.toLocaleString()}</div>
          <div class="kpi-note">DPR Growth: ${uncertainty.dprGrowthPct}% p.a.</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Year-10 Calibrated Range</div>
          <div class="kpi-value" style="font-size:17px;">${uncertainty.planningImpacts.yr10P10Pcu.toLocaleString()} – ${uncertainty.planningImpacts.yr10P90Pcu.toLocaleString()}</div>
          <div class="kpi-note">P50: ${uncertainty.planningImpacts.yr10P50Pcu.toLocaleString()} vs DPR ${uncertainty.planningImpacts.yr10DetPcu.toLocaleString()} PCU</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Lane Expansion Window</div>
          <div class="kpi-value" style="font-size:17px;">${esc(uncertainty.planningImpacts.p10CrossYear)} – ${esc(uncertainty.planningImpacts.p90CrossYear)}</div>
          <div class="kpi-note">Bias: ${uncertainty.totalMedianBiasPct}% | Spread σ: ±${uncertainty.effectiveStdDevPct}%</div>
        </div>
      </div>

      <!-- 5. Accepted Risks -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 5. Accepted Risks &amp; Named Approving Officials</h3>
      ${
        acceptedRisks.length
          ? `<ul>${acceptedRisks
              .map(
                (f) =>
                  `<li><strong>${esc(f.id)}</strong> (${esc(f.title)}): Accepted by <strong>${esc(f.riskAcceptance.acceptedBy)}</strong> (${esc(f.riskAcceptance.role)}) on ${esc(f.riskAcceptance.acceptedAt)}. Rationale: ${esc(f.riskAcceptance.rationale)}</li>`
              )
              .join('')}</ul>`
          : '<p style="color:var(--text-muted);">No risks accepted on this DPR.</p>'
      }

      <!-- 6. Sign-Offs -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 6. Sign-Off Ledger (Names, Roles &amp; Dates)</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Action Type</th><th>Officer Name &amp; Role</th><th>Date</th><th>Notes</th></tr></thead>
          <tbody>
            ${
              project.governance.signOffLedger.length
                ? project.governance.signOffLedger
                    .map(
                      (s) => `
                  <tr>
                    <td class="mono">${esc(s.id)}</td>
                    <td><strong>${esc(s.type)}</strong></td>
                    <td>${esc(s.officerName)}<div style="font-size:11.5px;color:var(--text-muted);">${esc(s.role)}</div></td>
                    <td class="mono">${esc(s.date)}</td>
                    <td>${esc(s.notes)}</td>
                  </tr>
                `
                    )
                    .join('')
                : '<tr><td colspan="5" style="color:var(--text-muted);">No sign-offs recorded yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>

      <!-- 7. Change History Between Versions -->
      <h3 style="margin:18px 0 8px;color:var(--navy);">Section 7. Change History Between Locked Versions</h3>
      ${
        reports.length
          ? `<div class="timeline">
              ${reports
                .map(
                  (r) => `
                <div class="timeline-item">
                  <span class="mono"><strong>${esc(r.version)}</strong> (${esc(r.reportNumber)})</span> •
                  <strong>${esc(r.checkpoint)}</strong> — ${esc(r.changesFromPrev)}
                </div>
              `
                )
                .join('')}
            </div>`
          : '<p style="color:var(--text-muted);">No locked checkpoint versions recorded yet.</p>'
      }
    </div>
  `;
}

export function renderAccountabilityGate(project, state, activeRole) {
  const { gate } = project.computed;
  const pattern = state.patternReport;

  return `
    <div class="page-header">
      <div>
        <h1>10. Government Accountability Gate</h1>
        <div class="page-subtitle">
          Makes the approving side answerable: enforces hard Approval &amp; Payment Milestone holds on open Critical findings, logs every waiver/sign-off by name, routes disclosure, and publishes a cross-project quarterly Pattern Report.
        </div>
      </div>
      <span class="badge badge-info">Active Role: ${esc(activeRole.label)}</span>
    </div>

    ${simpleGuide(
      'Holds approving officials and consultants accountable by blocking project sign-off and milestone payments whenever Critical gaps are still open.',
      'Finding a bad traffic number does nothing if officials can quietly ignore it and release crores in payments anyway.',
      'Blocks approval while Critical issues exist, puts consultant fees on hold, logs every official waiver by name, and compares repeat offenders in a quarterly Pattern Report.'
    )}

    <div class="notice notice-warn">
      <div><strong>Governance Scope Note:</strong> ${esc(project.governance.proposedContractClausesNote)}</div>
    </div>

    <div class="grid-2">
      <!-- Gate 1: Approval Gate & Payment Hold -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">DPR Approval Gate &amp; Payment Milestone Hold</h2>
          <span class="badge ${gate.approvalAllowed ? 'badge-pass' : 'badge-blocked'}">${esc(gate.approvalStatusLabel)}</span>
        </div>

        <div class="check-row ${gate.counts.openCritical === 0 ? 'pass' : 'fail'}">
          <div>
            <strong>Critical Finding Gate (Blocks Approval &amp; Payment)</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">Open Critical Findings: ${gate.counts.openCritical}</div>
          </div>
          <span class="badge ${gate.counts.openCritical === 0 ? 'badge-pass' : 'badge-critical'}">${gate.counts.openCritical === 0 ? 'CLEAR' : 'BLOCKED'}</span>
        </div>

        <div class="check-row ${gate.counts.openMajorUnaccepted === 0 ? 'pass' : 'fail'}">
          <div>
            <strong>Major Finding Gate (Requires Fix or Written Risk Acceptance)</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">Unaccepted Open Major Findings: ${gate.counts.openMajorUnaccepted}</div>
          </div>
          <span class="badge ${gate.counts.openMajorUnaccepted === 0 ? 'badge-pass' : 'badge-major'}">${gate.counts.openMajorUnaccepted === 0 ? 'CLEAR' : 'BLOCKED'}</span>
        </div>

        <div class="check-row ${!gate.paymentHold ? 'pass' : 'fail'}">
          <div>
            <strong>Milestone Payment Hold</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">${esc(gate.paymentStatusLabel)}</div>
          </div>
          <span class="badge ${!gate.paymentHold ? 'badge-pass' : 'badge-hold'}">${gate.paymentHold ? 'PAYMENT ON HOLD' : 'RELEASE ELIGIBLE'}</span>
        </div>

        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-success" data-action="approve-dpr" ${activeRole.id === 'authority' && !project.governance.finalApproved ? '' : 'disabled title="Switch role to Approving Authority (PD / CGM)"'}>
            ${project.governance.finalApproved ? 'DPR Approved &amp; Recorded' : 'Sign Final DPR Approval'}
          </button>
          <button class="btn btn-outline" data-action="disclose-report">Route to Oversight &amp; Public Disclosure</button>
        </div>
        ${
          !gate.approvalAllowed
            ? `<div style="font-size:12px;color:var(--danger);margin-top:8px;">Clicking Sign Final DPR Approval while blocked is strictly rejected by the backend Gatekeeper.</div>`
            : ''
        }
      </div>

      <!-- Named Sign-Off & Disclosure -->
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Named Sign-Offs &amp; Disclosure Routing</h2>
        </div>
        <div class="table-wrap" style="margin-bottom:12px;">
          <table>
            <thead><tr><th>Type</th><th>Officer &amp; Role</th><th>Date</th></tr></thead>
            <tbody>
              ${
                project.governance.signOffLedger.length
                  ? project.governance.signOffLedger
                      .map(
                        (s) => `
                    <tr>
                      <td><strong>${esc(s.type)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${esc(s.notes)}</div></td>
                      <td>${esc(s.officerName)}<div style="font-size:11.5px;color:var(--text-muted);">${esc(s.role)}</div></td>
                      <td class="mono">${esc(s.date)}</td>
                    </tr>
                  `
                      )
                      .join('')
                  : '<tr><td colspan="3" style="color:var(--text-muted);">No sign-offs or waivers recorded yet.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <h3 style="font-size:13px;margin:10px 0 6px;color:var(--navy);">Oversight &amp; Public Disclosure Log</h3>
        ${(project.governance.disclosureLog || [])
          .map(
            (d) => `
          <div style="display:flex;justify-content:space-between;padding:6px 8px;border:1px solid var(--border);border-radius:6px;margin-bottom:6px;font-size:12.5px;">
            <span>${esc(d.target)}</span>
            <span class="badge badge-info">${esc(d.status)} (${esc(d.lastSent)})</span>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <!-- Quarterly Pattern Report -->
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Quarterly Pattern Report — ${esc(pattern.quarter)}</h2>
        <span class="badge badge-neutral">Cross-Project Repeat Behaviour Tracker</span>
      </div>

      <h3 style="font-size:13.5px;color:var(--navy);margin:6px 0 8px;">By DPR Project</h3>
      <div class="table-wrap" style="margin-bottom:16px;">
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Consultant Firm</th>
              <th>Approving Office</th>
              <th>Open Critical</th>
              <th>Open Major</th>
              <th>Overdue</th>
              <th>Risk Accepted</th>
              <th>Gate Status</th>
            </tr>
          </thead>
          <tbody>
            ${pattern.byProject
              .map(
                (p) => `
              <tr>
                <td><span class="mono" style="font-weight:700;">${esc(p.code)}</span><div style="font-size:12px;">${esc(p.name)}</div></td>
                <td>${esc(p.consultantFirm)}</td>
                <td>${esc(p.approvingOffice)}</td>
                <td class="mono" style="color:${p.openCritical ? 'var(--danger)' : 'inherit'};font-weight:700;">${p.openCritical}</td>
                <td class="mono">${p.openMajor}</td>
                <td class="mono" style="color:${p.overdue ? 'var(--warn)' : 'inherit'};font-weight:700;">${p.overdue}</td>
                <td class="mono">${p.riskAccepted}</td>
                <td><span class="badge ${p.approvalAllowed ? 'badge-pass' : 'badge-blocked'}">${p.approvalAllowed ? 'CLEAR' : p.paymentHold ? 'HOLD + BLOCKED' : 'BLOCKED'}</span></td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>

      <div class="grid-2">
        <div>
          <h3 style="font-size:13.5px;color:var(--navy);margin:0 0 8px;">By Consultant Firm</h3>
          <table>
            <thead><tr><th>Firm</th><th>DPRs</th><th>Critical</th><th>Major</th><th>Overdue</th><th>Closed</th></tr></thead>
            <tbody>
              ${pattern.byConsultant
                .map(
                  (c) => `
                <tr>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td class="mono">${c.projects}</td>
                  <td class="mono" style="color:${c.openCritical ? 'var(--danger)' : 'inherit'};">${c.openCritical}</td>
                  <td class="mono">${c.openMajor}</td>
                  <td class="mono" style="color:${c.overdue ? 'var(--warn)' : 'inherit'};">${c.overdue}</td>
                  <td class="mono">${c.closed}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <div>
          <h3 style="font-size:13.5px;color:var(--navy);margin:0 0 8px;">By Approving Office</h3>
          <table>
            <thead><tr><th>Office</th><th>DPRs</th><th>Blocked</th><th>Overdue</th><th>Risk Accepted</th></tr></thead>
            <tbody>
              ${pattern.byApprovingOffice
                .map(
                  (o) => `
                <tr>
                  <td><strong>${esc(o.name)}</strong></td>
                  <td class="mono">${o.projects}</td>
                  <td class="mono">${o.blockedProjects}</td>
                  <td class="mono">${o.overdue}</td>
                  <td class="mono">${o.riskAccepted}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}
