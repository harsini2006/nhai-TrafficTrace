export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function severityBadge(sev) {
  const map = {
    Critical: 'badge-critical',
    Major: 'badge-major',
    Minor: 'badge-minor',
    Info: 'badge-neutral'
  };
  return `<span class="badge ${map[sev] || 'badge-neutral'}">${esc(sev)}</span>`;
}

export function statusBadge(status) {
  const map = {
    Open: 'badge-critical',
    'Rejected - Returned': 'badge-critical',
    'Field Verification Pending': 'badge-warn',
    'Response Submitted': 'badge-progress',
    'Closed - Verified': 'badge-closed',
    'Risk Accepted': 'badge-major'
  };
  return `<span class="badge ${map[status] || 'badge-neutral'}">${esc(status)}</span>`;
}

export function escalationBadge(escObj) {
  if (!escObj) return '';
  if (escObj.tier === 0) {
    return `<span class="badge badge-neutral">${esc(escObj.label)}</span>`;
  }
  const cls = escObj.tier >= 3 ? 'badge-critical' : escObj.tier === 2 ? 'badge-major' : 'badge-warn';
  return `<span class="badge ${cls}">${esc(escObj.label)} (${escObj.daysOverdue}d overdue)</span>`;
}

export function placeholderDisclaimer(config) {
  return `
    <div class="notice notice-warn" style="justify-content:space-between;align-items:center;flex-wrap:wrap;">
      <div style="flex:1;min-width:260px;"><strong>IRC 2026 &amp; Contract Threshold Notice:</strong> ${esc(config.thresholdStatus)}. Escalation timelines, variance flags (${config.reconciliationVarianceWarnPct}% / ${config.reconciliationVarianceFailPct}%), and enforcement gates can be calibrated once final clauses are verified.</div>
      <button class="btn btn-outline btn-sm no-print" data-action="open-config-modal">Calibrate Placeholders</button>
    </div>
  `;
}

export function simpleGuide(whatItChecks, whyItMatters, howItWorks) {
  return `
    <div class="plain-guide">
      <div class="plain-guide-title">In Simple Terms</div>
      <div class="plain-guide-grid">
        <div class="plain-guide-item">
          <strong>What this checks</strong>
          <span>${esc(whatItChecks)}</span>
        </div>
        <div class="plain-guide-item">
          <strong>Why it matters</strong>
          <span>${esc(whyItMatters)}</span>
        </div>
        <div class="plain-guide-item">
          <strong>How it works here</strong>
          <span>${esc(howItWorks)}</span>
        </div>
      </div>
    </div>
  `;
}
