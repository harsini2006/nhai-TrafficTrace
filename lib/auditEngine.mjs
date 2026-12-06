import crypto from 'node:crypto';

export const CURRENT_AUDIT_DATE = '2026-12-06';

export function evaluateSurveyIntegrity(survey, config) {
  const checks = [];

  // 1. Observation period
  const periodPass =
    Number(survey.observationDays) >= config.surveyMinDays &&
    Number(survey.observationHours) >= config.surveyMinHours;
  checks.push({
    key: 'observationPeriod',
    label: 'Required Observation Period',
    passed: periodPass,
    severityIfFail: 'Critical',
    detail: periodPass
      ? `${survey.observationDays} days (${survey.observationHours} hrs) meets >= ${config.surveyMinDays}-day / ${config.surveyMinHours}-hr threshold.`
      : `Only ${survey.observationDays} days (${survey.observationHours} hrs) observed; below ${config.surveyMinDays}-day (${config.surveyMinHours}-hr) placeholder threshold.`
  });

  // 2. Stated locations
  const norm = (s) => String(s || '').trim().toLowerCase();
  const locationPass = norm(survey.statedLocation) === norm(survey.coveredLocation) && norm(survey.coveredLocation).length > 0;
  checks.push({
    key: 'locationCoverage',
    label: 'Covers Stated Locations',
    passed: locationPass,
    severityIfFail: 'Critical',
    detail: locationPass
      ? `Survey location matches stated DPR station (${survey.coveredLocation}).`
      : `Location mismatch: DPR states "${survey.statedLocation}", survey recorded at "${survey.coveredLocation}".`
  });

  // 3. Vehicle classification
  const covered = new Set((survey.vehicleClassesCovered || []).map((c) => c.trim()));
  const missingClasses = config.requiredVehicleClasses.filter((c) => !covered.has(c));
  const classPass = missingClasses.length === 0;
  checks.push({
    key: 'vehicleClassification',
    label: 'Complete Vehicle Classification',
    passed: classPass,
    severityIfFail: 'Major',
    detail: classPass
      ? `All ${config.requiredVehicleClasses.length} standard vehicle classes captured.`
      : `Missing ${missingClasses.length} required class(es): ${missingClasses.join(', ')}.`
  });

  // 4. Seasonal variation
  const seasonalPass = Boolean(survey.seasonalAccounted) && String(survey.seasonalNote || '').trim().length > 10;
  checks.push({
    key: 'seasonalVariation',
    label: 'Seasonal Variation Accounted',
    passed: seasonalPass,
    severityIfFail: 'Major',
    detail: seasonalPass
      ? survey.seasonalNote
      : 'Survey does not document seasonal peak/lean period adjustment.'
  });

  // 5. Abnormal survey conditions
  const abnormalPass =
    Boolean(survey.abnormalConditionsFlagged) ||
    /normal traffic/i.test(String(survey.abnormalConditionsDesc || ''));
  checks.push({
    key: 'abnormalConditions',
    label: 'Abnormal Conditions Checked',
    passed: abnormalPass,
    severityIfFail: 'Minor',
    detail: abnormalPass
      ? survey.abnormalConditionsDesc || 'Checked and logged.'
      : `Abnormal conditions unverified: ${survey.abnormalConditionsDesc || 'No log provided.'}`
  });

  const failedCount = checks.filter((c) => !c.passed).length;
  return {
    surveyId: survey.id,
    stationName: survey.stationName,
    checks,
    passedCount: checks.length - failedCount,
    failedCount,
    overallStatus: failedCount === 0 ? 'PASS' : checks.some((c) => !c.passed && c.severityIfFail === 'Critical') ? 'CRITICAL FAIL' : 'FLAGGED'
  };
}

