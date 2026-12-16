import React from 'react';
import { ArrowRight, Check, Lock, SlidersHorizontal } from 'lucide-react';
import { useSutra } from '../context/SutraContext';
import { AgentStage, NegotiationState, VisionMode } from '../types/sutra';

const NEGOTIATION_STEPS: { id: NegotiationState; label: string }[] = [
  { id: 'IDLE', label: 'Awaiting Dealer Offer' },
  { id: 'LOWBALL_BLOCKED', label: 'Lowball Guardrail Triggered' },
  { id: 'SWARM_QUOTED', label: 'Fair Quote & Swarm Calculated' },
  { id: 'AWAITING_LEADER_APPROVAL', label: 'Pending SHG Leader Approval' },
  { id: 'CONTRACT_LOCKED', label: 'Contract & UPI Escrow Locked' },
];

const AGENT_ENDPOINT_MAP: Record<AgentStage, string> = {
  vision: 'POST /api/v1/aiml/vision/calibrate',
  pricing: 'POST /api/v1/aiml/pricing/oracle',
  negotiator: 'POST /api/v1/aiml/negotiator/evaluate',
  swarm: 'GET /api/v1/db/shg/:clusterId/ledger',
};

export const AgentOrchestrationPage: React.FC = () => {
  const {
    crafts,
    activeCraft,
    activeCraftId,
    setActiveCraftId,
    activeAgentStage,
    setActiveAgentStage,
    visionMode,
    setVisionMode,
    compareSlider,
    setCompareSlider,
    rawMaterialCost,
    setRawMaterialCost,
    masterDays,
    setMasterDays,
    dailyFairWage,
    setDailyFairWage,
    includeHiddenLabor,
    setIncludeHiddenLabor,
    computedFloor,
    computedWholesale,
    computedRetail,
    masterLaborTotal,
    negotiationState,
    proposal,
    sendDealerMessage,
    dispatchTermsToLeader,
    liveVisionOutput,
    backendMode,
    isNegotiating,
    setPage,
  } = useSutra();

  const visionData = liveVisionOutput ?? activeCraft.vision;

  const stages: { id: AgentStage; num: string; title: string; summary: string }[] = [
    {
      id: 'vision',
      num: '01',
      title: 'Vision & GI',
      summary: `${activeCraft.vision.scaleFactor} · 0% AI edits`,
    },
    {
      id: 'pricing',
      num: '02',
      title: 'Price Oracle',
      summary: `₹${computedWholesale.toLocaleString('en-IN')} wholesale`,
    },
    {
      id: 'negotiator',
      num: '03',
      title: 'Negotiator',
      summary: `Floor ₹${computedFloor.toLocaleString('en-IN')}`,
    },
    {
      id: 'swarm',
      num: '04',
      title: 'Cluster Swarm',
      summary: `${proposal.clusterSplit.length} SHG household${proposal.clusterSplit.length > 1 ? 's' : ''}`,
    },
  ];

  const rawMin = Math.round(activeCraft.pricing.rawMaterial * 0.5);
  const rawMax = Math.round(activeCraft.pricing.rawMaterial * 2);
  const maxPriceBar = Math.max(
    computedRetail,
    ...activeCraft.pricing.marketComps.map((c) => c.price)
  );
  const upliftPct = Math.round(
    ((computedWholesale - activeCraft.pricing.localTraderOffer) /
      activeCraft.pricing.localTraderOffer) *
      100
  );

  const activeNegIdx = NEGOTIATION_STEPS.findIndex((s) => s.id === negotiationState);
  const showOpenCvBox = visionMode === 'opencv' || (visionMode !== 'raw' && compareSlider <= 55);
  const showSam2 = visionMode === 'sam2';

  // Cluster SVG coordinates
  const hubX = 180;
  const hubY = 115;
  const radius = 78;

  return (
    <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
      {/* Clean Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#17191C]">
            Multi-Agent Orchestration
          </h1>
          <p className="mt-1 text-sm text-[#5C6066]">
            Four focused stages turning raw SHG captures into protected wholesale orders.
          </p>
        </div>

        <div
          role="group"
          aria-label="Select craft cluster"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] self-start md:self-auto max-w-full overflow-x-auto"
        >
          {crafts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCraftId(c.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                c.id === activeCraftId
                  ? 'bg-[#FFFFFF] text-[#17191C] shadow-xs'
                  : 'text-[#5C6066] hover:text-[#17191C]'
              }`}
            >
              {c.shortName}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Stage Horizontal Pipeline Bar */}
      <div
        role="tablist"
        aria-label="Orchestration agent stages"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {stages.map((st) => {
          const active = activeAgentStage === st.id;
          return (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveAgentStage(st.id)}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] border-[#1E3A5F] text-[#17191C]'
                  : 'bg-[#FFFFFF]/65 border-[#E2DFD7] text-[#5C6066] hover:bg-[#FFFFFF] hover:text-[#17191C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className={active ? 'text-[#1E3A5F] font-semibold' : 'text-[#5C6066]'}>
                  {st.num}
                </span>
                {active && <span className="text-[#1E3A5F] font-medium">Selected</span>}
              </div>
              <div className="mt-1.5 font-display text-base font-semibold text-[#17191C]">
                {st.title}
              </div>
              <div className="mt-0.5 text-xs font-mono-tabular text-[#5C6066] truncate">
                {st.summary}
              </div>
            </button>
          );
        })}
      </div>

      {/* Single Clean Active Stage Canvas */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden">
        {/* STAGE 01: VISION & GI */}
        {activeAgentStage === 'vision' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Visual Calibration Viewport */}
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  01. Pixel-Locked Calibration
                </h2>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7]">
                  {(
                    [
                      { id: 'raw', label: 'Raw' },
                      { id: 'opencv', label: 'OpenCV ₹100' },
                      { id: 'sam2', label: 'SAM-2 Lock' },
                    ] as { id: VisionMode; label: string }[]
                  ).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setVisionMode(mode.id)}
                      className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        visionMode === mode.id
                          ? 'bg-[#1E3A5F] text-white'
                          : 'text-[#5C6066] hover:text-[#17191C]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#EFECE6] select-none">
                {/* Raw Layer */}
                <img
                  src={activeCraft.workshopImageUrl}
                  alt={`${activeCraft.craftName} raw frame`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ filter: 'brightness(0.88) contrast(0.95) sepia(0.24)' }}
                />

                {/* Calibrated / Isolated Layer (right side of split) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 0 0 ${Math.max(0, compareSlider)}%)` }}
                >
                  {showSam2 ? (
                    <div className="relative w-full h-full bg-[#EFECE6]">
                      <img
                        src={activeCraft.workshopImageUrl}
                        alt="Dimmed background"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-20 grayscale blur-[2px]"
                      />
                      <img
                        src={activeCraft.workshopImageUrl}
                        alt={`${activeCraft.craftName} SAM-2 isolated craft`}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                        style={{
                          clipPath: activeCraft.sam2Polygon,
                          filter: 'brightness(1.04) contrast(1.05) saturate(1.06)',
                        }}
                      />
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <polygon
                          points={activeCraft.sam2Polygon
                            .replace('polygon(', '')
                            .replace(')', '')
                            .replace(/%/g, '')}
                          fill="none"
                          stroke="#15803D"
                          strokeWidth="0.65"
                          strokeDasharray="1.8 1.2"
                        />
                      </svg>
                    </div>
                  ) : (
                    <img
                      src={activeCraft.workshopImageUrl}
                      alt={`${activeCraft.craftName} calibrated frame`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      style={{
                        filter:
                          visionMode === 'raw'
                            ? 'brightness(0.88) contrast(0.95) sepia(0.24)'
                            : 'brightness(1.05) contrast(1.06) saturate(1.06)',
                      }}
                    />
                  )}

                  {showOpenCvBox && !showSam2 && (
                    <div
                      className="absolute border-2 border-[#15803D] bg-[#15803D]/12 rounded-xs pointer-events-none"
                      style={{
                        left: `${activeCraft.noteBox.left}%`,
                        top: `${activeCraft.noteBox.top}%`,
                        width: `${activeCraft.noteBox.width}%`,
                        height: `${activeCraft.noteBox.height}%`,
                        transform: `rotate(${activeCraft.noteBox.rotateDeg}deg)`,
                      }}
                    >
                      <span className="absolute -top-5 left-0 px-1.5 py-0.5 rounded-xs bg-[#15803D] text-white text-[9px] font-mono-tabular whitespace-nowrap">
                        ₹100 · 66×142mm
                      </span>
                    </div>
                  )}
                </div>

                {/* Split Line */}
                <div
                  className="absolute inset-y-0 w-0.5 bg-[#1E3A5F] pointer-events-none"
                  style={{ left: `${compareSlider}%` }}
                >
                  <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#1E3A5F] text-white flex items-center justify-center shadow">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label
                  htmlFor="vision-split-slider"
                  className="text-xs text-[#5C6066] whitespace-nowrap"
                >
                  Split Compare
                </label>
                <input
                  id="vision-split-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={compareSlider}
                  onChange={(e) => setCompareSlider(Number(e.target.value))}
                  className="sutra-slider flex-1"
                />
                <span className="text-xs font-mono-tabular text-[#17191C] w-9 text-right">
                  {compareSlider}%
                </span>
              </div>
            </div>

            {/* Right: Key Specs & GI Provenance */}
            <div className="lg:col-span-5 p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">Calibration Output</h3>
                <dl className="mt-3 divide-y divide-[#E2DFD7] text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Scale Reference</dt>
                    <dd className="font-mono-tabular font-medium text-[#17191C]">
                      {visionData.scaleFactor}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Measured Size</dt>
                    <dd className="font-mono-tabular font-medium text-[#17191C]">
                      {visionData.dimensions}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">White Balance</dt>
                    <dd className="font-mono-tabular text-[#17191C]">
                      {visionData.whiteBalanceShift}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C6066]">Generative Edit</dt>
                    <dd className="font-mono-tabular font-semibold text-[#15803D]">0.0% Locked</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">
                  Dialect to GI Registry Terms
                </h3>
                <div className="mt-3 divide-y divide-[#E2DFD7]">
                  {visionData.provenanceTerms.map((term) => (
                    <div key={term.dialectTerm} className="py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#17191C]">
                          {term.dialectTerm}{' '}
                          <span className="font-normal text-[#5C6066]">({term.script})</span>
                        </span>
                        <span className="font-mono-tabular text-[#15803D]">{term.giRecord}</span>
                      </div>
                      <p className="text-xs text-[#5C6066]">{term.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 02: PRICE ORACLE */}
        {activeAgentStage === 'pricing' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Bottom-Up True Cost Inputs */}
            <div className="lg:col-span-6 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  02. True Cost Floor
                </h2>
                <span className="font-mono-tabular text-sm font-semibold text-[#1E3A5F]">
                  Floor ₹{computedFloor.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="raw-material-slider" className="text-[#5C6066]">
                      {activeCraft.pricing.rawMaterialLabel}
                    </label>
                    <span className="font-mono-tabular font-semibold text-[#17191C]">
                      ₹{rawMaterialCost.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <input
                    id="raw-material-slider"
                    type="range"
                    min={rawMin}
                    max={rawMax}
                    step={20}
                    value={rawMaterialCost}
                    onChange={(e) => setRawMaterialCost(Number(e.target.value))}
                    className="sutra-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="master-days-slider" className="text-[#5C6066]">
                        Craft Days
                      </label>
                      <span className="font-mono-tabular font-semibold text-[#17191C]">
                        {masterDays} days
                      </span>
                    </div>
                    <input
                      id="master-days-slider"
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={masterDays}
                      onChange={(e) => setMasterDays(Number(e.target.value))}
                      className="sutra-slider w-full"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="daily-wage-slider" className="text-[#5C6066]">
                        Daily Fair Wage
                      </label>
                      <span className="font-mono-tabular font-semibold text-[#17191C]">
                        ₹{dailyFairWage}
                      </span>
                    </div>
                    <input
                      id="daily-wage-slider"
                      type="range"
                      min={200}
                      max={900}
                      step={10}
                      value={dailyFairWage}
                      onChange={(e) => setDailyFairWage(Number(e.target.value))}
                      className="sutra-slider w-full"
                    />
                  </div>
                </div>

                <div className="flex justify-between text-xs pt-2 border-t border-[#E2DFD7] text-[#5C6066]">
                  <span>Artisan Workshop Labor</span>
                  <span className="font-mono-tabular font-medium text-[#17191C]">
                    ₹{masterLaborTotal.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Hidden Household Labor Toggle */}
                <div className="pt-3 border-t border-[#E2DFD7] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-[#17191C]">
                      Include Hidden Household Labor (+₹{activeCraft.pricing.hiddenHouseholdLabor})
                    </div>
                    <p className="text-xs text-[#5C6066] mt-0.5">
                      {activeCraft.pricing.hiddenHouseholdLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeHiddenLabor}
                    aria-label="Include hidden household labor"
                    onClick={() => setIncludeHiddenLabor(!includeHiddenLabor)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                      includeHiddenLabor ? 'bg-[#15803D]' : 'bg-[#D1CEC6]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 mt-0.5 rounded-full bg-white shadow transition-transform ${
                        includeHiddenLabor ? 'translate-x-5.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: 3-Tier Output & Market Comps */}
            <div className="lg:col-span-6 p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-semibold text-[#17191C]">Price Tiers</h3>
                  <span className="text-xs font-mono-tabular font-semibold text-[#15803D]">
                    +{upliftPct}% vs trader offer
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: 'Local Trader Offer (Blocked)',
                      val: activeCraft.pricing.localTraderOffer,
                      bar: '#B91C1C',
                      strike: true,
                    },
                    {
                      label: 'Walk-Away Cost Floor',
                      val: computedFloor,
                      bar: '#5C6066',
                      strike: false,
                    },
                    {
                      label: 'Recommended Wholesale',
                      val: computedWholesale,
                      bar: '#15803D',
                      strike: false,
                    },
                    {
                      label: 'Boutique Retail Benchmark',
                      val: computedRetail,
                      bar: '#1E3A5F',
                      strike: false,
                    },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={row.strike ? 'line-through text-[#5C6066]' : 'text-[#17191C]'}>
                          {row.label}
                        </span>
                        <span
                          className={`font-mono-tabular font-semibold ${
                            row.strike ? 'line-through text-[#B91C1C]' : 'text-[#17191C]'
                          }`}
                        >
                          ₹{row.val.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#EFECE6] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-200"
                          style={{
                            width: `${Math.min(100, Math.round((row.val / maxPriceBar) * 100))}%`,
                            backgroundColor: row.bar,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#17191C] mb-2">Market Comparables</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {activeCraft.pricing.marketComps.map((comp) => (
                      <tr key={comp.platform}>
                        <td className="py-2 font-medium text-[#1E3A5F] whitespace-nowrap pr-3">
                          {comp.platform}
                        </td>
                        <td className="py-2 text-[#5C6066]">{comp.title}</td>
                        <td className="py-2 text-right font-mono-tabular font-semibold text-[#17191C] whitespace-nowrap">
                          ₹{comp.price.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 03: SHIELDED NEGOTIATOR */}
        {activeAgentStage === 'negotiator' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: State Progression */}
            <div className="lg:col-span-6 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  03. Negotiation State
                </h2>
                <span className="text-xs font-mono-tabular text-[#1E3A5F]">
                  {negotiationState}
                </span>
              </div>

              <ol className="space-y-2.5">
                {NEGOTIATION_STEPS.map((st, idx) => {
                  const isCurrent = st.id === negotiationState;
                  const isPassed = idx < activeNegIdx;
                  return (
                    <li
                      key={st.id}
                      className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-3 text-sm ${
                        isCurrent
                          ? 'bg-[#F7F6F2] border-[#1E3A5F] text-[#17191C] font-medium'
                          : isPassed
                          ? 'bg-[#FFFFFF] border-[#E2DFD7] text-[#15803D]'
                          : 'bg-[#FFFFFF] border-[#E2DFD7] text-[#5C6066]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono-tabular ${
                            isCurrent
                              ? 'bg-[#1E3A5F] text-white'
                              : isPassed
                              ? 'bg-[#15803D] text-white'
                              : 'bg-[#EFECE6] text-[#5C6066]'
                          }`}
                        >
                          {isPassed ? <Check className="w-3 h-3" /> : idx + 1}
                        </span>
                        <span>{st.label}</span>
                      </span>
                      {isCurrent && (
                        <span className="text-xs font-mono-tabular text-[#1E3A5F]">Current</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right: Hard Guardrails & Live Actions */}
            <div className="lg:col-span-6 p-6 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-[#17191C]">Active Guardrails</h3>
                <dl className="mt-3 divide-y divide-[#E2DFD7] text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066] inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#B91C1C]" />
                      Minimum Floor Price
                    </dt>
                    <dd className="font-mono-tabular font-semibold text-[#17191C]">
                      ₹{computedFloor.toLocaleString('en-IN')} / {activeCraft.unitLabel}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Mandatory Material Advance</dt>
                    <dd className="font-mono-tabular font-semibold text-[#15803D]">
                      {activeCraft.swarm.advanceRequiredPercent}% UPI Escrow
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Current Quoted Lot</dt>
                    <dd className="font-mono-tabular font-semibold text-[#17191C]">
                      {proposal.quantity} pcs @ ₹{proposal.unitPrice.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <dt className="text-[#5C6066]">Handmade Variance Clause</dt>
                    <dd className="font-mono-tabular text-[#17191C]">
                      {proposal.varianceAccepted ? 'Signed' : 'Pending'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    sendDealerMessage(
                      `Offer ₹${activeCraft.pricing.localTraderOffer} for ${activeCraft.defaultOrderQty} units in 10 days, no advance.`,
                      'lowball'
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold cursor-pointer transition-colors"
                >
                  Test Lowball Block
                </button>
                <button
                  type="button"
                  onClick={dispatchTermsToLeader}
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Dispatch to SHG Leader
                </button>
                <button
                  type="button"
                  onClick={() => setPage('sandboxes')}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#F7F6F2] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-xs font-medium cursor-pointer transition-colors"
                >
                  <span>View in WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STAGE 04: CLUSTER SWARM */}
        {activeAgentStage === 'swarm' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DFD7]">
            {/* Left: Clean Minimal Cluster Hub SVG */}
            <div className="lg:col-span-5 p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#17191C]">
                  04. SHG Cluster Split
                </h2>
                <p className="mt-1 text-xs text-[#5C6066]">
                  Single household capacity is {activeCraft.swarm.singleMemberWeeklyCapacity} pcs/week. Bulk orders automatically pool neighboring SHG homes into one pickup.
                </p>
              </div>

              <svg
                viewBox="0 0 360 230"
                className="w-full h-56"
                role="img"
                aria-label="SHG household cluster distribution map"
              >
                <circle
                  cx={hubX}
                  cy={hubY}
                  r={radius}
                  fill="none"
                  stroke="#E2DFD7"
                  strokeDasharray="4 4"
                />

                {proposal.clusterSplit.map((alloc, i) => {
                  const angle =
                    proposal.clusterSplit.length === 1
                      ? -Math.PI / 2
                      : -Math.PI / 2 + (i * 2 * Math.PI) / proposal.clusterSplit.length;
                  const nx = hubX + Math.cos(angle) * radius;
                  const ny = hubY + Math.sin(angle) * radius;
                  const stroke = alloc.isPrimary ? '#1E3A5F' : '#15803D';

                  return (
                    <g key={alloc.makerQrId}>
                      <line
                        x1={hubX}
                        y1={hubY}
                        x2={nx}
                        y2={ny}
                        stroke={stroke}
                        strokeWidth={1.5}
                        strokeDasharray="3 3"
                      />
                      <circle cx={nx} cy={ny} r={18} fill="#FFFFFF" stroke={stroke} strokeWidth={2} />
                      <text
                        x={nx}
                        y={ny + 3}
                        textAnchor="middle"
                        fill="#17191C"
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {alloc.units}
                      </text>
                      <text
                        x={nx}
                        y={ny + (ny > hubY ? 30 : -24)}
                        textAnchor="middle"
                        fill="#5C6066"
                        fontSize="9"
                        fontWeight="500"
                      >
                        {alloc.householdName.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}

                <circle cx={hubX} cy={hubY} r={28} fill="#1E3A5F" />
                <text
                  x={hubX}
                  y={hubY - 2}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {proposal.quantity} PCS
                </text>
                <text
                  x={hubX}
                  y={hubY + 10}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="7.5"
                >
                  1 PICKUP
                </text>
              </svg>
            </div>

            {/* Right: Clean Household Allocation Table */}
            <div className="lg:col-span-7 p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#17191C]">
                  Household Payout &amp; Maker QR Ledger
                </h3>
                <span className="text-xs font-mono-tabular text-[#15803D]">
                  {activeCraft.makerProceedsShare}% Direct to Makers
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2DFD7] text-[#5C6066]">
                      <th className="py-2 font-medium">SHG Household</th>
                      <th className="py-2 font-medium">Maker QR</th>
                      <th className="py-2 font-medium text-right">Units</th>
                      <th className="py-2 font-medium text-right">Direct Payout</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2DFD7]">
                    {proposal.clusterSplit.map((row) => (
                      <tr key={row.makerQrId} className="hover:bg-[#F7F6F2]">
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-[#17191C]">{row.householdName}</div>
                          <div className="text-[11px] text-[#5C6066]">{row.distance}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono-tabular text-[#5C6066]">
                          {row.makerQrId}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono-tabular font-medium text-[#17191C]">
                          {row.units} {activeCraft.unitLabel}s
                        </td>
                        <td className="py-2.5 text-right font-mono-tabular font-semibold text-[#15803D]">
                          ₹{row.payoutInr.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Quiet Single-Line Developer Endpoint Footer */}
        <div className="px-6 py-3 bg-[#F7F6F2] border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#5C6066]">
            Open Endpoint:{' '}
            <code className="font-mono-tabular font-medium text-[#17191C]">
              {AGENT_ENDPOINT_MAP[activeAgentStage]}
            </code>
          </span>
          <span className="font-mono-tabular text-[11px] text-[#5C6066]">
            {isNegotiating
              ? 'Evaluating AI guardrail…'
              : backendMode === 'live'
              ? 'Live FastAPI + AI'
              : 'Offline Local Logic'}
          </span>
        </div>
      </section>
    </main>
  );
};
