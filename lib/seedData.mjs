/**
 * Seed datasets, placeholder IRC 2026 / NHAI threshold configuration,
 * and research benchmark parameters for TrafficTrace.
 *
 * NOTE: Flag thresholds and enforcement steps are explicitly marked as placeholders
 * pending verification against final IRC 2026 clauses and NHAI contract terms.
 * Research figures come from the user brief and should be verified against original papers.
 */

export const STORE_SCHEMA_VERSION = 2;

export const DEFAULT_CONFIG = {
  thresholdStatus: 'PLACEHOLDER — Pending IRC 2026 & NHAI Contract Clause Verification',
  surveyMinDays: 7,
  surveyMinHours: 168,
  requiredVehicleClasses: [
    'Car / Jeep / Van',
    'LCV',
    '2-Axle Truck',
    '3-Axle Truck',
    'MAV (4-6 Axle)',
    'Bus',
    '2-Wheeler',
    '3-Wheeler / Auto'
  ],
  reconciliationVarianceWarnPct: 5.0,
  reconciliationVarianceFailPct: 10.0,
  seasonalFactorMin: 0.80,
  seasonalFactorMax: 1.25,
  escalationRules: {
    tier1DaysOverdue: 1,
    tier1Label: "Consultant's Traffic Lead",
    tier2DaysOverdue: 7,
    tier2Label: 'Consultant Firm Head & Project Director (PD)',
    tier3DaysOverdue: 15,
    tier3Label: "Authority's Head of Project (NHAI HQ / CGM)"
  },
  researchBenchmarks: [
    {
      id: 'res-2021',
      title: 'Estimating the Uncertainty of Traffic Forecasts from Their Historical Accuracy',
      year: 2021,
      sample: '3,912 observations from 1,291 road projects',
      keyFinding: 'Median observed traffic was 6% below the forecast, with substantial variation across projects.',
      medianBiasPct: -6.0,
      baseStdDevPct: 16.0,
      verificationNote: 'Figures from brief — verify exact confidence intervals and road-type stratification against original paper before contract adoption.'
    },
    {
      id: 'res-2020',
      title: 'Managing Traffic Forecast Uncertainty',
      year: 2020,
      sample: '39 studies examined',
      keyFinding: 'Forecast errors materially affect investment decisions, lane expansion timing, and financial viability.',
      verificationNote: 'Figures from brief — verify exact elasticity and NPV/EIRR sensitivity ranges against original paper before policy adoption.'
    }
  ]
};

export const ROLES = [
  { id: 'auditor', label: 'Lead Traffic Auditor', org: 'Independent Technical Audit Unit', canEditAudit: true, canSubmitResponse: false, canFieldVerify: false, canReviewClose: false, canAcceptRisk: false, canApproveDPR: false },
  { id: 'consultant', label: 'DPR Consultant', org: 'Highway Design Consultancy', canEditAudit: false, canSubmitResponse: true, canFieldVerify: false, canReviewClose: false, canAcceptRisk: false, canApproveDPR: false },
  { id: 'monitoring', label: 'Field Monitoring Officer', org: 'Independent Field Verification Cell', canEditAudit: false, canSubmitResponse: false, canFieldVerify: true, canReviewClose: false, canAcceptRisk: false, canApproveDPR: false },
  { id: 'reviewer', label: 'Independent Reviewer', org: 'NHAI Technical Review Panel', canEditAudit: false, canSubmitResponse: false, canFieldVerify: false, canReviewClose: true, canAcceptRisk: false, canApproveDPR: false },
  { id: 'authority', label: 'Approving Authority (PD / CGM)', org: 'NHAI Project Implementation Unit / HQ', canEditAudit: false, canSubmitResponse: false, canFieldVerify: false, canReviewClose: true, canAcceptRisk: true, canApproveDPR: true }
];

export function createInitialStore() {
  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    config: structuredClone(DEFAULT_CONFIG),
    activeProjectId: 'dpr-nh44-nagpur',
    projects: [
      createProjectNH44(),
      createProjectNH48(),
      createProjectNH19(),
      createProjectNH27Assam(),
      createProjectChennaiPort()
    ]
  };
}