export function evaluateReconciliation(rec, config) {
  const primary = Number(rec.primaryAadtVeh) || 0;
  const secondary = Number(rec.secondaryAadtVeh) || 0;
  const diffVeh = primary - secondary;
  const absDiffVeh = Math.abs(diffVeh);
  const rawDiffPct = secondary > 0 ? (absDiffVeh / secondary) * 100 : 0;
  const explained = Number(rec.explainedVarianceVeh) || 0;
  const unexplainedVeh = Math.max(0, absDiffVeh - explained);
  const unexplainedPct = primary > 0 ? (unexplainedVeh / primary) * 100 : 0;

  let status = 'PASS';
  if (unexplainedPct >= config.reconciliationVarianceFailPct || rec.explanationStatus === 'Unexplained') {
    status = 'FAIL';
  } else if (unexplainedPct >= config.reconciliationVarianceWarnPct || rec.explanationStatus === 'Partially Explained') {
    status = 'WARN';
  }

  return {
    id: rec.id,
    corridorSegment: rec.corridorSegment,
    diffVeh,
    rawDiffPct: Number(rawDiffPct.toFixed(1)),
    explainedVeh: explained,
    unexplainedVeh,
    unexplainedPct: Number(unexplainedPct.toFixed(1)),
    status
  };
}

export function evaluateSeasonalAdjustment(sea, config) {
  const adt = Number(sea.adtVeh) || 0;
  const sf = Number(sea.seasonalFactor) || 0;
  const reportedAadt = Number(sea.aadtVeh) || 0;
  const expectedAadt = Math.round(adt * sf);
  const mathMatch = Math.abs(expectedAadt - reportedAadt) <= Math.max(5, expectedAadt * 0.01);
  const boundsPass = sf >= config.seasonalFactorMin && sf <= config.seasonalFactorMax;
  const sourcePass = String(sea.basisDataset || '').trim().length > 5 && Number(sea.historicalYearsCovered) >= 1;
  const classWisePass = Boolean(sea.classWiseApplied);

  const checks = [
    { label: 'ADT × SF = AADT Arithmetic', passed: mathMatch, detail: `ADT ${adt.toLocaleString()} × ${sf} = ${expectedAadt.toLocaleString()} (Reported: ${reportedAadt.toLocaleString()})` },
    { label: `Factor Within Bounds (${config.seasonalFactorMin}–${config.seasonalFactorMax})`, passed: boundsPass, detail: `Applied SF = ${sf}` },
    { label: 'Historical Supporting Dataset Cited (>=1 yr)', passed: sourcePass, detail: sourcePass ? `${sea.basisDataset} (${sea.historicalYearsCovered} yrs)` : 'Missing historical toll/fuel/IRC dataset citation.' },
    { label: 'Class-Wise Seasonal Factors Applied', passed: classWisePass, detail: classWisePass ? 'Separate passenger & freight factors used.' : 'Blanket factor applied uniformly across all vehicle classes.' }
  ];

  const allPassed = checks.every((c) => c.passed);
  const criticalFail = !mathMatch || !sourcePass;
  return {
    id: sea.id,
    stationName: sea.stationName,
    expectedAadt,
    checks,
    status: allPassed ? 'PASS' : criticalFail ? 'CRITICAL FAIL' : 'WARN'
  };
}

export function evaluateEvidenceCard(card) {
  const fields = [
    { key: 'source', label: '1. Source (dates & locations)', filled: Boolean(String(card.source || '').trim()) },
    { key: 'transformation', label: '2. Transformation (factor & basis)', filled: Boolean(String(card.transformation || '').trim()) },
    { key: 'assumption', label: '3. Assumption (stated origin)', filled: Boolean(String(card.assumption || '').trim()) },
    { key: 'owner', label: '4. Owner (named party)', filled: Boolean(String(card.owner || '').trim()) },
    { key: 'checkResult', label: '5. Check Result (test & outcome)', filled: ['Pass', 'Fail', 'Incomplete'].includes(card.checkResult) }
  ];
  const completeFieldsCount = fields.filter((f) => f.filled).length;
  const isComplete = completeFieldsCount === 5;
  const canEnterForecast = isComplete && card.checkResult === 'Pass';

  return {
    id: card.id,
    figureName: card.figureName,
    fields,
    completeFieldsCount,
    isComplete,
    canEnterForecast,
    gateLabel: canEnterForecast
      ? 'VERIFIED — Allowed in Forecast'
      : !isComplete
        ? 'BLOCKED — Incomplete Evidence Card'
        : 'BLOCKED — Failed Audit Check'
  };
}

