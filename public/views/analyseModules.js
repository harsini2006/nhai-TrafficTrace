import { esc, placeholderDisclaimer, simpleGuide } from './helpers.js';
import { renderReconciliationBars, renderUncertaintyFanChart } from '../charts.js';

export function renderSurveyChecker(project, state) {
  const computed = project.computed.surveys;
  return `
    <div class="page-header">
      <div>
        <h1>1. Survey Integrity Checker</h1>
        <div class="page-subtitle">
          Validates observation period (placeholder: ${state.config.surveyMinDays} days / ${state.config.surveyMinHours} hrs), stated location match, all ${state.config.requiredVehicleClasses.length} IRC vehicle classes, seasonal variation, and abnormal survey conditions.
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" data-action="open-survey-modal">+ Add / Edit Survey Station</button>
        <button class="btn btn-outline" data-action="run-sweep">Detect Gaps as Findings</button>
      </div>
    </div>

    ${placeholderDisclaimer(state.config)}

    ${simpleGuide(
      'Did the roadside survey team count long enough, at the exact spot claimed, and record every type of vehicle (cars, bikes, trucks, buses)?',
      'A 5-day count or a count taken 3 km away before a major junction can miss thousands of vehicles or over-count local traffic.',
      'Tests 5 rules on every survey station: 7-day duration, location match, all 8 vehicle classes, seasonal notes, and unusual events like festivals or roadblocks.'
    )}

    ${project.surveys
      .map((srv, idx) => {
        const res = computed[idx];
        const statusCls = res.overallStatus === 'PASS' ? 'badge-pass' : res.overallStatus === 'CRITICAL FAIL' ? 'badge-critical' : 'badge-warn';
        return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(srv.id)}: ${esc(srv.stationName)}</h2>
              <div style="font-size:12.5px;color:var(--text-muted);">
                ${esc(srv.method)} • ${esc(srv.startDate)} to ${esc(srv.endDate)} •
                Observed ADT: <strong class="mono">${srv.observedAdtVeh.toLocaleString()} veh/day</strong> (<span class="mono">${srv.observedAdtPcu.toLocaleString()} PCU</span>)
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${statusCls}">${esc(res.overallStatus)} (${res.passedCount}/5)</span>
              <button class="btn btn-outline btn-sm" data-action="edit-survey" data-id="${esc(srv.id)}">Edit Survey</button>
            </div>
          </div>

          <div>
            ${res.checks
              .map(
                (c) => `
              <div class="check-row ${c.passed ? 'pass' : 'fail'}">
                <div>
                  <div style="font-weight:700;font-size:13px;">${esc(c.label)}</div>
                  <div style="font-size:12.5px;color:var(--text-muted);">${esc(c.detail)}</div>
                </div>
                <span class="badge ${c.passed ? 'badge-pass' : c.severityIfFail === 'Critical' ? 'badge-critical' : 'badge-major'}">
                  ${c.passed ? 'PASS' : `FAIL (${c.severityIfFail})`}
                </span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      })
      .join('')}
  `;
}

export function renderReconciliation(project, state) {
  const computed = project.computed.reconciliations;
  return `
    <div class="page-header">
      <div>
        <h1>2. Multi-Source Reconciliation Engine</h1>
        <div class="page-subtitle">
          Compares DPR traffic counts against independent sources (FASTag / ETC toll plazas, MoRTH historical census, O-D/DFC datasets) and requires quantified explanations for toll-exempt traffic, competing routes, or survey period differences.
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" data-action="open-rec-modal">+ Add Source Comparison</button>
        <button class="btn btn-outline" data-action="run-sweep">Flag Unexplained Gaps</button>
      </div>
    </div>

    ${placeholderDisclaimer(state.config)}

    ${simpleGuide(
      'Does the consultant’s road survey match independent records like FASTag toll plaza gates, government traffic censuses, or railway freight logs?',
      'If a survey says 23,000 vehicles/day but the nearby toll plaza or past census shows only 17,800, something is missing or inflated.',
      'Compares both numbers side-by-side and asks the consultant to account for toll-free local bikes, bypass routes, or different survey months.'
    )}

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Cross-Source Comparison &amp; Unexplained Variance</h2>
        <span class="badge badge-neutral">Thresholds: Warn &ge;${state.config.reconciliationVarianceWarnPct}% • Fail &ge;${state.config.reconciliationVarianceFailPct}%</span>
      </div>
      ${renderReconciliationBars(project.reconciliations, computed)}
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Detailed Reconciliation Register</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Segment &amp; Sources</th>
              <th>Primary vs Secondary</th>
              <th>Explained Variance &amp; Reasons</th>
              <th>Unexplained Residual</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${project.reconciliations
              .map((r, i) => {
                const c = computed[i];
                const badgeCls = c.status === 'PASS' ? 'badge-pass' : c.status === 'WARN' ? 'badge-warn' : 'badge-fail';
                return `
                <tr>
                  <td>
                    <div class="mono" style="font-weight:700;">${esc(r.id)}</div>
                    <strong>${esc(r.corridorSegment)}</strong>
                    <div style="font-size:12px;color:var(--text-muted);">${esc(r.primarySource)} vs ${esc(r.secondarySource)}</div>
                  </td>
                  <td class="mono">
                    <div>Primary: <strong>${r.primaryAadtVeh.toLocaleString()}</strong></div>
                    <div>Secondary: <strong>${r.secondaryAadtVeh.toLocaleString()}</strong></div>
                    <div>Raw Gap: ${c.diffVeh >= 0 ? '+' : ''}${c.diffVeh.toLocaleString()} (${c.rawDiffPct}%)</div>
                  </td>
                  <td>
                    <div><strong>Status:</strong> ${esc(r.explanationStatus)} (Explained: <span class="mono">${c.explainedVeh.toLocaleString()}</span> veh/day)</div>
                    <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
                      Toll-Exempt: ${r.tollExemptEstimateVeh.toLocaleString()} • ${esc(r.competingRouteNote || 'No competing route note')} • ${esc(r.periodDiffNote)}
                    </div>
                  </td>
                  <td>
                    <span class="badge ${badgeCls}">${c.status}: ${c.unexplainedVeh.toLocaleString()} (${c.unexplainedPct}%)</span>
                    <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${esc(r.unexplainedNote)}</div>
                  </td>
                  <td>
                    <button class="btn btn-outline btn-sm" data-action="edit-rec" data-id="${esc(r.id)}">Update Explanation</button>
                  </td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderSeasonalValidator(project, state) {
  const computed = project.computed.seasonalAdjustments;
  return `
    <div class="page-header">
      <div>
        <h1>3. Seasonal Adjustment Validator</h1>
        <div class="page-subtitle">
          Verifies that ADT &rarr; AADT conversion is mathematically sound, within plausible bounds (${state.config.seasonalFactorMin}–${state.config.seasonalFactorMax}), class-wise differentiated, and backed by historical toll/fuel/IRC data.
        </div>
      </div>
      <button class="btn btn-primary" data-action="open-sea-modal">+ Add / Validate Station Factor</button>
    </div>

    ${placeholderDisclaimer(state.config)}

    ${simpleGuide(
      'When turning a 1-week count (ADT) into a full-year daily average (AADT), is the seasonal multiplier backed by real multi-year data?',
      'A random multiplier like "× 1.17" with no toll or fuel-sale proof can artificially boost traffic by 17% and justify a wider highway on paper.',
      'Verifies the math (ADT × Factor = AADT), checks if the multiplier looks realistic (0.80–1.25), and blocks factors that have zero historical proof.'
    )}

    ${project.seasonalAdjustments
      .map((sa, idx) => {
        const res = computed[idx];
        const cls = res.status === 'PASS' ? 'badge-pass' : res.status === 'CRITICAL FAIL' ? 'badge-critical' : 'badge-warn';
        return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${esc(sa.id)}: ${esc(sa.stationName)}</h2>
              <div style="font-size:13px;margin-top:2px;">
                ADT <span class="mono"><strong>${sa.adtVeh.toLocaleString()}</strong></span> × SF <span class="mono"><strong>${sa.seasonalFactor}</strong></span>
                = AADT <span class="mono"><strong>${sa.aadtVeh.toLocaleString()}</strong></span> veh/day
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="badge ${cls}">${esc(res.status)}</span>
              <button class="btn btn-outline btn-sm" data-action="edit-sea" data-id="${esc(sa.id)}">Edit Factor / Basis</button>
            </div>
          </div>

          ${res.checks
            .map(
              (c) => `
            <div class="check-row ${c.passed ? 'pass' : 'fail'}">
              <div>
                <div style="font-weight:700;">${esc(c.label)}</div>
                <div style="font-size:12.5px;color:var(--text-muted);">${esc(c.detail)}</div>
              </div>
              <span class="badge ${c.passed ? 'badge-pass' : 'badge-fail'}">${c.passed ? 'PASS' : 'FAIL'}</span>
            </div>
          `
            )
            .join('')}
          <div style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">
            <strong>Supporting Note:</strong> ${esc(sa.supportingNotes)}
          </div>
        </div>
      `;
      })
      .join('')}
  `;
}

export function renderForecastAuditor(project) {
  const audit = project.forecastAudit;
  const evalRes = project.computed.forecastAudit;
  return `
    <div class="page-header">
      <div>
        <h1>4. Traffic Forecast Auditor</h1>
        <div class="page-subtitle">
          Audits base-year evidence linkage, growth factor sources, normal vs. generated vs. developmental traffic split, competing corridor analysis, assumption documentation, and sensitivity testing.
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" data-action="edit-forecast-audit">Edit Forecast Audit Inputs</button>
        <button class="btn btn-outline" data-action="run-sweep">Detect Audit Gaps</button>
      </div>
    </div>

    ${simpleGuide(
      'Are the 20-year growth predictions built on real surveys and government economic data, or guesswork?',
      'Lumping normal growth with "new factory traffic" or ignoring a parallel expressway/railway can make a road look twice as busy as it will actually be.',
      'Runs 6 yes/no checks: verified base count, cited growth sources, separated traffic types, competing routes, written assumptions, and "what-if" sensitivity tests.'
    )}

    <div class="grid-3" style="margin-bottom:16px;">
      <div class="kpi-card">
        <div class="kpi-label">Audit Score</div>
        <div class="kpi-value" style="color:${evalRes.overallPass ? 'var(--success)' : 'var(--danger)'};">${evalRes.passedCount}/${evalRes.totalCount}</div>
        <div class="kpi-note">Mandatory forecast checks passed</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">DPR Base Year &amp; Growth</div>
        <div class="kpi-value">${audit.baseYearAadtPcu.toLocaleString()} <span style="font-size:13px;font-weight:600;">PCU</span></div>
        <div class="kpi-note">Single-point CAGR: ${audit.dprDeterministicGrowthPct}% p.a.</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Traffic Component Split</div>
        <div class="kpi-value" style="font-size:18px;">${audit.normalTrafficPct}% / ${audit.generatedTrafficPct}% / ${audit.developmentalTrafficPct}%</div>
        <div class="kpi-note">Normal / Generated / Developmental (${audit.trafficComponentsSeparated ? 'Separated' : 'Lumped / Unverified'})</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Six-Point Forecast Audit Checklist</h2>
        <span class="badge ${evalRes.overallPass ? 'badge-pass' : 'badge-fail'}">${evalRes.overallPass ? 'ALL CHECKS PASSED' : 'GAPS DETECTED'}</span>
      </div>
      ${evalRes.checks
        .map(
          (c) => `
        <div class="check-row ${c.passed ? 'pass' : 'fail'}">
          <div>
            <div style="font-weight:700;">${esc(c.label)}</div>
            <div style="font-size:12.5px;color:var(--text-muted);">${esc(c.detail)}</div>
          </div>
          <span class="badge ${c.passed ? 'badge-pass' : c.severityIfFail === 'Critical' ? 'badge-critical' : 'badge-major'}">
            ${c.passed ? 'PASS' : `FAIL (${c.severityIfFail})`}
          </span>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Growth Factor &amp; Elasticity Sources</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Traffic Segment</th>
              <th>Growth Rate (% p.a.)</th>
              <th>Elasticity</th>
              <th>Cited Source</th>
              <th>Verification</th>
            </tr>
          </thead>
          <tbody>
            ${(audit.growthFactorSources || [])
              .map(
                (g) => `
              <tr>
                <td><strong>${esc(g.category)}</strong></td>
                <td class="mono">${esc(g.ratePct)}%</td>
                <td class="mono">${esc(g.elasticity)}</td>
                <td>${esc(g.sourceCited || '— None cited —')}</td>
                <td><span class="badge ${g.verified ? 'badge-pass' : 'badge-fail'}">${g.verified ? 'Verified Source' : 'Unsourced'}</span></td>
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

export function renderUncertaintyEngine(project, state) {
  const u = project.computed.uncertainty;
  const imp = u.planningImpacts;
  const benchmarks = state.config.researchBenchmarks;

  return `
    <div class="page-header">
      <div>
        <h1>5. Forecast Uncertainty Engine</h1>
        <div class="page-subtitle">
          Replaces single-point deterministic traffic figures with an assumption-based P10–P90 range calibrated from historical forecast accuracy studies and widened by any accepted Major risks.
        </div>
      </div>
      <a href="#" data-nav="accountabilityGate" class="btn btn-outline">View Risk Acceptance Ledger</a>
    </div>

    ${simpleGuide(
      'Instead of showing one single "magic" traffic number for 2046, shows a realistic low-to-high band (P10 to P90).',
      'Research across 1,291 road projects found real traffic was 6% lower than predicted on average — and errors directly change whether extra lanes or toll loans make sense.',
      'Starts from the DPR forecast, adjusts for historical optimism bias (-6%), and widens the risk band whenever an official signs off on an unresolved Major risk.'
    )}

    ${
      u.provisionalBlocked
        ? `<div class="notice notice-danger"><div><strong>PROVISIONAL MODEL WARNING:</strong> Critical base-year evidence findings are still open. Under Evidence Card rules, unverified base figures cannot enter a final approved forecast until fixed.</div></div>`
        : ''
    }

    <div class="grid-4" style="margin-bottom:16px;">
      <div class="kpi-card">
        <div class="kpi-label">Calibrated Median Bias</div>
        <div class="kpi-value">${u.totalMedianBiasPct}%</div>
        <div class="kpi-note">Base ${u.researchBiasPct}% (2021 study) + risk shift</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Effective Forecast Spread (σ)</div>
        <div class="kpi-value">±${u.effectiveStdDevPct}%</div>
        <div class="kpi-note">Includes +${u.acceptedRiskImpactPct}% from accepted risks</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${project.proposedLanes}-Lane Trigger Year</div>
        <div class="kpi-value" style="font-size:18px;">${esc(imp.p10CrossYear)} – ${esc(imp.p90CrossYear)}</div>
        <div class="kpi-note">DPR deterministic: <strong>${esc(imp.detCrossYear)}</strong> • P50: <strong>${esc(imp.p50CrossYear)}</strong></div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Year-10 Downside (P10 vs DPR)</div>
        <div class="kpi-value" style="color:var(--danger);">${imp.yr10DownsideGapPct}%</div>
        <div class="kpi-note">20-yr P90 pavement MSA impact: +${imp.p90MsaDeltaPct}%</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">20-Year Traffic Projection Uncertainty Fan (${project.baseYear}–${project.horizonYear})</h2>
        <span class="badge badge-info">P10 / P25 / P50 / P75 / P90 Bands</span>
      </div>
      ${renderUncertaintyFanChart(u, project)}
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Accepted Risks Carried Into Range</h2>
          <span class="badge ${u.acceptedRiskFindings.length ? 'badge-major' : 'badge-neutral'}">${u.acceptedRiskFindings.length} Active Risk(s)</span>
        </div>
        ${
          u.acceptedRiskFindings.length
            ? `<ul style="padding-left:18px;margin:0;">
                ${u.acceptedRiskFindings
                  .map(
                    (rf) =>
                      `<li style="margin-bottom:8px;"><strong>${esc(rf.id)}</strong> (${esc(rf.title)}) — Accepted by <strong>${esc(rf.acceptedBy)}</strong>. Added <span class="mono">+${rf.varianceImpactPct}%</span> variance into downside/upside spread.</li>`
                  )
                  .join('')}
              </ul>`
            : `<p style="color:var(--text-muted);margin:0;">No Major risks formally accepted yet. Any Major finding accepted in writing under Module 7/8 automatically widens this forecast band.</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Empirical Research Backing</h2>
          <span class="badge badge-warn">Verify Against Papers Before Policy Use</span>
        </div>
        ${benchmarks
          .map(
            (b) => `
          <div style="margin-bottom:10px;padding:9px;border:1px solid var(--border);border-radius:7px;background:var(--surface-alt);">
            <div style="font-weight:700;">${esc(b.title)} (${b.year})</div>
            <div style="font-size:12px;color:var(--primary);font-weight:600;">${esc(b.sample)}</div>
            <div style="font-size:12.5px;margin-top:3px;">${esc(b.keyFinding)}</div>
            <div style="font-size:11.5px;color:var(--warn);margin-top:3px;"><em>Note: ${esc(b.verificationNote)}</em></div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Milestone Horizon Comparison (PCU/day)</h2>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Horizon Year</th>
              <th>DPR Single-Point</th>
              <th>P10 (Severe Downside)</th>
              <th>P25</th>
              <th>P50 (Calibrated Median)</th>
              <th>P75</th>
              <th>P90 (High Growth)</th>
            </tr>
          </thead>
          <tbody>
            ${u.series
              .filter((r) => [0, 5, 10, 15, 20].includes(r.yearOffset))
              .map(
                (r) => `
              <tr>
                <td class="mono"><strong>${r.year}</strong> (Yr ${r.yearOffset})</td>
                <td class="mono">${r.det.toLocaleString()}</td>
                <td class="mono" style="color:var(--danger);">${r.p10.toLocaleString()}</td>
                <td class="mono">${r.p25.toLocaleString()}</td>
                <td class="mono" style="color:var(--primary);font-weight:700;">${r.p50.toLocaleString()}</td>
                <td class="mono">${r.p75.toLocaleString()}</td>
                <td class="mono" style="color:var(--success);">${r.p90.toLocaleString()}</td>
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