function createProjectNH44() {
  return {
    id: 'dpr-nh44-nagpur',
    code: 'NHAI/DPR/2026/MH-044',
    name: 'NH-44 Nagpur–Hinganghat–Adilabad Corridor (4-to-6 Laning)',
    corridorLengthKm: 112.4,
    state: 'Maharashtra / Telangana',
    consultantFirm: 'Vanguard Infra Consultants Pvt. Ltd.',
    consultantLead: 'Er. Rajeshwar Kulkarni',
    approvingOffice: 'RO Nagpur / PIU-Nagpur',
    projectDirector: 'Sh. Arvind Deshmukh, PD (PIU-Nagpur)',
    authorityHead: 'Smt. Meenakshi Iyer, CGM (Tech), NHAI HQ',
    milestoneName: 'Milestone 2: Draft DPR Traffic & Financial Viability',
    milestoneAmountCr: 2.85,
    baseYear: 2026,
    horizonYear: 2046,
    designLaneThresholdPcu: 40000,
    proposedLanes: 6,
    currentLanes: 4,
    surveys: [
      {
        id: 'SRV-01',
        stationName: 'Km 42+500 (Butibori Industrial Junction)',
        statedLocation: 'Km 42+500 (Butibori Industrial Junction)',
        coveredLocation: 'Km 42+500 (Butibori Industrial Junction)',
        method: 'ATCC + Manual Classified Volume Count (CVC)',
        startDate: '2026-02-10',
        endDate: '2026-02-16',
        observationDays: 7,
        observationHours: 168,
        observedAdtVeh: 28450,
        observedAdtPcu: 43180,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'Post-harvest Rabi freight movement documented; cross-checked with Feb monthly toll index.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: 'Minor 6-hr localized diversion on 12-Feb due to utility shifting; excluded and interpolated from parallel day.',
        statusNote: 'Complete 7-day 24x7 count with all 8 IRC classes.'
      },
      {
        id: 'SRV-02',
        stationName: 'Km 84+200 (Hinganghat Bypass Entry)',
        statedLocation: 'Km 84+200 (Hinganghat Mainline & Bypass)',
        coveredLocation: 'Km 81+000 (3.2 km upstream before SH-262 junction)',
        method: 'Manual Classified Volume Count',
        startDate: '2026-03-18',
        endDate: '2026-03-22',
        observationDays: 5,
        observationHours: 120,
        observedAdtVeh: 19620,
        observedAdtPcu: 31440,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus'
        ],
        seasonalAccounted: false,
        seasonalNote: 'No seasonal adjustment factor justification supplied for late-March agricultural off-peak.',
        abnormalConditionsFlagged: false,
        abnormalConditionsDesc: 'No abnormal conditions noted in survey log, though local Mandi festival occurred 20-Mar.',
        statusNote: '5-day count only; misses 2-Wheeler & 3-Wheeler classes; 3.2 km location mismatch.'
      }
    ],
    reconciliations: [
      {
        id: 'REC-01',
        corridorSegment: 'Km 42+500 (Butibori – Borkhedi Toll Section)',
        primarySource: 'DPR CVC Survey (Feb 2026)',
        primaryAadtVeh: 29870,
        secondarySource: 'NHAI FASTag / ETC Toll Plaza Log (FY 2025-26)',
        secondaryAadtVeh: 24910,
        tollExemptEstimateVeh: 2850,
        competingRouteNote: '2-Wheelers & local tractors (~2,850 veh/day) exempt at toll plaza; 400 local cars use parallel village link.',
        periodDiffNote: 'Survey in Feb (1.05x monthly index) vs 12-month FY average.',
        explanationStatus: 'Partially Explained',
        explainedVarianceVeh: 3250,
        unexplainedNote: 'Remaining 1,710 veh/day (~5.7%) gap in 3-Axle and MAV counts between CVC and FASTag logs has no quantitative audit note.'
      },
      {
        id: 'REC-02',
        corridorSegment: 'Km 84+200 (Hinganghat – Kelzar Section)',
        primarySource: 'DPR Manual Survey (Mar 2026)',
        primaryAadtVeh: 22955,
        secondarySource: 'MoRTH Historical Traffic Census (2024 Escalated)',
        secondaryAadtVeh: 17800,
        tollExemptEstimateVeh: 0,
        competingRouteNote: '',
        periodDiffNote: 'DPR cites 28.9% higher traffic than 2024 census escalated at 6% p.a.',
        explanationStatus: 'Unexplained',
        explainedVarianceVeh: 0,
        unexplainedNote: 'No explanation provided for 5,155 veh/day (+28.9%) divergence from historical MoRTH count.'
      }
    ],
    seasonalAdjustments: [
      {
        id: 'SEA-01',
        stationId: 'SRV-01',
        stationName: 'Km 42+500 (Butibori Junction)',
        adtVeh: 28450,
        seasonalFactor: 1.05,
        aadtVeh: 29873,
        basisDataset: 'Borkhedi Toll Plaza 12-Month ETC Index (Apr 2025 – Mar 2026)',
        historicalYearsCovered: 3,
        classWiseApplied: true,
        supportingNotes: 'Feb factor 1.05 derived from 36-month toll plaza monthly variation curve (Car 1.02, MAV 1.08).'
      },
      {
        id: 'SEA-02',
        stationId: 'SRV-02',
        stationName: 'Km 84+200 (Hinganghat Bypass Entry)',
        adtVeh: 19620,
        seasonalFactor: 1.17,
        aadtVeh: 22955,
        basisDataset: '',
        historicalYearsCovered: 0,
        classWiseApplied: false,
        supportingNotes: 'Blanket 1.17 uplift applied in spreadsheet without fuel-sale or toll-index source.'
      }
    ],
    forecastAudit: {
      baseYearAadtPcu: 45340,
      dprDeterministicGrowthPct: 6.8,
      baseYearSurveyLinked: false,
      growthFactorSources: [
        { category: 'Passenger Cars & 2W', ratePct: 7.5, elasticity: 1.15, sourceCited: 'Maharashtra Economic Survey 2025-26 GSDP (6.5%)', verified: true },
        { category: 'Commercial Freight (MAV/3-Axle)', ratePct: 6.4, elasticity: 0.98, sourceCited: 'Consultant internal assumption (no RBI/MoSPI citation)', verified: false }
      ],
      trafficComponentsSeparated: false,
      normalTrafficPct: 86,
      generatedTrafficPct: 14,
      developmentalTrafficPct: 0,
      competingCorridorsConsidered: false,
      competingCorridorNote: 'Samruddhi Mahamarg spur & Wardha rail freight corridor diversion not modeled.',
      assumptionsDocumented: true,
      sensitivityAnalysisPerformed: false,
      sensitivityNotes: 'DPR contains single deterministic growth projection only; no +/-1.5% growth or toll elasticity test.'
    },
    evidenceCards: [
      {
        id: 'EC-01',
        figureName: 'Station 1 Base-Year AADT (Km 42+500)',
        figureValue: '29,873 veh/day (45,340 PCU)',
        figureRole: 'base_aadt',
        source: '7-day ATCC + CVC survey at Km 42+500 (10–16 Feb 2026), Borkhedi Toll ETC FY26',
        transformation: 'ADT 28,450 × Seasonal Factor 1.05 (3-yr Borkhedi toll monthly index) = 29,873 veh/day; IRC:64 PCU factors applied.',
        assumption: '6-hr diversion on 12-Feb interpolated from adjacent weekday mean; 2W toll-exempt share estimated at 2,850 veh/day.',
        owner: 'Er. Rajeshwar Kulkarni (Traffic Lead, Vanguard Infra)',
        checkResult: 'Pass',
        checkNotes: '7-day period & 8 vehicle classes verified; minor toll reconciliation variance (5.7%) tracked in REC-01.'
      },
      {
        id: 'EC-02',
        figureName: 'Station 2 Base-Year AADT (Km 84+200)',
        figureValue: '22,955 veh/day (36,785 PCU)',
        figureRole: 'base_aadt',
        source: '5-day Manual CVC at Km 81+000 (18–22 Mar 2026) — location & duration mismatch',
        transformation: 'ADT 19,620 × Blanket Seasonal Factor 1.17 = 22,955 veh/day (PCU extrapolated without 2W/3W counts).',
        assumption: '',
        owner: 'Er. Rajeshwar Kulkarni (Traffic Lead, Vanguard Infra)',
        checkResult: 'Fail',
        checkNotes: 'Blocked: incomplete 5-day survey, missing 2W/3W classes, unsourced SF 1.17, +28.9% unexplained gap vs MoRTH.'
      },
      {
        id: 'EC-03',
        figureName: 'Commercial Freight Growth Rate (MAV / 3-Axle)',
        figureValue: '6.4% p.a. (2026–2036)',
        figureRole: 'growth_rate',
        source: '',
        transformation: 'Applied uniform 6.4% CAGR across 2-Axle, 3-Axle, and MAV segments.',
        assumption: 'Assumed industrial corridor expansion without elasticity regression or DFC freight shift deduction.',
        owner: 'Er. Sneha Patwardhan (Transport Economist, Vanguard Infra)',
        checkResult: 'Fail',
        checkNotes: 'No identifiable economic/statistical source cited for 6.4% freight growth.'
      },
      {
        id: 'EC-04',
        figureName: 'Generated & Developmental Traffic Uplift',
        figureValue: '+14.0% combined uplift in Year 1–3',
        figureRole: 'generated_split',
        source: 'DPR Chapter 4 Table 4.9 (lumped figure)',
        transformation: 'Added flat +14% to base corridor traffic post-6-laning completion.',
        assumption: 'Lumps generated and developmental traffic together; no SEZ/MMLP land-use trip generation model.',
        owner: 'Er. Sneha Patwardhan (Transport Economist, Vanguard Infra)',
        checkResult: 'Fail',
        checkNotes: 'Fails Traffic Forecast Auditor rule: normal, generated, and developmental traffic must be separated.'
      }
    ],
    findings: [
      {
        id: 'FND-2026-001',
        title: 'Station 2 Base-Year AADT (Km 84+200) Untraceable to Valid Survey Evidence',
        description: 'Survey SRV-02 ran only 5 days (120 hrs vs 168-hr placeholder min), missed 2W/3W classes, was recorded at Km 81+000 instead of Km 84+200, and cannot ground base-year AADT.',
        severity: 'Critical',
        moduleOrigin: 'Survey Integrity Checker & Evidence Card Builder',
        linkedFigureId: 'EC-02',
        ownerName: 'Er. Rajeshwar Kulkarni',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-12',
        deadline: '2026-11-26',
        status: 'Open',
        consultantResponse: null,
        fieldVerification: null,
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-12', actor: 'TrafficTrace Audit Engine', action: 'Generated Critical finding FND-2026-001 (blocks DPR approval & Milestone 2 payment).' }
        ]
      },
      {
        id: 'FND-2026-002',
        title: 'Unsourced Blanket Seasonal Factor (1.17) on Hinganghat Section',
        description: 'Conversion from ADT 19,620 to AADT 22,955 uses SF = 1.17 with zero historical toll index, fuel sale, or IRC monthly basis.',
        severity: 'Critical',
        moduleOrigin: 'Seasonal Adjustment Validator',
        linkedFigureId: 'EC-02',
        ownerName: 'Er. Rajeshwar Kulkarni',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-12',
        deadline: '2026-11-20',
        status: 'Response Submitted',
        consultantResponse: {
          submittedBy: 'Er. Rajeshwar Kulkarni (DPR Consultant)',
          submittedAt: '2026-11-29',
          note: 'Adopted SF 1.17 based on regional experience from adjacent state highway DPR.',
          correctedValue: 'AADT 22,955 (unchanged)',
          evidenceRef: 'Letter Ref: VIC/NH44/2026/118 (no dataset attached)'
        },
        fieldVerification: null,
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-12', actor: 'TrafficTrace Audit Engine', action: 'Generated Critical finding FND-2026-002.' },
          { date: '2026-11-29', actor: 'Er. Rajeshwar Kulkarni', action: 'Submitted letter response citing regional experience; awaits independent field & dataset verification.' }
        ]
      },
      {
        id: 'FND-2026-003',
        title: 'Unexplained +28.9% Divergence Between Survey & MoRTH Historical Census (Km 84+200)',
        description: 'DPR AADT (22,955) exceeds escalated 2024 MoRTH count (17,800) by 5,155 veh/day without toll-exempt or competing route reconciliation.',
        severity: 'Major',
        moduleOrigin: 'Multi-Source Reconciliation Engine',
        linkedFigureId: 'EC-02',
        ownerName: 'Er. Rajeshwar Kulkarni',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-14',
        deadline: '2026-12-03',
        status: 'Field Verification Pending',
        consultantResponse: {
          submittedBy: 'Er. Rajeshwar Kulkarni (DPR Consultant)',
          submittedAt: '2026-12-01',
          note: 'Attributes +5,155 veh/day to new Cotton Ginning Cluster and local diversion from SH-262.',
          correctedValue: '21,840 veh/day (revised)',
          evidenceRef: 'Mandi gate register extract + revised Excel sheet'
        },
        fieldVerification: {
          officerName: 'Sh. Vikramaditya Rao (Field Monitoring Officer)',
          visitDate: '2026-12-04',
          unannounced: true,
          recountHours: 12,
          recountObservedVehPerHr: 790,
          tollComparisonNote: 'Sample 12-hr recount extrapolates to ~18,960 veh/day; FASTag at Kelzar shows 15,200 ETC + ~2,900 exempt.',
          fixObservedInData: false,
          photoRef: 'IMG_KM84_RECOUNT_20261204.jpg (Geo-tagged 20.551N, 78.842E)',
          verdict: 'Discrepancy Persists'
        },
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-14', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-003.' },
          { date: '2026-12-01', actor: 'Er. Rajeshwar Kulkarni', action: 'Submitted revised figure 21,840 citing Mandi cluster.' },
          { date: '2026-12-04', actor: 'Sh. Vikramaditya Rao', action: 'Conducted unannounced 12-hr field recount; observed ~18,960 veh/day vs consultant revised 21,840.' }
        ]
      },
      {
        id: 'FND-2026-004',
        title: 'Commercial Freight Growth Rate (6.4%) Lacks Statistical Source & Sensitivity Analysis Missing',
        description: 'Freight CAGR of 6.4% has no identifiable economic source; normal, generated (+14% lumped), and developmental traffic are not separated.',
        severity: 'Major',
        moduleOrigin: 'Traffic Forecast Auditor',
        linkedFigureId: 'EC-03',
        ownerName: 'Er. Sneha Patwardhan',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-15',
        deadline: '2026-12-12',
        status: 'Open',
        consultantResponse: null,
        fieldVerification: null,
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-15', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-004.' }
        ]
      },
      {
        id: 'FND-2026-005',
        title: 'Butibori 6-Hour Utility Diversion Interpolation Log Missing Timestamped Appendix',
        description: 'Survey SRV-01 documented a 6-hr diversion on 12-Feb and interpolated data, but raw hourly sheets lacked signed supervisor timestamp.',
        severity: 'Minor',
        moduleOrigin: 'Survey Integrity Checker',
        linkedFigureId: 'EC-01',
        ownerName: 'Er. Rajeshwar Kulkarni',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-15',
        deadline: '2026-12-18',
        status: 'Closed - Verified',
        consultantResponse: {
          submittedBy: 'Er. Rajeshwar Kulkarni (DPR Consultant)',
          submittedAt: '2026-11-22',
          note: 'Uploaded signed ATCC raw hourly CSV and supervisor log for 12-Feb.',
          correctedValue: '28,450 veh/day (confirmed)',
          evidenceRef: 'Annexure-II_SRV01_Hourly_Signed.pdf'
        },
        fieldVerification: {
          officerName: 'Sh. Vikramaditya Rao (Field Monitoring Officer)',
          visitDate: '2026-11-24',
          unannounced: true,
          recountHours: 8,
          recountObservedVehPerHr: 1210,
          tollComparisonNote: 'Matches Borkhedi ATCC hourly profile within 2.1%.',
          fixObservedInData: true,
          photoRef: 'IMG_KM42_ATCC_20261124.jpg',
          verdict: 'Verified on Ground'
        },
        reviewerDecision: {
          reviewerName: 'Dr. Anand Narayanan (Independent Reviewer)',
          decision: 'Accepted',
          decidedAt: '2026-11-25',
          note: 'Raw hourly logs and unannounced ATCC cross-check verified. Closed.'
        },
        riskAcceptance: null,
        history: [
          { date: '2026-11-15', actor: 'TrafficTrace Audit Engine', action: 'Generated Minor finding FND-2026-005.' },
          { date: '2026-11-22', actor: 'Er. Rajeshwar Kulkarni', action: 'Submitted signed hourly ATCC appendix.' },
          { date: '2026-11-24', actor: 'Sh. Vikramaditya Rao', action: 'Field check confirmed ATCC log integrity.' },
          { date: '2026-11-25', actor: 'Dr. Anand Narayanan', action: 'Accepted and closed finding FND-2026-005.' }
        ]
      },
      {
        id: 'FND-2026-006',
        title: 'Observation for Record: MIHAN Cargo Hub Phase-II Commissioning Expected Q3 2027',
        description: 'Informational record noting upcoming air-cargo feeder traffic near Km 38 that may shift LCV composition post-2027.',
        severity: 'Info',
        moduleOrigin: 'Traffic Forecast Auditor',
        linkedFigureId: 'EC-01',
        ownerName: 'Er. Sneha Patwardhan',
        ownerOrg: 'Vanguard Infra Consultants Pvt. Ltd.',
        createdAt: '2026-11-16',
        deadline: '2026-12-28',
        status: 'Open',
        consultantResponse: null,
        fieldVerification: null,
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-16', actor: 'TrafficTrace Audit Engine', action: 'Logged Info observation FND-2026-006 for record.' }
        ]
      }
    ],
    evidenceReports: [
      {
        version: 'v1.0',
        checkpoint: 'Checkpoint 1: Post-Survey',
        reportNumber: 'TT-RPT-NH44-001',
        lockedAt: '2026-11-11T17:30:00Z',
        lockedBy: 'Lead Traffic Auditor (Automated Technical Unit)',
        sha256: '8f4e2a91c0d7b5e3f11a98c4d2e6b709a145c38f21e6d04a7b8c9e01f2345678',
        summary: 'Post-survey raw data capture lock. Flagged 5-day duration and missing classes at Km 84+200.',
        openCriticalCount: 2,
        openMajorCount: 0,
        acceptedRisksCount: 0,
        snapshot: {
          baseYearAadtPcu: 45340,
          p50Year10Pcu: null,
          cardCount: 4,
          findingCount: 2,
          fieldVisitsCount: 0,
          signOffs: [{ name: 'Lead Traffic Auditor', role: 'Post-Survey Lock', date: '2026-11-11' }]
        },
        changesFromPrev: 'Initial post-survey baseline lock.'
      }
    ],
    governance: {
      proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
      signOffLedger: [
        {
          id: 'SIG-01',
          type: 'Audit Initiation',
          officerName: 'Sh. Arvind Deshmukh',
          role: 'Project Director (PIU-Nagpur)',
          date: '2026-11-10',
          status: 'Recorded',
          notes: 'Referred Draft DPR Traffic Chapter for independent TrafficTrace validation.'
        }
      ],
      disclosureLog: [
        { target: 'Oversight Body (NHAI Independent Technical Audit Committee)', status: 'Pending Checkpoint 2 Lock', lastSent: '—' },
        { target: 'Public Disclosure Portal (Redacted Evidence Summary per RTI / NHAI Policy)', status: 'Pending Final Sign-Off', lastSent: '—' }
      ],
      finalApproved: false
    }
  };
}