export function evaluateForecastAuditor(project) {
  const audit = project.forecastAudit;
  const cardEvaluations = (project.evidenceCards || []).map(evaluateEvidenceCard);
  const baseCards = (project.evidenceCards || []).filter((c) => c.figureRole === 'base_aadt');
  const allBaseCardsEligible = baseCards.length > 0 && baseCards.every((c) => evaluateEvidenceCard(c).canEnterForecast);

  const growthSourcesVerified =
    (audit.growthFactorSources || []).length > 0 &&
    audit.growthFactorSources.every((g) => g.verified && String(g.sourceCited || '').trim().length > 4);

  const splitSum = Number(audit.normalTrafficPct || 0) + Number(audit.generatedTrafficPct || 0) + Number(audit.developmentalTrafficPct || 0);
  const componentsPass = Boolean(audit.trafficComponentsSeparated) && splitSum === 100;

  const checks = [
    {
      key: 'baseYearEvidence',
      label: 'Base-Year Traffic Supported by Verified Survey Evidence Cards',
      passed: Boolean(audit.baseYearSurveyLinked) && allBaseCardsEligible,
      severityIfFail: 'Critical',
      detail: allBaseCardsEligible && audit.baseYearSurveyLinked
        ? 'All base-year AADT figures trace to complete, passing Evidence Cards.'
        : 'One or more base-year AADT Evidence Cards are blocked/unverified and cannot enter the forecast.'
    },
    {
      key: 'growthSources',
      label: 'Growth Factors Have Identifiable & Verified Sources',
      passed: growthSourcesVerified,
      severityIfFail: 'Major',
      detail: growthSourcesVerified
        ? 'All passenger & freight growth rates cite verifiable economic/elasticity datasets.'
        : 'One or more growth rates rely on unverified consultant assumptions.'
    },
    {
      key: 'trafficComponents',
      label: 'Normal, Generated & Developmental Traffic Distinguished',
      passed: componentsPass,
      severityIfFail: 'Major',
      detail: componentsPass
        ? `Separated: Normal ${audit.normalTrafficPct}% | Generated ${audit.generatedTrafficPct}% | Developmental ${audit.developmentalTrafficPct}%`
        : 'Generated and developmental traffic are lumped or lack separate demand derivation.'
    },
    {
      key: 'competingCorridors',
      label: 'Competing Corridors Considered Where Relevant',
      passed: Boolean(audit.competingCorridorsConsidered),
      severityIfFail: 'Major',
      detail: audit.competingCorridorNote || 'No competing expressway/rail/parallel route diversion analysis.'
    },
    {
      key: 'assumptionsDocumented',
      label: 'Forecast Assumptions Documented',
      passed: Boolean(audit.assumptionsDocumented),
      severityIfFail: 'Minor',
      detail: audit.assumptionsDocumented ? 'Assumptions documented in Forecast Register.' : 'Missing consolidated assumptions documentation.'
    },
    {
      key: 'sensitivityAnalysis',
      label: 'Sensitivity Analysis Performed',
      passed: Boolean(audit.sensitivityAnalysisPerformed),
      severityIfFail: 'Major',
      detail: audit.sensitivityNotes || 'No sensitivity runs performed.'
    }
  ];

  const blockedCardCount = cardEvaluations.filter((c) => !c.canEnterForecast).length;
  return {
    checks,
    passedCount: checks.filter((c) => c.passed).length,
    totalCount: checks.length,
    blockedCardCount,
    overallPass: checks.every((c) => c.passed)
  };
}

