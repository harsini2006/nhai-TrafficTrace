import { esc, severityBadge, statusBadge, escalationBadge, simpleGuide } from './helpers.js';

export function renderEvidenceCards(project) {
  const cards = project.evidenceCards || [];
  const evals = project.computed.evidenceCards || [];
  const eligibleCount = evals.filter((e) => e.canEnterForecast).length;

  return `
    <div class="page-header">
      <div>
        <h1>6. Evidence Card Builder</h1>
        <div class="page-subtitle">
          Attaches a 5-part Evidence Card to every traffic figure. <strong>Hard Gate:</strong> A figure without a complete, passing Evidence Card cannot enter the forecast.
        </div>
      </div>
      <button class="btn btn-primary" data-action="open-card-modal">+ Add / Edit Evidence Card</button>
    </div>

    ${simpleGuide(
      'Gives every important traffic number a 5-part "birth certificate" showing its source, formula, assumptions, owner, and test result.',
      'Stops consultants from slipping unverified or "mystery" numbers into the final highway traffic forecast.',
      'If any of the 5 slots is empty or fails a check, the system stamps the card BLOCKED and refuses to let that number enter the forecast.'
    )}

    <div class="notice ${eligibleCount === cards.length ? 'notice-success' : 'notice-danger'}">
      <div>
        <strong>Forecast Entry Gate:</strong> ${eligibleCount} of ${cards.length} Evidence Cards verified for forecast entry.
        ${cards.length - eligibleCount > 0 ? `${cards.length - eligibleCount} figure(s) are currently BLOCKED until missing fields or failed checks are resolved.` : ''}
      </div>
    </div>

    ${cards
      .map((card, i) => {
        const ev = evals[i];
        return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="mono" style="font-weight:700;color:var(--primary);">${esc(card.id)}</span>
              <strong style="font-size:15px;margin-left:6px;">${esc(card.figureName)}</strong>
              <span class="mono" style="margin-left:10px;background:#eef2f7;padding:2px 8px;border-radius:5px;font-weight:700;">${esc(card.figureValue)}</span>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${ev.canEnterForecast ? 'badge-pass' : 'badge-blocked'}">${esc(ev.gateLabel)}</span>
              <button class="btn btn-outline btn-sm" data-action="trace-card" data-id="${esc(card.id)}">Trace to Field</button>
              <button class="btn btn-outline btn-sm" data-action="edit-card" data-id="${esc(card.id)}">Edit Card</button>
            </div>
          </div>

          <div class="ec-grid">
            ${ev.fields
              .map((f) => {
                const rawVal = card[f.key];
                return `
                <div class="ec-slot ${f.filled ? '' : 'missing'}">
                  <div class="ec-slot-label">${esc(f.label)}</div>
                  <div class="ec-slot-val">
                    ${f.filled ? esc(rawVal) : '<strong style="color:var(--danger);">MISSING — Blocks Forecast</strong>'}
                  </div>
                </div>
              `;
              })
              .join('')}
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:8px;">
            <strong>Check Notes:</strong> ${esc(card.checkNotes || '—')}
          </div>
        </div>
      `;
      })
      .join('')}
  `;
}

export function renderFindingsEngine(project) {
  const { gate } = project.computed;
  const findings = gate.enrichedFindings;

  return `
    <div class="page-header">
      <div>
        <h1>7. Findings &amp; Detection Engine</h1>
        <div class="page-subtitle">
          Converts every evidence gap into a numbered finding with severity, named owner, and deadline.
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" data-action="run-sweep">Run Automated Detection Sweep</button>
        <button class="btn btn-outline" data-action="open-finding-modal">+ Log Manual Finding</button>
      </div>
    </div>

    ${simpleGuide(
      'Turns every problem found in Modules 1–6 into a numbered ticket with a clear owner, deadline, and risk level.',
      'Without named owners and deadlines, audit comments get buried in annexures and ignored year after year.',
      'Critical findings freeze approval and payments; Major findings block approval unless an official accepts the risk in writing; Minor/Info are logged cleanly.'
    )}

    <div class="grid-4" style="margin-bottom:16px;">
      <div class="kpi-card">
        <div class="kpi-label">Critical (Blocks Approval)</div>
        <div class="kpi-value" style="color:var(--danger);">${gate.counts.openCritical}</div>
        <div class="kpi-note">Untraceable base-year / AADT</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Major (Blocks w/o Waiver)</div>
        <div class="kpi-value" style="color:var(--warn);">${gate.counts.openMajorUnaccepted}</div>
        <div class="kpi-note">Unsourced factor / split / gap</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Risk Accepted</div>
        <div class="kpi-value" style="color:var(--primary);">${gate.counts.riskAccepted}</div>
        <div class="kpi-note">Carried into Uncertainty Range</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Closed &amp; Verified</div>
        <div class="kpi-value" style="color:var(--success);">${gate.counts.closed}</div>
        <div class="kpi-note">Verified by Independent Reviewer</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Severity Rules &amp; Numbered Findings Register</h2>
        <span class="badge badge-neutral">Total: ${findings.length}</span>
      </div>
      <div class="notice notice-info">
        <div>
          <strong>Severity Policy:</strong>
          <strong>Critical</strong> = base-year/AADT untraceable (blocks approval &amp; payment).
          <strong>Major</strong> = unsourced factor, unexplained gap, or missing split (blocks approval unless official accepts risk in writing).
          <strong>Minor</strong> = documentation gap (non-blocking).
          <strong>Info</strong> = observation for record.
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Finding ID &amp; Origin</th>
              <th>Gap Description</th>
              <th>Severity</th>
              <th>Owner &amp; Deadline</th>
              <th>Status &amp; Escalation</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${findings
              .map(
                (f) => `
              <tr>
                <td>
                  <div class="mono" style="font-weight:700;">${esc(f.id)}</div>
                  <div style="font-size:11.5px;color:var(--text-muted);">${esc(f.moduleOrigin)}</div>
                  ${f.linkedFigureId ? `<span class="badge badge-neutral" style="margin-top:4px;">Card: ${esc(f.linkedFigureId)}</span>` : ''}
                </td>
                <td>
                  <strong>${esc(f.title)}</strong>
                  <div style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">${esc(f.description)}</div>
                </td>
                <td>${severityBadge(f.severity)}</td>
                <td>
                  <div><strong>${esc(f.ownerName)}</strong></div>
                  <div style="font-size:11.5px;color:var(--text-muted);">${esc(f.ownerOrg)}</div>
                  <div class="mono" style="font-size:12px;margin-top:3px;">Due: ${esc(f.deadline)}</div>
                </td>
                <td>
                  <div style="display:flex;flex-direction:column;gap:4px;">
                    ${statusBadge(f.status)}
                    ${escalationBadge(f.escalation)}
                  </div>
                </td>
                <td>
                  <button class="btn btn-outline btn-sm" data-nav="resolutionTracker">Resolve / Track</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderResolutionTracker(project, state, activeRole) {
  const { gate } = project.computed;
  const findings = gate.enrichedFindings;
  const rules = state.config.escalationRules;

  return `
    <div class="page-header">
      <div>
        <h1>8. Resolution &amp; Field Monitoring Tracker</h1>
        <div class="page-subtitle">
          Enforces separation of duties: DPR Consultants answer with evidence, independent Field Monitoring Officers recount unannounced on the ground, and only an Independent Reviewer can close or reject.
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="badge badge-info">Current Role: ${esc(activeRole.label)}</span>
      </div>
    </div>

    ${simpleGuide(
      'Makes sure problems are actually fixed on the road and in the data — not just answered with a polite cover letter.',
      'Keeps the people honest: the consultant who caused a gap cannot grade their own homework or close their own finding.',
      'Step 1: Consultant submits proof -> Step 2: Field Officer does a surprise road recount -> Step 3: Independent Reviewer accepts or sends it back -> Late items auto-escalate.'
    )}

    <div class="notice ${activeRole.id === 'consultant' ? 'notice-warn' : 'notice-info'}">
      <div>
        <strong>Escalation Ladder (Placeholder Rules):</strong>
        Tier 1 (&ge;${rules.tier1DaysOverdue}d overdue): ${esc(rules.tier1Label)} &rarr;
        Tier 2 (&ge;${rules.tier2DaysOverdue}d overdue): ${esc(rules.tier2Label)} &rarr;
        Tier 3 (&ge;${rules.tier3DaysOverdue}d overdue): ${esc(rules.tier3Label)}.
        ${activeRole.id === 'consultant' ? '<br><strong>Role Guardrail Active:</strong> As DPR Consultant, you can submit evidence responses, but you are strictly blocked from closing your own findings or verifying field counts.' : ''}
      </div>
    </div>

    ${findings
      .map((f) => {
        const isResolved = f.status === 'Closed - Verified' || f.status === 'Risk Accepted';
        const canRespond = ['consultant', 'auditor'].includes(activeRole.id) && !isResolved;
        const canFieldVerify = activeRole.id === 'monitoring' && !isResolved;
        const canReview = ['reviewer', 'authority'].includes(activeRole.id) && !isResolved;
        const canAcceptRisk = activeRole.id === 'authority' && f.severity === 'Major' && !isResolved;

        return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="mono" style="font-weight:800;font-size:14px;">${esc(f.id)}</span>
              ${severityBadge(f.severity)}
              ${statusBadge(f.status)}
              ${escalationBadge(f.escalation)}
              <div style="font-size:15px;font-weight:700;margin-top:5px;">${esc(f.title)}</div>
              <div style="font-size:12.5px;color:var(--text-muted);">${esc(f.description)}</div>
            </div>
            <div style="text-align:right;font-size:12px;">
              <div>Owner: <strong>${esc(f.ownerName)}</strong></div>
              <div class="mono">Deadline: ${esc(f.deadline)}</div>
            </div>
          </div>

          <div class="grid-3" style="margin-top:10px;">
            <!-- Step 1: Consultant Response -->
            <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-alt);">
              <div style="font-weight:700;font-size:12.5px;margin-bottom:6px;">Step 1: Consultant Response</div>
              ${
                f.consultantResponse
                  ? `<div style="font-size:12.5px;">
                      <div><strong>By:</strong> ${esc(f.consultantResponse.submittedBy)} (${esc(f.consultantResponse.submittedAt)})</div>
                      <div><strong>Corrected Value:</strong> <span class="mono">${esc(f.consultantResponse.correctedValue)}</span></div>
                      <div><strong>Evidence Ref:</strong> ${esc(f.consultantResponse.evidenceRef)}</div>
                      <div style="margin-top:4px;color:var(--text-muted);">${esc(f.consultantResponse.note)}</div>
                    </div>`
                  : '<div style="font-size:12px;color:var(--text-muted);">Awaiting consultant evidence &amp; corrected figure.</div>'
              }
              <div style="margin-top:10px;">
                <button class="btn btn-outline btn-sm" data-action="respond-finding" data-id="${esc(f.id)}" ${canRespond ? '' : 'disabled title="Switch role to DPR Consultant to submit"'}>
                  Submit / Update Response
                </button>
              </div>
            </div>

            <!-- Step 2: Independent Field Monitoring -->
            <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-alt);">
              <div style="font-weight:700;font-size:12.5px;margin-bottom:6px;">Step 2: Field Monitoring Officer</div>
              ${
                f.fieldVerification
                  ? `<div style="font-size:12.5px;">
                      <div><strong>Officer:</strong> ${esc(f.fieldVerification.officerName)} (${esc(f.fieldVerification.visitDate)})</div>
                      <div><strong>Unannounced Recount:</strong> <span class="mono">${f.fieldVerification.recountHours} hrs @ ${f.fieldVerification.recountObservedVehPerHr} veh/hr</span></div>
                      <div><strong>Toll/FASTag Check:</strong> ${esc(f.fieldVerification.tollComparisonNote)}</div>
                      <div><strong>Photo/Proof:</strong> <span class="mono">${esc(f.fieldVerification.photoRef)}</span></div>
                      <div style="margin-top:4px;"><span class="badge ${f.fieldVerification.fixObservedInData ? 'badge-pass' : 'badge-fail'}">${esc(f.fieldVerification.verdict)}</span></div>
                    </div>`
                  : '<div style="font-size:12px;color:var(--text-muted);">No unannounced field recount logged yet.</div>'
              }
              <div style="margin-top:10px;">
                <button class="btn btn-outline btn-sm" data-action="field-verify-finding" data-id="${esc(f.id)}" ${canFieldVerify ? '' : 'disabled title="Switch role to Field Monitoring Officer to log recount"'}>
                  Log Unannounced Recount
                </button>
              </div>
            </div>

            <!-- Step 3: Independent Reviewer & Risk Acceptance -->
            <div style="border:1px solid var(--border);border-radius:8px;padding:10px;background:var(--surface-alt);">
              <div style="font-weight:700;font-size:12.5px;margin-bottom:6px;">Step 3: Independent Reviewer / Authority</div>
              ${
                f.reviewerDecision
                  ? `<div style="font-size:12.5px;margin-bottom:6px;">
                      <div><strong>Reviewer:</strong> ${esc(f.reviewerDecision.reviewerName)} (${esc(f.reviewerDecision.decidedAt)})</div>
                      <div><strong>Decision:</strong> <span class="badge ${f.reviewerDecision.decision === 'Accepted' ? 'badge-pass' : 'badge-fail'}">${esc(f.reviewerDecision.decision)}</span></div>
                      <div style="color:var(--text-muted);margin-top:2px;">${esc(f.reviewerDecision.note)}</div>
                    </div>`
                  : '<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">Awaiting Independent Reviewer verification.</div>'
              }
              ${
                f.riskAcceptance
                  ? `<div style="font-size:12px;padding:6px;background:var(--warn-bg);border:1px solid var(--warn-border);border-radius:6px;margin-bottom:6px;">
                      <strong>Risk Accepted in Writing:</strong> ${esc(f.riskAcceptance.acceptedBy)} (+${f.riskAcceptance.varianceImpactPct}% carried to Forecast)
                    </div>`
                  : ''
              }
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
                <button class="btn btn-success btn-sm" data-action="review-accept" data-id="${esc(f.id)}" ${canReview && f.consultantResponse ? '' : 'disabled title="Requires Independent Reviewer role & consultant response"'}>
                  Verify &amp; Close
                </button>
                <button class="btn btn-danger btn-sm" data-action="review-reject" data-id="${esc(f.id)}" ${canReview ? '' : 'disabled title="Switch role to Independent Reviewer"'}>
                  Reject &amp; Return
                </button>
                ${
                  f.severity === 'Major' && !isResolved
                    ? `<button class="btn btn-secondary btn-sm" data-action="accept-risk" data-id="${esc(f.id)}" ${canAcceptRisk ? '' : 'disabled title="Switch role to Approving Authority (PD / CGM)"'}>
                        Accept Risk in Writing
                      </button>`
                    : ''
                }
              </div>
            </div>
          </div>

          <!-- Audit Trail -->
          <details style="margin-top:10px;">
            <summary style="cursor:pointer;font-size:12px;font-weight:600;color:var(--primary);">Audit Trail (${f.history.length} events)</summary>
            <div class="timeline">
              ${f.history
                .map(
                  (h) => `
                <div class="timeline-item">
                  <span class="mono" style="font-weight:700;">${esc(h.date)}</span> • <strong>${esc(h.actor)}</strong>: ${esc(h.action)}
                </div>
              `
                )
                .join('')}
            </div>
          </details>
        </div>
      `;
      })
      .join('')}
  `;
}
