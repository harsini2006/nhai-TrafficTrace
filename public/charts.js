export function renderUncertaintyFanChart(uncertainty, project) {
  const series = uncertainty.series || [];
  if (!series.length) return '<div class="notice notice-info">No forecast series available.</div>';

  const W = 780;
  const H = 330;
  const pad = { top: 24, right: 32, bottom: 42, left: 74 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxVal = Math.max(
    ...series.map((d) => Math.max(d.p90, d.det)),
    uncertainty.thresholdPcu * 1.1
  );
  const minVal = 0;

  const x = (i) => pad.left + (i / (series.length - 1)) * plotW;
  const y = (v) => pad.top + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

  const polyArea = (upperKey, lowerKey) => {
    const topPts = series.map((d, i) => `${x(i).toFixed(1)},${y(d[upperKey]).toFixed(1)}`);
    const botPts = [...series].reverse().map((d, idx) => {
      const i = series.length - 1 - idx;
      return `${x(i).toFixed(1)},${y(d[lowerKey]).toFixed(1)}`;
    });
    return [...topPts, ...botPts].join(' ');
  };

  const linePath = (key) =>
    series.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');

  const yTicks = 5;
  const gridLines = [];
  for (let t = 0; t <= yTicks; t++) {
    const val = (maxVal / yTicks) * t;
    const py = y(val);
    gridLines.push(`
      <line x1="${pad.left}" y1="${py}" x2="${W - pad.right}" y2="${py}" stroke="#e2e8f0" stroke-width="1"/>
      <text x="${pad.left - 8}" y="${py + 4}" text-anchor="end" font-size="11" fill="#64748b" font-family="monospace">${Math.round(val / 1000)}k</text>
    `);
  }

  const xLabels = series
    .filter((_, i) => i % 5 === 0)
    .map((d) => {
      const px = x(d.yearOffset);
      return `
        <line x1="${px}" y1="${pad.top + plotH}" x2="${px}" y2="${pad.top + plotH + 5}" stroke="#94a3b8"/>
        <text x="${px}" y="${H - 16}" text-anchor="middle" font-size="11" fill="#475569" font-family="monospace">${d.year}</text>
      `;
    })
    .join('');

  const thrY = y(uncertainty.thresholdPcu);
  const last = series[series.length - 1];

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width: ${W}px; display: block;">
        ${gridLines.join('')}
        ${xLabels}

        <!-- P10 - P90 Band -->
        <polygon points="${polyArea('p90', 'p10')}" fill="rgba(29, 78, 216, 0.13)" />
        <!-- P25 - P75 Band -->
        <polygon points="${polyArea('p75', 'p25')}" fill="rgba(29, 78, 216, 0.22)" />

        <!-- Design Lane Threshold -->
        <line x1="${pad.left}" y1="${thrY}" x2="${W - pad.right}" y2="${thrY}" stroke="#b45309" stroke-width="1.5" stroke-dasharray="6,4" />
        <text x="${pad.left + 8}" y="${thrY - 6}" font-size="11" font-weight="700" fill="#b45309">
          ${project.currentLanes}->${project.proposedLanes} Lane Expansion Trigger (${uncertainty.thresholdPcu.toLocaleString()} PCU)
        </text>

        <!-- Deterministic DPR Forecast -->
        <path d="${linePath('det')}" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,4" />

        <!-- Calibrated P50 Median -->
        <path d="${linePath('p50')}" fill="none" stroke="#1d4ed8" stroke-width="2.8" />

        <!-- End Labels -->
        <circle cx="${x(series.length - 1)}" cy="${y(last.det)}" r="4" fill="#dc2626" />
        <circle cx="${x(series.length - 1)}" cy="${y(last.p50)}" r="4" fill="#1d4ed8" />
        <circle cx="${x(series.length - 1)}" cy="${y(last.p10)}" r="3.5" fill="#1e40af" />
        <circle cx="${x(series.length - 1)}" cy="${y(last.p90)}" r="3.5" fill="#1e40af" />

        <text x="${W - pad.right - 4}" y="${y(last.det) - 7}" text-anchor="end" font-size="10.5" font-weight="700" fill="#dc2626">DPR: ${(last.det/1000).toFixed(1)}k</text>
        <text x="${W - pad.right - 4}" y="${y(last.p50) + 14}" text-anchor="end" font-size="10.5" font-weight="700" fill="#1d4ed8">P50: ${(last.p50/1000).toFixed(1)}k</text>

        <text x="16" y="${pad.top + plotH / 2}" transform="rotate(-90 16 ${pad.top + plotH / 2})" text-anchor="middle" font-size="11" fill="#475569" font-weight="600">
          Daily Traffic (PCU/day)
        </text>
      </svg>
      <div class="chart-legend">
        <span class="legend-item"><span class="legend-swatch" style="background:#dc2626;"></span> DPR Single-Point Forecast (${uncertainty.dprGrowthPct}% p.a.)</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#1d4ed8;"></span> Risk- &amp; Research-Calibrated P50 (${uncertainty.totalMedianBiasPct}% median shift)</span>
        <span class="legend-item"><span class="legend-swatch" style="background:rgba(29,78,216,0.35);height:10px;"></span> P25–P75 Interquartile Band</span>
        <span class="legend-item"><span class="legend-swatch" style="background:rgba(29,78,216,0.16);height:10px;"></span> P10–P90 Full Uncertainty Range</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#b45309;"></span> Capacity Trigger</span>
      </div>
    </div>
  `;
}

export function renderReconciliationBars(reconciliations, computedRecs) {
  if (!reconciliations.length) return '';
  const maxVal = Math.max(...reconciliations.flatMap((r) => [r.primaryAadtVeh, r.secondaryAadtVeh]), 1);
  return reconciliations
    .map((r, i) => {
      const c = computedRecs[i];
      const pPct = (r.primaryAadtVeh / maxVal) * 100;
      const sPct = (r.secondaryAadtVeh / maxVal) * 100;
      const badgeClass = c.status === 'PASS' ? 'badge-pass' : c.status === 'WARN' ? 'badge-warn' : 'badge-fail';
      return `
        <div style="margin-bottom:14px;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--surface-alt);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong>${r.id}: ${r.corridorSegment}</strong>
            <span class="badge ${badgeClass}">${c.status} • Unexplained: ${c.unexplainedVeh.toLocaleString()} veh/day (${c.unexplainedPct}%)</span>
          </div>
          <div style="font-size:12px;margin-bottom:4px;display:flex;justify-content:space-between;">
            <span>Primary (${r.primarySource})</span>
            <span class="mono"><strong>${r.primaryAadtVeh.toLocaleString()}</strong> veh/day</span>
          </div>
          <div style="height:10px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:8px;">
            <div style="height:100%;width:${pPct.toFixed(1)}%;background:#1d4ed8;"></div>
          </div>
          <div style="font-size:12px;margin-bottom:4px;display:flex;justify-content:space-between;">
            <span>Secondary (${r.secondarySource})</span>
            <span class="mono"><strong>${r.secondaryAadtVeh.toLocaleString()}</strong> veh/day</span>
          </div>
          <div style="height:10px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
            <div style="height:100%;width:${sPct.toFixed(1)}%;background:#0f766e;"></div>
          </div>
        </div>
      `;
    })
    .join('');
}