export function computeEscalation(finding, config, refDateStr = CURRENT_AUDIT_DATE) {
  if (finding.status === 'Closed - Verified' || finding.status === 'Risk Accepted') {
    return { tier: 0, label: 'Resolved', daysOverdue: 0, isOverdue: false };
  }
  const ref = new Date(`${refDateStr}T00:00:00Z`);
  const due = new Date(`${finding.deadline}T00:00:00Z`);
  const diffMs = ref.getTime() - due.getTime();
  const daysOverdue = Math.floor(diffMs / 86400000);

  if (daysOverdue >= config.escalationRules.tier3DaysOverdue) {
    return { tier: 3, label: `Tier 3: ${config.escalationRules.tier3Label}`, daysOverdue, isOverdue: true };
  }
  if (daysOverdue >= config.escalationRules.tier2DaysOverdue) {
    return { tier: 2, label: `Tier 2: ${config.escalationRules.tier2Label}`, daysOverdue, isOverdue: true };
  }
  if (daysOverdue >= config.escalationRules.tier1DaysOverdue) {
    return { tier: 1, label: `Tier 1: ${config.escalationRules.tier1Label}`, daysOverdue, isOverdue: true };
  }
  return { tier: 0, label: 'Within Deadline', daysOverdue: Math.max(0, daysOverdue), isOverdue: false };
}

export function computeForecastUncertainty(project, config) {
  const audit = project.forecastAudit;
  const basePcu = Number(audit.baseYearAadtPcu) || 35000;
  const g = (Number(audit.dprDeterministicGrowthPct) || 6.0) / 100;
  const res2021 = config.researchBenchmarks.find((r) => r.id === 'res-2021') || { medianBiasPct: -6.0, baseStdDevPct: 16.0 };

  // Check accepted risks and open critical/major findings
  const acceptedRiskFindings = (project.findings || []).filter((f) => f.status === 'Risk Accepted' && f.riskAcceptance);
  const openMajorFindings = (project.findings || []).filter(
    (f) => f.severity === 'Major' && !['Closed - Verified', 'Risk Accepted'].includes(f.status)
  );
  const openCriticalFindings = (project.findings || []).filter(
    (f) => f.severity === 'Critical' && f.status !== 'Closed - Verified'
  );

  // Risk propagation: accepted risks & unresolved major gaps widen uncertainty and shift downside
  const acceptedRiskImpactPct = acceptedRiskFindings.reduce(
    (acc, f) => acc + (Number(f.riskAcceptance?.varianceImpactPct) || 5.0),
    0
  );
  const unresolvedRiskPenaltyPct = openMajorFindings.length * 4.5 + openCriticalFindings.length * 6.0;

  const baseBias = res2021.medianBiasPct; // -6.0% from 2021 brief
  const totalMedianBiasPct = baseBias - acceptedRiskImpactPct * 0.35 - openCriticalFindings.length * 2.5;
  const effectiveStdDevPct = res2021.baseStdDevPct + acceptedRiskImpactPct * 0.85 + unresolvedRiskPenaltyPct;

  const years = 20;
  const series = [];
  let detCrossYear = null;
  let p50CrossYear = null;
  let p10CrossYear = null;
  let p90CrossYear = null;
  const threshold = Number(project.designLaneThresholdPcu) || 40000;

  for (let t = 0; t <= years; t++) {
    const calendarYear = project.baseYear + t;
    const det = Math.round(basePcu * Math.pow(1 + g, t));

    // Uncertainty widens with sqrt(t/10) horizon factor, anchored at base-year data uncertainty
    const horizonScale = 0.45 + 0.55 * Math.sqrt(Math.max(0.25, t) / 10);
    const sigma = (effectiveStdDevPct / 100) * horizonScale;
    const biasFactor = 1 + (totalMedianBiasPct / 100) * Math.min(1, 0.35 + t / 12);

    const p50 = Math.round(det * biasFactor);
    const p10 = Math.round(Math.max(basePcu * 0.55, p50 * (1 - 1.2816 * sigma)));
    const p25 = Math.round(Math.max(basePcu * 0.65, p50 * (1 - 0.6745 * sigma)));
    const p75 = Math.round(p50 * (1 + 0.6745 * sigma));
    const p90 = Math.round(p50 * (1 + 1.2816 * sigma));

    if (detCrossYear === null && det >= threshold) detCrossYear = calendarYear;
    if (p50CrossYear === null && p50 >= threshold) p50CrossYear = calendarYear;
    if (p10CrossYear === null && p10 >= threshold) p10CrossYear = calendarYear;
    if (p90CrossYear === null && p90 >= threshold) p90CrossYear = calendarYear;

    series.push({ yearOffset: t, year: calendarYear, det, p10, p25, p50, p75, p90 });
  }

  const yr10 = series[10];
  const yr20 = series[20];
  const yr10RevenueGapPct = Number((((yr10.p50 - yr10.det) / yr10.det) * 100).toFixed(1));
  const yr10DownsideGapPct = Number((((yr10.p10 - yr10.det) / yr10.det) * 100).toFixed(1));

  // Cumulative traffic load proxy (relative 20-yr MSA shift)
  const sumDet = series.reduce((a, b) => a + b.det, 0);
  const sumP50 = series.reduce((a, b) => a + b.p50, 0);
  const sumP90 = series.reduce((a, b) => a + b.p90, 0);

  return {
    provisionalBlocked: openCriticalFindings.length > 0,
    basePcu,
    dprGrowthPct: Number((g * 100).toFixed(2)),
    thresholdPcu: threshold,
    researchBiasPct: baseBias,
    totalMedianBiasPct: Number(totalMedianBiasPct.toFixed(1)),
    effectiveStdDevPct: Number(effectiveStdDevPct.toFixed(1)),
    acceptedRiskImpactPct: Number(acceptedRiskImpactPct.toFixed(1)),
    acceptedRiskFindings: acceptedRiskFindings.map((f) => ({
      id: f.id,
      title: f.title,
      acceptedBy: f.riskAcceptance.acceptedBy,
      varianceImpactPct: f.riskAcceptance.varianceImpactPct
    })),
    series,
    planningImpacts: {
      detCrossYear: detCrossYear || `>${project.horizonYear}`,
      p50CrossYear: p50CrossYear || `>${project.horizonYear}`,
      p10CrossYear: p10CrossYear || `>${project.horizonYear}`,
      p90CrossYear: p90CrossYear || `>${project.horizonYear}`,
      yr10DetPcu: yr10.det,
      yr10P50Pcu: yr10.p50,
      yr10P10Pcu: yr10.p10,
      yr10P90Pcu: yr10.p90,
      yr20DetPcu: yr20.det,
      yr20P50Pcu: yr20.p50,
      yr10RevenueGapPct,
      yr10DownsideGapPct,
      p50MsaDeltaPct: Number((((sumP50 - sumDet) / sumDet) * 100).toFixed(1)),
      p90MsaDeltaPct: Number((((sumP90 - sumDet) / sumDet) * 100).toFixed(1))
    }
  };
}