function createProjectNH48() {
  return {
    id: 'dpr-nh48-bharuch',
    code: 'NHAI/DPR/2026/GJ-048',
    name: 'NH-48 Surat–Bharuch Freight Bypass & Access-Controlled Spur',
    corridorLengthKm: 64.8,
    state: 'Gujarat',
    consultantFirm: 'Apex Transport Planners LLP',
    consultantLead: 'Dr. Kavita Mehta',
    approvingOffice: 'RO Gandhinagar / PIU-Bharuch',
    projectDirector: 'Sh. Pradeep Solanki, PD (PIU-Bharuch)',
    authorityHead: 'Sh. R. K. Verma, CGM (Tech), NHAI HQ',
    milestoneName: 'Milestone 3: Final DPR Approval & Bid Parameter Lock',
    milestoneAmountCr: 3.40,
    baseYear: 2026,
    horizonYear: 2046,
    designLaneThresholdPcu: 50000,
    proposedLanes: 8,
    currentLanes: 6,
    surveys: [
      {
        id: 'SRV-101',
        stationName: 'Km 214+000 (Ankleshwar GIDC Entry)',
        statedLocation: 'Km 214+000 (Ankleshwar GIDC Entry)',
        coveredLocation: 'Km 214+000 (Ankleshwar GIDC Entry)',
        method: 'ATCC + Video-Verified CVC',
        startDate: '2026-01-14',
        endDate: '2026-01-20',
        observationDays: 7,
        observationHours: 168,
        observedAdtVeh: 41200,
        observedAdtPcu: 68400,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'Adjusted using 5-year Bharuch Toll Plaza monthly ETC seasonality index.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: 'Uttarayan kite festival (14-Jan) lower commercial movement logged and weighted using 5-yr Jan weekday factor.',
        statusNote: 'Complete 7-day video-verified survey.'
      },
      {
        id: 'SRV-102',
        stationName: 'Km 241+500 (Narmada Bridge North Approach)',
        statedLocation: 'Km 241+500 (Narmada Bridge North Approach)',
        coveredLocation: 'Km 241+500 (Narmada Bridge North Approach)',
        method: 'Radar Speed & Axle Classifier + Video Backup',
        startDate: '2026-01-22',
        endDate: '2026-01-29',
        observationDays: 8,
        observationHours: 192,
        observedAdtVeh: 38950,
        observedAdtPcu: 64120,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: '8-day winter baseline aligned with 60-month Narmada toll archive.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: 'Republic Day (26-Jan) morning freight restriction documented; normalized via weekday average.',
        statusNote: 'Complete 8-day continuous count.'
      }
    ],
    reconciliations: [
      {
        id: 'REC-101',
        corridorSegment: 'Km 214+000 (Bharuch–Ankleshwar Mainline)',
        primarySource: 'DPR Video CVC (Jan 2026)',
        primaryAadtVeh: 42848,
        secondarySource: 'Bharuch Toll Plaza FASTag ETC (FY 2025-26)',
        secondaryAadtVeh: 38120,
        tollExemptEstimateVeh: 3100,
        competingRouteNote: '3,100 local 2W/3W/exempt + 1,280 Ankleshwar GIDC internal trip bypasses via old NH-8.',
        periodDiffNote: 'Jan seasonal index 0.96 vs FY mean 1.00.',
        explanationStatus: 'Fully Explained',
        explainedVarianceVeh: 4380,
        unexplainedNote: 'Residual 348 veh/day (0.81%) within acceptable instrument tolerance.'
      },
      {
        id: 'REC-102',
        corridorSegment: 'DFC Western Rail Corridor Diversion Check',
        primarySource: 'DPR O-D Freight Matrix (Jan 2026)',
        primaryAadtVeh: 16400,
        secondarySource: 'DFCCIL Container Freight Shift Projection',
        secondaryAadtVeh: 14100,
        tollExemptEstimateVeh: 0,
        competingRouteNote: '2,300 TEU-equivalent MAV trips/day projected to shift to Western DFC by 2028.',
        periodDiffNote: 'Base year vs Year-2028 modal split sensitivity.',
        explanationStatus: 'Partially Explained',
        explainedVarianceVeh: 1200,
        unexplainedNote: 'Remaining 1,100 MAV/day (6.7%) sensitivity to DFC tariff remains uncertain.'
      }
    ],
    seasonalAdjustments: [
      {
        id: 'SEA-101',
        stationId: 'SRV-101',
        stationName: 'Km 214+000 (Ankleshwar GIDC Entry)',
        adtVeh: 41200,
        seasonalFactor: 1.04,
        aadtVeh: 42848,
        basisDataset: 'Bharuch Toll Plaza 60-Month FASTag Index (2021–2026)',
        historicalYearsCovered: 5,
        classWiseApplied: true,
        supportingNotes: 'Class-wise factors: Car 1.01, LCV 1.03, MAV 1.06.'
      },
      {
        id: 'SEA-102',
        stationId: 'SRV-102',
        stationName: 'Km 241+500 (Narmada Bridge North Approach)',
        adtVeh: 38950,
        seasonalFactor: 1.02,
        aadtVeh: 39729,
        basisDataset: 'Narmada Bridge Toll ETC 60-Month Archive',
        historicalYearsCovered: 5,
        classWiseApplied: true,
        supportingNotes: 'Jan winter freight steady; 1.02 factor verified against 5-year monthly mean.'
      }
    ],
    forecastAudit: {
      baseYearAadtPcu: 71136,
      dprDeterministicGrowthPct: 5.9,
      baseYearSurveyLinked: true,
      growthFactorSources: [
        { category: 'Passenger & LCV', ratePct: 6.4, elasticity: 1.08, sourceCited: 'Gujarat Socio-Economic Review 2025-26 & VAHAN Registration Series', verified: true },
        { category: 'Heavy Freight (MAV)', ratePct: 5.4, elasticity: 0.92, sourceCited: 'Port & GIDC Throughput Regression (GMB 2025)', verified: true }
      ],
      trafficComponentsSeparated: true,
      normalTrafficPct: 88,
      generatedTrafficPct: 7,
      developmentalTrafficPct: 5,
      competingCorridorsConsidered: true,
      competingCorridorNote: 'Delhi–Mumbai Expressway (NE-4) & Western DFC diversion explicitly modeled.',
      assumptionsDocumented: true,
      sensitivityAnalysisPerformed: true,
      sensitivityNotes: 'Includes +/-1.2% GSDP sensitivity and DFC modal-shift downside case.'
    },
    evidenceCards: [
      {
        id: 'EC-101',
        figureName: 'Base-Year AADT (Km 214+000)',
        figureValue: '42,848 veh/day (71,136 PCU)',
        figureRole: 'base_aadt',
        source: '7-day Video CVC at Km 214+000 (14–20 Jan 2026) + Bharuch Toll ETC FY26',
        transformation: 'ADT 41,200 × Class-wise SF (weighted 1.04) = 42,848 veh/day.',
        assumption: 'Kite festival day weighted using 5-yr Jan weekday ratio; 0.81% residual within toll tolerance.',
        owner: 'Dr. Kavita Mehta (Partner, Apex Transport Planners)',
        checkResult: 'Pass',
        checkNotes: 'Fully verified with unannounced field recount.'
      },
      {
        id: 'EC-102',
        figureName: 'DFC Freight Diversion Sensitivity Factor',
        figureValue: '-6.7% MAV diversion risk by 2028',
        figureRole: 'growth_rate',
        source: 'DFCCIL Western Corridor Tariff & Container Shift Study (2025)',
        transformation: 'Applied -1,100 to -2,300 MAV/day diversion sensitivity starting 2028.',
        assumption: 'Assumes 50% containerizable port-bound freight remains sensitive to DFC rail tariff.',
        owner: 'Dr. Kavita Mehta (Partner, Apex Transport Planners)',
        checkResult: 'Pass',
        checkNotes: 'Flagged as Major risk; Risk Accepted in writing by Approving Authority and carried into P10–P90 range.'
      },
      {
        id: 'EC-103',
        figureName: 'Developmental Traffic (Dahej PCPIR Expansion)',
        figureValue: '5.0% of horizon corridor demand',
        figureRole: 'generated_split',
        source: 'GIDC Dahej PCPIR Master Plan Phase-III Employment & Freight Trips',
        transformation: 'Trip generation matrix converted to PCU/day and phased 2028–2033.',
        assumption: 'Assumes 65% occupancy of Dahej industrial plots by 2032.',
        owner: 'Dr. Kavita Mehta (Partner, Apex Transport Planners)',
        checkResult: 'Pass',
        checkNotes: 'Separated cleanly from normal (88%) and generated (7%) traffic.'
      }
    ],
    findings: [
      {
        id: 'FND-2026-101',
        title: 'Western DFC Rail Tariff Sensitivity Creates 6.7% Downside Uncertainty on MAV Freight',
        description: 'Multi-source comparison with DFCCIL projections indicates up to 1,100 MAV/day diversion uncertainty depending on rail haulage pricing.',
        severity: 'Major',
        moduleOrigin: 'Multi-Source Reconciliation Engine',
        linkedFigureId: 'EC-102',
        ownerName: 'Dr. Kavita Mehta',
        ownerOrg: 'Apex Transport Planners LLP',
        createdAt: '2026-10-18',
        deadline: '2026-11-05',
        status: 'Risk Accepted',
        consultantResponse: {
          submittedBy: 'Dr. Kavita Mehta (DPR Consultant)',
          submittedAt: '2026-10-28',
          note: 'DFC tariff policy is external to NHAI highway DPR; incorporated -6.7% sensitivity band in Chapter 7.',
          correctedValue: 'Carried as +/-6.7% MAV band',
          evidenceRef: 'DFCCIL_Tariff_Sensitivity_Note_v2.pdf'
        },
        fieldVerification: {
          officerName: 'Er. Harish Patel (Field Monitoring Officer)',
          visitDate: '2026-11-02',
          unannounced: true,
          recountHours: 16,
          recountObservedVehPerHr: 1795,
          tollComparisonNote: '16-hr video recount matches Bharuch FASTag logs within 1.1%; container trailers represent 24% of MAVs.',
          fixObservedInData: true,
          photoRef: 'IMG_KM214_DFC_AUDIT_20261102.jpg',
          verdict: 'Verified on Ground'
        },
        reviewerDecision: {
          reviewerName: 'Sh. N. Subramanian (Independent Reviewer)',
          decision: 'Escalated for Risk Acceptance',
          decidedAt: '2026-11-04',
          note: 'Ground data verified; residual commercial risk from DFC tariff requires formal Authority written risk acceptance.'
        },
        riskAcceptance: {
          acceptedBy: 'Sh. Pradeep Solanki, PD (PIU-Bharuch)',
          role: 'Project Director (Approving Authority)',
          acceptedAt: '2026-11-06',
          rationale: 'Accepted external DFC modal-shift risk in writing; variance (+6.7% downside spread) carried directly into Forecast Uncertainty Range and Evidence Report.',
          varianceImpactPct: 6.7
        },
        history: [
          { date: '2026-10-18', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-101.' },
          { date: '2026-10-28', actor: 'Dr. Kavita Mehta', action: 'Submitted DFC sensitivity addendum.' },
          { date: '2026-11-02', actor: 'Er. Harish Patel', action: 'Field recount verified container trailer share (24% of MAVs).' },
          { date: '2026-11-06', actor: 'Sh. Pradeep Solanki, PD', action: 'Accepted Major risk in writing; propagated to Forecast Uncertainty Engine.' }
        ]
      },
      {
        id: 'FND-2026-102',
        title: 'Narmada Bridge Approach Night-Hour Axle Calibration Certificate Formatting',
        description: 'Radar axle classifier calibration certificate was appended as a scan without serial number index in table of contents.',
        severity: 'Minor',
        moduleOrigin: 'Survey Integrity Checker',
        linkedFigureId: 'EC-101',
        ownerName: 'Dr. Kavita Mehta',
        ownerOrg: 'Apex Transport Planners LLP',
        createdAt: '2026-10-20',
        deadline: '2026-11-10',
        status: 'Closed - Verified',
        consultantResponse: {
          submittedBy: 'Dr. Kavita Mehta (DPR Consultant)',
          submittedAt: '2026-10-26',
          note: 'Added indexed calibration sheet #RAD-GJ-4419.',
          correctedValue: 'Indexed Annex-IV',
          evidenceRef: 'Calibration_Cert_RAD4419.pdf'
        },
        fieldVerification: {
          officerName: 'Er. Harish Patel (Field Monitoring Officer)',
          visitDate: '2026-11-02',
          unannounced: true,
          recountHours: 4,
          recountObservedVehPerHr: 1620,
          tollComparisonNote: 'Radar serial matched physical unit on gantry.',
          fixObservedInData: true,
          photoRef: 'IMG_KM241_RADAR_20261102.jpg',
          verdict: 'Verified on Ground'
        },
        reviewerDecision: {
          reviewerName: 'Sh. N. Subramanian (Independent Reviewer)',
          decision: 'Accepted',
          decidedAt: '2026-11-04',
          note: 'Closed.'
        },
        riskAcceptance: null,
        history: [
          { date: '2026-10-20', actor: 'TrafficTrace Audit Engine', action: 'Logged Minor finding FND-2026-102.' },
          { date: '2026-11-04', actor: 'Sh. N. Subramanian', action: 'Verified & closed.' }
        ]
      }
    ],
    evidenceReports: [
      {
        version: 'v1.0',
        checkpoint: 'Checkpoint 1: Post-Survey',
        reportNumber: 'TT-RPT-NH48-001',
        lockedAt: '2026-10-15T11:00:00Z',
        lockedBy: 'Lead Traffic Auditor',
        sha256: '1a9d8c7b6e5f40312233445566778899aabbccddeeff00112233445566778899',
        summary: 'Post-survey baseline lock at Km 214+000 & Km 241+500.',
        openCriticalCount: 0,
        openMajorCount: 1,
        acceptedRisksCount: 0,
        snapshot: { baseYearAadtPcu: 71136, p50Year10Pcu: null, cardCount: 3, findingCount: 2, fieldVisitsCount: 0, signOffs: [] },
        changesFromPrev: 'Initial baseline.'
      },
      {
        version: 'v2.0',
        checkpoint: 'Checkpoint 2: Post-Audit Checks',
        reportNumber: 'TT-RPT-NH48-002',
        lockedAt: '2026-11-07T16:15:00Z',
        lockedBy: 'Sh. N. Subramanian (Independent Reviewer)',
        sha256: '4b7e91f0a2c3d8e5f60192837465abcd1234ef567890abcd1234ef567890abcd',
        summary: 'Zero critical findings; Major DFC tariff risk formally accepted by PD and carried into P10–P90 forecast.',
        openCriticalCount: 0,
        openMajorCount: 0,
        acceptedRisksCount: 1,
        snapshot: {
          baseYearAadtPcu: 71136,
          p50Year10Pcu: 118940,
          cardCount: 3,
          findingCount: 2,
          fieldVisitsCount: 2,
          signOffs: [{ name: 'Sh. Pradeep Solanki', role: 'PD (PIU-Bharuch) - Risk Acceptance', date: '2026-11-06' }]
        },
        changesFromPrev: 'Added field recount IMG_KM214_DFC_AUDIT_20261102.jpg and PD written Risk Acceptance on FND-2026-101.'
      }
    ],
    governance: {
      proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
      signOffLedger: [
        {
          id: 'SIG-101',
          type: 'Written Risk Acceptance',
          officerName: 'Sh. Pradeep Solanki',
          role: 'Project Director (PIU-Bharuch)',
          date: '2026-11-06',
          status: 'Active in Forecast',
          notes: 'Accepted DFC tariff modal-shift uncertainty (FND-2026-101); reflected in wider downside forecast band.'
        }
      ],
      disclosureLog: [
        { target: 'Oversight Body (NHAI Independent Technical Audit Committee)', status: 'Disclosed (v2.0)', lastSent: '2026-11-07' },
        { target: 'Public Disclosure Portal (Redacted Summary)', status: 'Ready upon Final Sign-Off', lastSent: '—' }
      ],
      finalApproved: false
    }
  };
}

function createProjectNH19() {
  return {
    id: 'dpr-nh19-varanasi',
    code: 'NHAI/DPR/2026/UP-019',
    name: 'NH-19 Varanasi–Aurangabad Six-Laning Capacity Augmentation',
    corridorLengthKm: 192.0,
    state: 'Uttar Pradesh / Bihar',
    consultantFirm: 'Surya Highway Engineering Associates',
    consultantLead: 'Er. Aniruddha Mishra',
    approvingOffice: 'RO Varanasi / PIU-Varanasi',
    projectDirector: 'Sh. Alok Tiwari, PD (PIU-Varanasi)',
    authorityHead: 'Smt. Meenakshi Iyer, CGM (Tech), NHAI HQ',
    milestoneName: 'Milestone 2: Draft DPR Traffic Validation',
    milestoneAmountCr: 3.10,
    baseYear: 2026,
    horizonYear: 2046,
    designLaneThresholdPcu: 45000,
    proposedLanes: 6,
    currentLanes: 4,
    surveys: [
      {
        id: 'SRV-201',
        stationName: 'Km 318+600 (Dafi Toll Approach)',
        statedLocation: 'Km 318+600 (Dafi Toll Approach)',
        coveredLocation: 'Km 318+600 (Dafi Toll Approach)',
        method: 'ATCC + Manual CVC',
        startDate: '2026-04-04',
        endDate: '2026-04-10',
        observationDays: 7,
        observationHours: 168,
        observedAdtVeh: 33100,
        observedAdtPcu: 54900,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'April agricultural harvest peak documented with Dafi toll index.',
        abnormalConditionsFlagged: false,
        abnormalConditionsDesc: 'Normal traffic operations observed throughout 7 days.',
        statusNote: 'Complete 7-day survey.'
      },
      {
        id: 'SRV-202',
        stationName: 'Km 389+100 (Mohania UP–Bihar Border)',
        statedLocation: 'Km 389+100 (Mohania UP–Bihar Border)',
        coveredLocation: 'Km 389+100 (Mohania UP–Bihar Border)',
        method: 'Portable Pneumatic Tube + Day CVC',
        startDate: '2026-04-12',
        endDate: '2026-04-18',
        observationDays: 7,
        observationHours: 168,
        observedAdtVeh: 26840,
        observedAdtPcu: 49210,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'Adjusted for April sand/coal mining truck surge.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: '18-hr interstate check-post queue on 15-Apr logged; smoothed using 6-day mean.',
        statusNote: '7-day count complete; interstate queue documented.'
      }
    ],
    reconciliations: [
      {
        id: 'REC-201',
        corridorSegment: 'Km 318+600 (Dafi Plaza)',
        primarySource: 'DPR CVC (Apr 2026)',
        primaryAadtVeh: 32438,
        secondarySource: 'Dafi FASTag ETC (FY 2025-26)',
        secondaryAadtVeh: 27900,
        tollExemptEstimateVeh: 2400,
        competingRouteNote: '2,400 local 2W/exempt; remaining 2,138 veh/day (~6.6%) difference unexplained.',
        periodDiffNote: 'Apr index 1.02 vs FY average.',
        explanationStatus: 'Partially Explained',
        explainedVarianceVeh: 2400,
        unexplainedNote: '2,138 veh/day excess in LCV/2-Axle manual count vs FASTag.'
      },
      {
        id: 'REC-202',
        corridorSegment: 'Km 389+100 (Mohania – Sasaram Toll Section)',
        primarySource: 'DPR Pneumatic Tube + CVC (Apr 2026)',
        primaryAadtVeh: 26303,
        secondarySource: 'Sasaram Toll Plaza FASTag Log (FY 2025-26)',
        secondaryAadtVeh: 24890,
        tollExemptEstimateVeh: 1120,
        competingRouteNote: '1,120 local 2W/3W exempts at Sasaram plaza.',
        periodDiffNote: 'Minor 293 veh/day (1.1%) residual.',
        explanationStatus: 'Fully Explained',
        explainedVarianceVeh: 1120,
        unexplainedNote: '1.1% residual within measurement tolerance.'
      }
    ],
    seasonalAdjustments: [
      {
        id: 'SEA-201',
        stationId: 'SRV-201',
        stationName: 'Km 318+600 (Dafi Toll Approach)',
        adtVeh: 33100,
        seasonalFactor: 0.98,
        aadtVeh: 32438,
        basisDataset: 'Dafi Toll Plaza 24-Month ETC Log',
        historicalYearsCovered: 2,
        classWiseApplied: true,
        supportingNotes: 'Apr peak deflated by 0.98 based on 24-month toll curve.'
      },
      {
        id: 'SEA-202',
        stationId: 'SRV-202',
        stationName: 'Km 389+100 (Mohania UP–Bihar Border)',
        adtVeh: 26840,
        seasonalFactor: 0.98,
        aadtVeh: 26303,
        basisDataset: 'Sasaram Toll Plaza 36-Month ETC Log',
        historicalYearsCovered: 3,
        classWiseApplied: true,
        supportingNotes: 'Consistent 0.98 spring harvest adjustment.'
      }
    ],
    forecastAudit: {
      baseYearAadtPcu: 53802,
      dprDeterministicGrowthPct: 6.2,
      baseYearSurveyLinked: true,
      growthFactorSources: [
        { category: 'All Motorized Classes', ratePct: 6.2, elasticity: 1.05, sourceCited: 'UP/Bihar GSDP trend (MoSPI 2025)', verified: true }
      ],
      trafficComponentsSeparated: true,
      normalTrafficPct: 91,
      generatedTrafficPct: 5,
      developmentalTrafficPct: 4,
      competingCorridorsConsidered: true,
      competingCorridorNote: 'Purvanchal Expressway feeder influence adjusted.',
      assumptionsDocumented: true,
      sensitivityAnalysisPerformed: true,
      sensitivityNotes: 'Low/Base/High GDP cases included.'
    },
    evidenceCards: [
      {
        id: 'EC-201',
        figureName: 'Base-Year AADT (Km 318+600)',
        figureValue: '32,438 veh/day (53,802 PCU)',
        figureRole: 'base_aadt',
        source: '7-day ATCC+CVC at Km 318+600 (04–10 Apr 2026) + Dafi Toll ETC',
        transformation: 'ADT 33,100 × SF 0.98 (24-mo toll curve) = 32,438 veh/day.',
        assumption: '2,400 local exempt vehicles excluded from FASTag baseline.',
        owner: 'Er. Aniruddha Mishra (Traffic Lead, Surya Highway Engg.)',
        checkResult: 'Pass',
        checkNotes: 'Verified survey; pending reconciliation of 6.6% LCV gap.'
      },
      {
        id: 'EC-202',
        figureName: 'Mohania Interstate Freight AADT (Km 389+100)',
        figureValue: '26,303 veh/day (48,225 PCU)',
        figureRole: 'base_aadt',
        source: '7-day Tube + CVC at Km 389+100 (12–18 Apr 2026) + Sasaram FASTag',
        transformation: 'ADT 26,840 × SF 0.98 = 26,303 veh/day.',
        assumption: '18-hr border queue on 15-Apr smoothed using 6-day clean baseline.',
        owner: 'Er. Aniruddha Mishra (Traffic Lead, Surya Highway Engg.)',
        checkResult: 'Pass',
        checkNotes: 'Reconciles within 1.1% against Sasaram plaza.'
      }
    ],
    findings: [
      {
        id: 'FND-2026-201',
        title: 'Unexplained 6.6% LCV / 2-Axle Excess vs Dafi FASTag Logs (Rejected & Returned)',
        description: 'Manual CVC shows 2,138 more LCV/2-Axle vehicles per day than Dafi FASTag plaza records. Field recount found local Km 317 exit bypass.',
        severity: 'Major',
        moduleOrigin: 'Multi-Source Reconciliation Engine',
        linkedFigureId: 'EC-201',
        ownerName: 'Er. Aniruddha Mishra',
        ownerOrg: 'Surya Highway Engineering Associates',
        createdAt: '2026-11-18',
        deadline: '2026-11-28',
        status: 'Rejected - Returned',
        consultantResponse: {
          submittedBy: 'Er. Aniruddha Mishra (DPR Consultant)',
          submittedAt: '2026-11-26',
          note: 'Claimed FASTag under-records cash-lane LCVs.',
          correctedValue: '32,438 veh/day (unchanged)',
          evidenceRef: 'Consultant email clarification only'
        },
        fieldVerification: {
          officerName: 'Sh. Manish Srivastava (Field Monitoring Officer)',
          visitDate: '2026-12-01',
          unannounced: true,
          recountHours: 12,
          recountObservedVehPerHr: 1245,
          tollComparisonNote: 'Cash-lane audit showed only ~180 LCV/day using cash; remaining ~1,950 LCV/day turn off at Km 317 local exit before Dafi toll.',
          fixObservedInData: false,
          photoRef: 'IMG_KM318_DAFI_BYPASS_20261201.jpg',
          verdict: 'Discrepancy Persists'
        },
        reviewerDecision: {
          reviewerName: 'Dr. Anand Narayanan (Independent Reviewer)',
          decision: 'Rejected',
          decidedAt: '2026-12-02',
          note: 'Rejected: Cash-lane claim disproved by Field Officer. Consultant must separate local Km 317 exit traffic from mainline tollable AADT.'
        },
        riskAcceptance: null,
        history: [
          { date: '2026-11-18', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-201.' },
          { date: '2026-11-26', actor: 'Er. Aniruddha Mishra', action: 'Claimed cash-lane undercounting.' },
          { date: '2026-12-01', actor: 'Sh. Manish Srivastava', action: 'Unannounced recount showed local Km 317 exit bypass, not cash-lane gap.' },
          { date: '2026-12-02', actor: 'Dr. Anand Narayanan', action: 'Rejected response and returned to consultant.' }
        ]
      }
    ],
    evidenceReports: [
      {
        version: 'v1.0',
        checkpoint: 'Checkpoint 1: Post-Survey',
        reportNumber: 'TT-RPT-NH19-001',
        lockedAt: '2026-11-17T09:45:00Z',
        lockedBy: 'Lead Traffic Auditor',
        sha256: '7c3e1098a7b6c5d4e3f2109876543210fedcba9876543210abcdef0123456789',
        summary: 'Post-survey lock across Varanasi and Mohania stations.',
        openCriticalCount: 0,
        openMajorCount: 1,
        acceptedRisksCount: 0,
        snapshot: { baseYearAadtPcu: 53802, p50Year10Pcu: null, cardCount: 2, findingCount: 1, fieldVisitsCount: 0, signOffs: [] },
        changesFromPrev: 'Initial baseline lock.'
      }
    ],
    governance: {
      proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
      signOffLedger: [],
      disclosureLog: [
        { target: 'Oversight Body (NHAI Independent Technical Audit Committee)', status: 'Disclosed (v1.0)', lastSent: '2026-11-17' }
      ],
      finalApproved: false
    }
  };
}

function createProjectNH27Assam() {
  return {
    id: 'dpr-nh27-haflong',
    code: 'NHAI/DPR/2026/AS-027',
    name: 'NH-27 Silchar–Haflong Hill & Tunnel Four-Laning (East–West Corridor)',
    corridorLengthKm: 88.6,
    state: 'Assam',
    consultantFirm: 'NorthEast GeoInfra Engineering Ltd.',
    consultantLead: 'Er. Bhaskarjyoti Das',
    approvingOffice: 'RO Guwahati / PIU-Silchar',
    projectDirector: 'Sh. Rupam Baruah, PD (PIU-Silchar)',
    authorityHead: 'Sh. R. K. Verma, CGM (Tech), NHAI HQ',
    milestoneName: 'Milestone 2: Draft DPR Traffic & Slope Stability Economics',
    milestoneAmountCr: 2.20,
    baseYear: 2026,
    horizonYear: 2046,
    designLaneThresholdPcu: 28000,
    proposedLanes: 4,
    currentLanes: 2,
    surveys: [
      {
        id: 'SRV-301',
        stationName: 'Km 146+800 (Jatinga Valley Checkpost)',
        statedLocation: 'Km 146+800 (Jatinga Valley Checkpost)',
        coveredLocation: 'Km 146+800 (Jatinga Valley Checkpost)',
        method: 'Manual CVC + Weighbridge Axle Load Log',
        startDate: '2026-10-08',
        endDate: '2026-10-14',
        observationDays: 7,
        observationHours: 168,
        observedAdtVeh: 11480,
        observedAdtPcu: 24310,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'Post-monsoon October dry opening factored down (0.86) using 4-year Silchar–Lumding weighbridge & fuel sales.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: 'Durga Puja evening passenger spike on 11-Oct flagged and weighted separately.',
        statusNote: 'Complete 7-day hill corridor survey with weighbridge check.'
      }
    ],
    reconciliations: [
      {
        id: 'REC-301',
        corridorSegment: 'Km 146+800 (Jatinga – Maibang Freight Section)',
        primarySource: 'DPR CVC Survey (Oct 2026)',
        primaryAadtVeh: 9873,
        secondarySource: 'Assam State Weighbridge & Checkpost Log (12-Mo Avg)',
        secondaryAadtVeh: 9410,
        tollExemptEstimateVeh: 410,
        competingRouteNote: '410 local two-wheelers & govt convoy exempt from weighbridge ticket.',
        periodDiffNote: 'Oct peak corrected by 0.86 seasonal index.',
        explanationStatus: 'Fully Explained',
        explainedVarianceVeh: 410,
        unexplainedNote: 'Residual 53 veh/day (0.5%) within expected count accuracy.'
      }
    ],
    seasonalAdjustments: [
      {
        id: 'SEA-301',
        stationId: 'SRV-301',
        stationName: 'Km 146+800 (Jatinga Valley Checkpost)',
        adtVeh: 11480,
        seasonalFactor: 0.86,
        aadtVeh: 9873,
        basisDataset: 'Silchar–Haflong Weighbridge & IOCL Diesel Sales 48-Month Index',
        historicalYearsCovered: 4,
        classWiseApplied: true,
        supportingNotes: 'Monsoon landslide months (Jun–Sep) carry ~45% lower commercial flow; 0.86 annualizes post-monsoon Oct peak.'
      }
    ],
    forecastAudit: {
      baseYearAadtPcu: 20907,
      dprDeterministicGrowthPct: 5.4,
      baseYearSurveyLinked: true,
      growthFactorSources: [
        { category: 'Hill Freight & Essential Supplies', ratePct: 5.1, elasticity: 0.94, sourceCited: 'Assam Statistical Handbook & NITI North-East Logistics Plan', verified: true },
        { category: 'Regional Passenger', ratePct: 6.0, elasticity: 1.12, sourceCited: 'MoSPI Assam GSDP Series (2020–2025)', verified: true }
      ],
      trafficComponentsSeparated: true,
      normalTrafficPct: 89,
      generatedTrafficPct: 6,
      developmentalTrafficPct: 5,
      competingCorridorsConsidered: false,
      competingCorridorNote: 'Lumding–Badarpur BG rail freight upgrade capacity not deducted from cement/FCI truck growth.',
      assumptionsDocumented: true,
      sensitivityAnalysisPerformed: false,
      sensitivityNotes: 'Missing monsoon closure downtime sensitivity on EIRR.'
    },
    evidenceCards: [
      {
        id: 'EC-301',
        figureName: 'Base-Year AADT (Km 146+800 Jatinga)',
        figureValue: '9,873 veh/day (20,907 PCU)',
        figureRole: 'base_aadt',
        source: '7-day CVC at Km 146+800 (08–14 Oct 2026) + 4-yr Weighbridge Log',
        transformation: 'ADT 11,480 × Seasonal Factor 0.86 (monsoon-adjusted) = 9,873 veh/day.',
        assumption: 'Assumes future 4-lane tunnel cuts monsoon landslide closures from 28 days/yr to <2 days/yr.',
        owner: 'Er. Bhaskarjyoti Das (NorthEast GeoInfra Engg.)',
        checkResult: 'Pass',
        checkNotes: 'Survey, seasonal adjustment, and weighbridge reconciliation all verified.'
      },
      {
        id: 'EC-302',
        figureName: 'Rail Freight Diversion Deduction',
        figureValue: 'Not Modeled (Pending)',
        figureRole: 'growth_rate',
        source: 'NF Railway Lumding–Silchar Freight Timetable (2026)',
        transformation: 'Zero rail-shift deduction currently applied.',
        assumption: 'Needs sensitivity run for bulk cement & foodgrain rail shift.',
        owner: 'Er. Bhaskarjyoti Das (NorthEast GeoInfra Engg.)',
        checkResult: 'Incomplete',
        checkNotes: 'Forecast Auditor requires competing rail corridor test.'
      }
    ],
    findings: [
      {
        id: 'FND-2026-301',
        title: 'Competing NF Railway Broad-Gauge Freight Diversion Not Modeled & Sensitivity Missing',
        description: 'Forecast assumes 5.1% freight growth without evaluating cement/FCI cargo diversion to the upgraded Lumding–Silchar rail corridor or monsoon closure sensitivity.',
        severity: 'Major',
        moduleOrigin: 'Traffic Forecast Auditor',
        linkedFigureId: 'EC-302',
        ownerName: 'Er. Bhaskarjyoti Das',
        ownerOrg: 'NorthEast GeoInfra Engineering Ltd.',
        createdAt: '2026-11-28',
        deadline: '2026-12-05',
        status: 'Open',
        consultantResponse: null,
        fieldVerification: null,
        reviewerDecision: null,
        riskAcceptance: null,
        history: [
          { date: '2026-11-28', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-301 (Tier 1 overdue as of 2026-12-06).' }
        ]
      }
    ],
    evidenceReports: [
      {
        version: 'v1.0',
        checkpoint: 'Checkpoint 1: Post-Survey',
        reportNumber: 'TT-RPT-NH27-001',
        lockedAt: '2026-11-26T14:20:00Z',
        lockedBy: 'Lead Traffic Auditor',
        sha256: 'c4f9b2a81d7e6054321987654321fedcba09876543210123456789abcdef4321',
        summary: 'Post-survey lock confirming monsoon-adjusted base AADT 9,873 veh/day.',
        openCriticalCount: 0,
        openMajorCount: 1,
        acceptedRisksCount: 0,
        snapshot: { baseYearAadtPcu: 20907, p50Year10Pcu: null, cardCount: 2, findingCount: 1, fieldVisitsCount: 0, signOffs: [] },
        changesFromPrev: 'Initial baseline lock.'
      }
    ],
    governance: {
      proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
      signOffLedger: [
        {
          id: 'SIG-301',
          type: 'Audit Initiation',
          officerName: 'Sh. Rupam Baruah',
          role: 'Project Director (PIU-Silchar)',
          date: '2026-11-24',
          status: 'Recorded',
          notes: 'Submitted hill-corridor DPR for monsoon seasonality and rail competition check.'
        }
      ],
      disclosureLog: [
        { target: 'Oversight Body (NHAI Independent Technical Audit Committee)', status: 'Disclosed (v1.0)', lastSent: '2026-11-26' }
      ],
      finalApproved: false
    }
  };
}

function createProjectChennaiPort() {
  return {
    id: 'dpr-tn-ennore',
    code: 'NHAI/DPR/2026/TN-104',
    name: 'Chennai Peripheral Ring Road — Phase II Ennore Port Freight Link',
    corridorLengthKm: 44.2,
    state: 'Tamil Nadu',
    consultantFirm: 'Coromandel Mobility & Infra Advisory',
    consultantLead: 'Dr. Senthil Kumar R.',
    approvingOffice: 'RO Chennai / PIU-Chennai II',
    projectDirector: 'Smt. Lakshmi Subramanian, PD (PIU-Chennai II)',
    authorityHead: 'Sh. R. K. Verma, CGM (Tech), NHAI HQ',
    milestoneName: 'Milestone 3: Final DPR Approval & Tender Release',
    milestoneAmountCr: 3.95,
    baseYear: 2026,
    horizonYear: 2046,
    designLaneThresholdPcu: 60000,
    proposedLanes: 8,
    currentLanes: 4,
    surveys: [
      {
        id: 'SRV-401',
        stationName: 'Km 12+200 (Ennore Port Gate – Minjur)',
        statedLocation: 'Km 12+200 (Ennore Port Gate – Minjur)',
        coveredLocation: 'Km 12+200 (Ennore Port Gate – Minjur)',
        method: 'AI ANPR Camera + ATCC + Manual Audit Sample',
        startDate: '2026-07-06',
        endDate: '2026-07-13',
        observationDays: 8,
        observationHours: 192,
        observedAdtVeh: 36800,
        observedAdtPcu: 78400,
        vehicleClassesCovered: [
          'Car / Jeep / Van', 'LCV', '2-Axle Truck', '3-Axle Truck',
          'MAV (4-6 Axle)', 'Bus', '2-Wheeler', '3-Wheeler / Auto'
        ],
        seasonalAccounted: true,
        seasonalNote: 'Validated against 5-year Kamarajar Port container TEU monthly gate throughput.',
        abnormalConditionsFlagged: true,
        abnormalConditionsDesc: 'No port strikes or cyclone diversions during 8-day window; verified with Port Authority gate log.',
        statusNote: 'Gold-standard ANPR + Port Gate cross-checked survey.'
      }
    ],
    reconciliations: [
      {
        id: 'REC-401',
        corridorSegment: 'Km 12+200 (Ennore – Thatchur Freight Spine)',
        primarySource: 'DPR ANPR + ATCC (Jul 2026)',
        primaryAadtVeh: 37904,
        secondarySource: 'Kamarajar Port Gate RFID + Outer Ring Toll ETC',
        secondaryAadtVeh: 36150,
        tollExemptEstimateVeh: 1420,
        competingRouteNote: '1,420 local 2W/3W exempts on service lanes.',
        periodDiffNote: 'Jul index 0.97 vs FY mean; residual 334 veh/day (0.88%).',
        explanationStatus: 'Fully Explained',
        explainedVarianceVeh: 1420,
        unexplainedNote: 'Residual 0.88% well inside 5% tolerance.'
      }
    ],
    seasonalAdjustments: [
      {
        id: 'SEA-401',
        stationId: 'SRV-401',
        stationName: 'Km 12+200 (Ennore Port Gate – Minjur)',
        adtVeh: 36800,
        seasonalFactor: 1.03,
        aadtVeh: 37904,
        basisDataset: 'Kamarajar Port Gate & ORR Toll 60-Month Index (2021–2026)',
        historicalYearsCovered: 5,
        classWiseApplied: true,
        supportingNotes: 'Class-wise SF: Container MAV 1.04, Car/LCV 1.01.'
      }
    ],
    forecastAudit: {
      baseYearAadtPcu: 80752,
      dprDeterministicGrowthPct: 6.1,
      baseYearSurveyLinked: true,
      growthFactorSources: [
        { category: 'Container & Bulk Port MAV', ratePct: 6.5, elasticity: 1.09, sourceCited: 'Sagarmala & Kamarajar Port Master Plan TEU Forecast (2025)', verified: true },
        { category: 'Peri-Urban Commuter & Bus', ratePct: 5.6, elasticity: 0.96, sourceCited: 'CMDA Chennai Comprehensive Mobility Plan 2025', verified: true }
      ],
      trafficComponentsSeparated: true,
      normalTrafficPct: 82,
      generatedTrafficPct: 8,
      developmentalTrafficPct: 10,
      competingCorridorsConsidered: true,
      competingCorridorNote: 'Chennai Port–Maduravoyal Elevated Corridor and Tiruvallur rail siding diversion modeled.',
      assumptionsDocumented: true,
      sensitivityAnalysisPerformed: true,
      sensitivityNotes: 'Full +/-1.5% port TEU sensitivity and toll-elasticity stress tests verified.'
    },
    evidenceCards: [
      {
        id: 'EC-401',
        figureName: 'Base-Year AADT (Km 12+200 Ennore)',
        figureValue: '37,904 veh/day (80,752 PCU)',
        figureRole: 'base_aadt',
        source: '8-day ANPR + ATCC at Km 12+200 (06–13 Jul 2026) + Port RFID Gate',
        transformation: 'ADT 36,800 × Class-wise SF 1.03 = 37,904 veh/day.',
        assumption: '1,420 2W/3W service-road trips excluded from main carriageway tollable flow.',
        owner: 'Dr. Senthil Kumar R. (Coromandel Mobility)',
        checkResult: 'Pass',
        checkNotes: 'Verified by Field Officer unannounced 12-hr ANPR spot audit.'
      },
      {
        id: 'EC-402',
        figureName: 'Sagarmala Container Growth Rate',
        figureValue: '6.5% p.a. (2026–2040)',
        figureRole: 'growth_rate',
        source: 'Kamarajar Port Master Plan & TN Industrial Guidance Regression (2025)',
        transformation: 'Elasticity 1.09 applied to TN GSDP & container TEU projections.',
        assumption: 'Accounts for 12% rail-siding container share captured by Ennore rail spur.',
        owner: 'Dr. Senthil Kumar R. (Coromandel Mobility)',
        checkResult: 'Pass',
        checkNotes: 'All sources and competing rail links verified.'
      }
    ],
    findings: [
      {
        id: 'FND-2026-401',
        title: 'Container Empty-Return Ratio Assumption Needed Port Gate Verification',
        description: 'DPR assumed 32% empty container truck backhaul; reviewer requested verification from Kamarajar Port RFID weigh-in logs.',
        severity: 'Major',
        moduleOrigin: 'Traffic Forecast Auditor',
        linkedFigureId: 'EC-401',
        ownerName: 'Dr. Senthil Kumar R.',
        ownerOrg: 'Coromandel Mobility & Infra Advisory',
        createdAt: '2026-09-10',
        deadline: '2026-09-24',
        status: 'Closed - Verified',
        consultantResponse: {
          submittedBy: 'Dr. Senthil Kumar R. (DPR Consultant)',
          submittedAt: '2026-09-18',
          note: 'Submitted 12-month Port RFID tare-weight dataset showing 31.4% empty backhaul.',
          correctedValue: '31.4% empty backhaul (verified)',
          evidenceRef: 'KPL_RFID_TareWeight_FY26.csv'
        },
        fieldVerification: {
          officerName: 'Er. Karthikeyan V. (Field Monitoring Officer)',
          visitDate: '2026-09-21',
          unannounced: true,
          recountHours: 12,
          recountObservedVehPerHr: 1580,
          tollComparisonNote: '12-hr unannounced ANPR spot check matched Port Gate RFID within 0.9%; observed empty trailer share 31.8%.',
          fixObservedInData: true,
          photoRef: 'IMG_ENNORE_ANPR_20260921.jpg',
          verdict: 'Verified on Ground'
        },
        reviewerDecision: {
          reviewerName: 'Sh. N. Subramanian (Independent Reviewer)',
          decision: 'Accepted',
          decidedAt: '2026-09-23',
          note: 'Empirical RFID dataset and unannounced field count confirm 31.4% empty ratio. Closed.'
        },
        riskAcceptance: null,
        history: [
          { date: '2026-09-10', actor: 'TrafficTrace Audit Engine', action: 'Generated Major finding FND-2026-401.' },
          { date: '2026-09-18', actor: 'Dr. Senthil Kumar R.', action: 'Submitted 12-mo Port RFID tare-weight CSV.' },
          { date: '2026-09-21', actor: 'Er. Karthikeyan V.', action: 'Unannounced 12-hr field audit verified 31.8% empty share.' },
          { date: '2026-09-23', actor: 'Sh. N. Subramanian', action: 'Accepted and closed FND-2026-401.' }
        ]
      }
    ],
    evidenceReports: [
      {
        version: 'v1.0',
        checkpoint: 'Checkpoint 1: Post-Survey',
        reportNumber: 'TT-RPT-TN104-001',
        lockedAt: '2026-09-08T10:00:00Z',
        lockedBy: 'Lead Traffic Auditor',
        sha256: '2233445566778899aabbccddeeff00112233445566778899aabbccddeeff0011',
        summary: 'Post-survey raw data lock for Ennore Port link.',
        openCriticalCount: 0,
        openMajorCount: 1,
        acceptedRisksCount: 0,
        snapshot: { baseYearAadtPcu: 80752, p50Year10Pcu: null, cardCount: 2, findingCount: 1, fieldVisitsCount: 0, signOffs: [] },
        changesFromPrev: 'Initial baseline lock.'
      },
      {
        version: 'v2.0',
        checkpoint: 'Checkpoint 2: Post-Audit Checks',
        reportNumber: 'TT-RPT-TN104-002',
        lockedAt: '2026-09-24T15:30:00Z',
        lockedBy: 'Sh. N. Subramanian (Independent Reviewer)',
        sha256: '99887766554433221100ffeeddccbbaa99887766554433221100ffeeddccbbaa',
        summary: 'All findings closed & verified on ground; zero open Critical/Major issues.',
        openCriticalCount: 0,
        openMajorCount: 0,
        acceptedRisksCount: 0,
        snapshot: { baseYearAadtPcu: 80752, p50Year10Pcu: 136950, cardCount: 2, findingCount: 1, fieldVisitsCount: 1, signOffs: [] },
        changesFromPrev: 'Closed FND-2026-401 after unannounced ANPR recount IMG_ENNORE_ANPR_20260921.jpg.'
      },
      {
        version: 'v3.0',
        checkpoint: 'Checkpoint 3: Final Sign-Off',
        reportNumber: 'TT-RPT-TN104-003',
        lockedAt: '2026-09-28T11:45:00Z',
        lockedBy: 'Smt. Lakshmi Subramanian, PD (PIU-Chennai II)',
        sha256: 'e7d6c5b4a3928170f1e2d3c4b5a69788796a5b4c3d2e1f0a1b2c3d4e5f607182',
        summary: 'Final DPR sign-off locked. Milestone 3 payment cleared and report disclosed.',
        openCriticalCount: 0,
        openMajorCount: 0,
        acceptedRisksCount: 0,
        snapshot: {
          baseYearAadtPcu: 80752,
          p50Year10Pcu: 136950,
          cardCount: 2,
          findingCount: 1,
          fieldVisitsCount: 1,
          signOffs: [{ name: 'Smt. Lakshmi Subramanian', role: 'PD (PIU-Chennai II)', date: '2026-09-28' }]
        },
        changesFromPrev: 'Added Final DPR Sign-Off by PD (PIU-Chennai II) and released Milestone 3 payment.'
      }
    ],
    governance: {
      proposedContractClausesNote: 'PROPOSED PROCEDURE: Approval Gate, Payment Hold, Mandatory Disclosure & Pattern Reporting are proposed contract/SOP clauses pending NHAI & IRC 2026 adoption.',
      signOffLedger: [
        {
          id: 'SIG-401',
          type: 'Final DPR Traffic Approval',
          officerName: 'Smt. Lakshmi Subramanian',
          role: 'Project Director (PIU-Chennai II)',
          date: '2026-09-28',
          status: 'Approved',
          notes: 'All Evidence Cards complete & verified; zero open findings. Milestone 3 payment released.'
        }
      ],
      disclosureLog: [
        { target: 'Oversight Body (NHAI Independent Technical Audit Committee)', status: 'Disclosed (v3.0)', lastSent: '2026-09-28' },
        { target: 'Public Disclosure Portal (Redacted Evidence Summary)', status: 'Published (v3.0)', lastSent: '2026-09-29' }
      ],
      finalApproved: true
    }
  };
}