export function evaluateAccountabilityGate(project, config, refDateStr = CURRENT_AUDIT_DATE) {
  const findings = project.findings || [];
  const enrichedFindings = findings.map((f) => ({
    ...f,
    escalation: computeEscalation(f, config, refDateStr)
  }));

  const openCritical = enrichedFindings.filter((f) => f.severity === 'Critical' && f.status !== 'Closed - Verified');
  const openMajorUnaccepted = enrichedFindings.filter(
    (f) => f.severity === 'Major' && !['Closed - Verified', 'Risk Accepted'].includes(f.status)
  );
  const riskAccepted = enrichedFindings.filter((f) => f.status === 'Risk Accepted');
  const closed = enrichedFindings.filter((f) => f.status === 'Closed - Verified');
  const overdue = enrichedFindings.filter((f) => f.escalation.isOverdue);

  const blockingReasons = [];
  if (openCritical.length > 0) {
    blockingReasons.push(`${openCritical.length} Critical finding(s) open (${openCritical.map((f) => f.id).join(', ')}): DPR approval & milestone payment strictly blocked.`);
  }
  if (openMajorUnaccepted.length > 0) {
    blockingReasons.push(`${openMajorUnaccepted.length} Major finding(s) open without written Risk Acceptance (${openMajorUnaccepted.map((f) => f.id).join(', ')}).`);
  }

  const blockedCards = (project.evidenceCards || []).filter((c) => !evaluateEvidenceCard(c).canEnterForecast);
  if (blockedCards.length > 0) {
    blockingReasons.push(`${blockedCards.length} Evidence Card(s) incomplete or failed (${blockedCards.map((c) => c.id).join(', ')}): excluded from verified forecast.`);
  }

  const approvalAllowed = openCritical.length === 0 && openMajorUnaccepted.length === 0;
  const paymentHold = openCritical.length > 0;

  return {
    approvalAllowed,
    approvalStatusLabel: project.governance?.finalApproved
      ? 'APPROVED & SIGNED OFF'
      : approvalAllowed
        ? 'ELIGIBLE FOR SIGN-OFF'
        : 'BLOCKED — CANNOT APPROVE',
    paymentHold,
    paymentStatusLabel: paymentHold
      ? `ON HOLD (Rs ${project.milestoneAmountCr} Cr — ${project.milestoneName})`
      : `RELEASE ELIGIBLE (Rs ${project.milestoneAmountCr} Cr)`,
    counts: {
      total: findings.length,
      openCritical: openCritical.length,
      openMajorUnaccepted: openMajorUnaccepted.length,
      riskAccepted: riskAccepted.length,
      closed: closed.length,
      overdue: overdue.length,
      blockedCards: blockedCards.length
    },
    blockingReasons,
    enrichedFindings
  };
}

export function buildEvidenceReportSnapshot(project, config, checkpoint, lockedBy) {
  const uncertainty = computeForecastUncertainty(project, config);
  const gate = evaluateAccountabilityGate(project, config);
  const nextVersionNum = (project.evidenceReports?.length || 0) + 1;
  const version = `v${nextVersionNum}.0`;
  const reportNumber = `TT-RPT-${project.id.split('-')[1]?.toUpperCase() || 'DPR'}-00${nextVersionNum}`;
  const lockedAt = new Date().toISOString();

  const payload = {
    version,
    checkpoint,
    reportNumber,
    lockedAt,
    lockedBy,
    projectCode: project.code,
    evidenceCards: project.evidenceCards,
    findings: project.findings,
    uncertaintySummary: uncertainty.planningImpacts,
    signOffLedger: project.governance?.signOffLedger || []
  };

  const sha256 = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');

  const prev = project.evidenceReports?.[project.evidenceReports.length - 1];
  const prevFindings = prev?.snapshot?.findingCount ?? 0;
  const prevVisits = prev?.snapshot?.fieldVisitsCount ?? 0;
  const fieldVisitsCount = (project.findings || []).filter((f) => Boolean(f.fieldVerification)).length;

  const changesFromPrev = prev
    ? `Compared to ${prev.version}: Findings ${prevFindings} -> ${project.findings.length}; Field verifications ${prevVisits} -> ${fieldVisitsCount}; Open Critical ${prev.openCriticalCount} -> ${gate.counts.openCritical}; Accepted Risks ${prev.acceptedRisksCount} -> ${gate.counts.riskAccepted}.`
    : 'Initial locked Evidence Report baseline.';

  return {
    version,
    checkpoint,
    reportNumber,
    lockedAt,
    lockedBy,
    sha256,
    summary: `Locked at ${checkpoint}. Open Critical: ${gate.counts.openCritical}, Open Major: ${gate.counts.openMajorUnaccepted}, Accepted Risks: ${gate.counts.riskAccepted}.`,
    openCriticalCount: gate.counts.openCritical,
    openMajorCount: gate.counts.openMajorUnaccepted,
    acceptedRisksCount: gate.counts.riskAccepted,
    snapshot: {
      baseYearAadtPcu: project.forecastAudit.baseYearAadtPcu,
      p50Year10Pcu: uncertainty.planningImpacts.yr10P50Pcu,
      cardCount: project.evidenceCards.length,
      findingCount: project.findings.length,
      fieldVisitsCount,
      signOffs: (project.governance?.signOffLedger || []).map((s) => ({
        name: s.officerName,
        role: s.role,
        date: s.date
      }))
    },
    changesFromPrev
  };
}

export function runAutomatedDetectionSweep(project, config) {
  const newFindings = [];
  const existingTitles = new Set((project.findings || []).map((f) => f.title));
  let seq = (project.findings?.length || 0) + 1;
  const padId = () => `FND-2026-${String(seq++).padStart(3, '0')}`;

  // Check Survey Integrity
  for (const srv of project.surveys || []) {
    const res = evaluateSurveyIntegrity(srv, config);
    for (const chk of res.checks) {
      if (!chk.passed) {
        const title = `[Auto] ${srv.id} (${srv.stationName}): ${chk.label} Failed`;
        const alreadyCovered = [...existingTitles].some((t) =>
          t.includes(srv.stationName.split('(')[0].trim()) || t === title
        );
        if (!alreadyCovered) {
          newFindings.push({
            id: padId(),
            title,
            description: chk.detail,
            severity: chk.severityIfFail,
            moduleOrigin: 'Survey Integrity Checker',
            linkedFigureId: project.evidenceCards?.[0]?.id || 'EC-01',
            ownerName: project.consultantLead,
            ownerOrg: project.consultantFirm,
            createdAt: CURRENT_AUDIT_DATE,
            deadline: '2026-12-20',
            status: 'Open',
            consultantResponse: null,
            fieldVerification: null,
            reviewerDecision: null,
            riskAcceptance: null,
            history: [{ date: CURRENT_AUDIT_DATE, actor: 'TrafficTrace Audit Sweep', action: `Auto-detected ${chk.severityIfFail} gap in ${srv.id}.` }]
          });
          existingTitles.add(title);
        }
      }
    }
  }

  // Check Reconciliation
  for (const rec of project.reconciliations || []) {
    const res = evaluateReconciliation(rec, config);
    if (res.status === 'FAIL') {
      const title = `[Auto] ${rec.id} (${rec.corridorSegment}): Unexplained ${res.unexplainedPct}% Multi-Source Variance`;
      if (!existingTitles.has(title)) {
        newFindings.push({
          id: padId(),
          title,
          description: `Primary (${rec.primarySource}: ${rec.primaryAadtVeh}) vs Secondary (${rec.secondarySource}: ${rec.secondaryAadtVeh}) leaves ${res.unexplainedVeh} veh/day (${res.unexplainedPct}%) unexplained.`,
          severity: 'Major',
          moduleOrigin: 'Multi-Source Reconciliation Engine',
          linkedFigureId: project.evidenceCards?.[0]?.id || 'EC-01',
          ownerName: project.consultantLead,
          ownerOrg: project.consultantFirm,
          createdAt: CURRENT_AUDIT_DATE,
          deadline: '2026-12-20',
          status: 'Open',
          consultantResponse: null,
          fieldVerification: null,
          reviewerDecision: null,
          riskAcceptance: null,
          history: [{ date: CURRENT_AUDIT_DATE, actor: 'TrafficTrace Audit Sweep', action: `Auto-detected Major reconciliation variance in ${rec.id}.` }]
        });
        existingTitles.add(title);
      }
    }
  }

  // Check Seasonal Adjustments
  for (const sea of project.seasonalAdjustments || []) {
    const res = evaluateSeasonalAdjustment(sea, config);
    if (res.status === 'CRITICAL FAIL') {
      const title = `[Auto] ${sea.id} (${sea.stationName}): Seasonal Adjustment Unsupported`;
      if (!existingTitles.has(title)) {
        newFindings.push({
          id: padId(),
          title,
          description: res.checks.filter((c) => !c.passed).map((c) => c.detail).join(' | '),
          severity: 'Critical',
          moduleOrigin: 'Seasonal Adjustment Validator',
          linkedFigureId: project.evidenceCards?.[0]?.id || 'EC-01',
          ownerName: project.consultantLead,
          ownerOrg: project.consultantFirm,
          createdAt: CURRENT_AUDIT_DATE,
          deadline: '2026-12-18',
          status: 'Open',
          consultantResponse: null,
          fieldVerification: null,
          reviewerDecision: null,
          riskAcceptance: null,
          history: [{ date: CURRENT_AUDIT_DATE, actor: 'TrafficTrace Audit Sweep', action: `Auto-detected Critical seasonal validation failure in ${sea.id}.` }]
        });
        existingTitles.add(title);
      }
    }
  }

  // Check Evidence Card Completeness
  for (const card of project.evidenceCards || []) {
    const res = evaluateEvidenceCard(card);
    if (!res.isComplete) {
      const missing = res.fields.filter((f) => !f.filled).map((f) => f.label).join(', ');
      const title = `[Auto] ${card.id} (${card.figureName}): Incomplete Evidence Card`;
      if (!existingTitles.has(title)) {
        newFindings.push({
          id: padId(),
          title,
          description: `Evidence Card missing required field(s): ${missing}. Figure is blocked from entering forecast.`,
          severity: card.figureRole === 'base_aadt' ? 'Critical' : 'Major',
          moduleOrigin: 'Evidence Card Builder',
          linkedFigureId: card.id,
          ownerName: card.owner || project.consultantLead,
          ownerOrg: project.consultantFirm,
          createdAt: CURRENT_AUDIT_DATE,
          deadline: '2026-12-18',
          status: 'Open',
          consultantResponse: null,
          fieldVerification: null,
          reviewerDecision: null,
          riskAcceptance: null,
          history: [{ date: CURRENT_AUDIT_DATE, actor: 'TrafficTrace Audit Sweep', action: `Auto-flagged incomplete Evidence Card ${card.id}.` }]
        });
        existingTitles.add(title);
      }
    }
  }

  return newFindings;
}

export function computePatternReport(projects, config, refDateStr = CURRENT_AUDIT_DATE) {
  const byProject = [];
  const consultantMap = new Map();
  const officeMap = new Map();

  for (const p of projects) {
    const gate = evaluateAccountabilityGate(p, config, refDateStr);
    const openCount = gate.counts.openCritical + gate.counts.openMajorUnaccepted;

    byProject.push({
      id: p.id,
      code: p.code,
      name: p.name,
      consultantFirm: p.consultantFirm,
      approvingOffice: p.approvingOffice,
      openCritical: gate.counts.openCritical,
      openMajor: gate.counts.openMajorUnaccepted,
      overdue: gate.counts.overdue,
      riskAccepted: gate.counts.riskAccepted,
      closed: gate.counts.closed,
      paymentHold: gate.paymentHold,
      approvalAllowed: gate.approvalAllowed
    });

    const cEntry = consultantMap.get(p.consultantFirm) || {
      name: p.consultantFirm, projects: 0, openCritical: 0, openMajor: 0, overdue: 0, riskAccepted: 0, closed: 0
    };
    cEntry.projects += 1;
    cEntry.openCritical += gate.counts.openCritical;
    cEntry.openMajor += gate.counts.openMajorUnaccepted;
    cEntry.overdue += gate.counts.overdue;
    cEntry.riskAccepted += gate.counts.riskAccepted;
    cEntry.closed += gate.counts.closed;
    consultantMap.set(p.consultantFirm, cEntry);

    const oEntry = officeMap.get(p.approvingOffice) || {
      name: p.approvingOffice, projects: 0, openCritical: 0, openMajor: 0, overdue: 0, riskAccepted: 0, blockedProjects: 0
    };
    oEntry.projects += 1;
    oEntry.openCritical += gate.counts.openCritical;
    oEntry.openMajor += gate.counts.openMajorUnaccepted;
    oEntry.overdue += gate.counts.overdue;
    oEntry.riskAccepted += gate.counts.riskAccepted;
    if (!gate.approvalAllowed) oEntry.blockedProjects += 1;
    officeMap.set(p.approvingOffice, oEntry);
  }

  return {
    quarter: 'Q4 2026 (Oct–Dec)',
    byProject,
    byConsultant: Array.from(consultantMap.values()),
    byApprovingOffice: Array.from(officeMap.values())
  };
}
