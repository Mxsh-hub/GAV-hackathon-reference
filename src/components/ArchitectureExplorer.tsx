import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Copy, Cpu, Eye, IndianRupee, Mic, Network, ShieldCheck } from 'lucide-react';
import { useSutraSimulation } from '../context/SutraSimulationContext';

type StageKey = 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'stage5';

export const ArchitectureExplorer: React.FC = () => {
  const {
    activeCraft,
    computedFloor,
    computedWholesale,
    computedRetail,
    proposedTerms,
    negotiationState,
    setViewMode,
  } = useSutraSimulation();

  const [selectedStage, setSelectedStage] = useState<StageKey>('stage2');
  const [copied, setCopied] = useState(false);

  const stages = useMemo(
    () => [
      {
        id: 'stage1' as StageKey,
        num: 'Stage 01',
        title: 'Zero-UI Voice & Video Ingestion',
        subtitle: 'WhatsApp / Nokia IVR · Bhashini ASR',
        icon: Mic,
        accent: '#E05A47',
        payload: {
          endpoint: 'POST /bhashini/asr-nmt/v2/transcribe',
          household: {
            master_artisan: activeCraft.household.masterArtisan.name,
            digital_handler: activeCraft.household.digitalHandler.name,
            channel: 'WhatsApp Voice Note + 15s MP4',
          },
          bhashini_asr: {
            detected_language: activeCraft.household.masterArtisan.language,
            source_transcript: activeCraft.voiceTranscript.originalDialect,
            romanized_phonetic: activeCraft.voiceTranscript.romanized,
            english_nmt: activeCraft.voiceTranscript.englishTranslation,
          },
          extracted_gi_tokens: activeCraft.visionCalibration.provenanceTerms.map((t) => ({
            term: t.dialectTerm,
            gi_clause: t.giRecord,
          })),
        },
      },
      {
        id: 'stage2' as StageKey,
        num: 'Stage 02',
        title: 'Truth-First Visual Calibration',
        subtitle: 'OpenCV ₹100 Note Lock · SAM-2 Mask',
        icon: Eye,
        accent: '#10B981',
        payload: {
          pipeline: 'sutra-vision-truth-v1',
          reference_fiducial: activeCraft.visionCalibration.referenceObject,
          opencv_telemetry: {
            px_per_mm: activeCraft.visionCalibration.scaleFactor,
            white_balance_correction: activeCraft.visionCalibration.whiteBalanceShift,
            extracted_dimensions: activeCraft.visionCalibration.measuredDimensions,
            craft_signature: activeCraft.visionCalibration.weaveCountDetected,
          },
          sam2_segmentation: {
            mask_polygon_norm: activeCraft.sam2Polygon,
            foreground_pixel_hash_match: '100.0%',
            generative_hallucination_rate: '0.0%',
            guardrail: activeCraft.visionCalibration.pixelFidelityScore,
          },
        },
      },
      {
        id: 'stage3' as StageKey,
        num: 'Stage 03',
        title: 'Market Oracle & Shielded Negotiator',
        subtitle: 'Bottom-Up Labor · Top-Down Comps',
        icon: IndianRupee,
        accent: '#F59E0B',
        payload: {
          oracle_engine: 'dual-bottom-up-top-down',
          cost_structure_inr: {
            raw_materials: activeCraft.pricingOracle.costBreakdown.rawMaterial,
            master_craft_labor: activeCraft.pricingOracle.costBreakdown.masterLoomLabor,
            hidden_household_labor: activeCraft.pricingOracle.costBreakdown.hiddenHouseholdLabor,
            walk_away_floor: computedFloor,
            fair_wholesale: computedWholesale,
            boutique_retail: computedRetail,
          },
          local_trader_benchmark: activeCraft.pricingOracle.localTraderOffer,
          negotiator_state: negotiationState,
          hard_guardrails: {
            allow_below_floor: false,
            mandatory_advance_pct: activeCraft.capacityAndSwarm.advanceRequiredPercent,
            handmade_variance_clause_signed: proposedTerms.handmadeVarianceAccepted,
          },
        },
      },
      {
        id: 'stage4' as StageKey,
        num: 'Stage 04',
        title: 'Cluster-Swarm & Artisan HITL Lock',
        subtitle: 'Micro-Co-op Split · WhatsApp Veto',
        icon: Network,
        accent: '#38BDF8',
        payload: {
          cluster_location: activeCraft.clusterLocation,
          order_quantity: proposedTerms.quantity,
          single_household_weekly_cap: activeCraft.capacityAndSwarm.singleLoomWeeklyCapacity,
          swarm_allocations: proposedTerms.clusterSplit,
          human_in_the_loop: {
            approval_recipient: activeCraft.household.masterArtisan.name,
            handler_routing: activeCraft.household.digitalHandler.name,
            regional_prompt: activeCraft.regionalLabels.approvalTitle,
          },
        },
      },
      {
        id: 'stage5' as StageKey,
        num: 'Stage 05',
        title: 'ONDC Beckn Passport & UPI Escrow',
        subtitle: 'Open Protocol · Direct Settlement',
        icon: ShieldCheck,
        accent: '#10B981',
        payload: {
          context: {
            domain: 'ONDC:RET15',
            action: 'confirm',
            country: 'IND',
            bpp_id: 'sutra.craft-guild.ondc.in',
          },
          living_craft_passport: {
            gi_tag: activeCraft.giTag,
            maker_attribution: activeCraft.household.masterArtisan.name,
            direct_proceeds_share_pct: activeCraft.makerProceedsShare,
          },
          npci_upi_escrow_split: {
            total_order_value_inr: proposedTerms.totalValue,
            upfront_advance_inr: proposedTerms.advanceAmount,
            advance_percent: proposedTerms.advancePercent,
            logistics_partner: 'IndiaPost Business Parcel (Unified Cluster Pickup)',
          },
        },
      },
    ],
    [activeCraft, computedFloor, computedWholesale, computedRetail, proposedTerms, negotiationState]
  );

  const activeStageObj = stages.find((s) => s.id === selectedStage) ?? stages[1];
  const jsonString = JSON.stringify(activeStageObj.payload, null, 2);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(jsonString).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-[#F59E0B]">
            Live Schema &amp; Protocol Inspector · {activeCraft.shortName}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F8FAFC] mt-1">
            5-Stage SUTRA System Architecture
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Click any stage node below to inspect live Bhashini ASR/NMT transcripts, OpenCV ₹100 note calibration matrices, SAM-2 pixel-locked masks, and ONDC Beckn settlement payloads.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode('studio')}
          className="px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#c94b39] text-[#F8FAFC] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
        >
          Back to Split-Screen Studio
        </button>
      </div>

      {/* 5-Stage Interactive Pipeline */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          const active = st.id === selectedStage;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStage(st.id)}
              className={`relative text-left p-4 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#1E293B] border-[#F59E0B] shadow-lg'
                  : 'bg-[#111827] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono-tabular font-semibold text-[#94A3B8]">
                  {st.num}
                </span>
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ backgroundColor: `${st.accent}20`, color: st.accent }}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <h2 className="text-sm font-semibold text-[#F8FAFC] leading-snug">
                {st.title}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1">{st.subtitle}</p>
              {idx < stages.length - 1 && (
                <ArrowRight
                  className="hidden lg:block w-4 h-4 text-[#64748B] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 bg-[#0B1120] rounded-full"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Live Payload Inspector */}
      <div className="rounded-2xl bg-[#111827] border border-white/10 overflow-hidden">
        <div className="px-5 py-3.5 bg-[#1E293B]/70 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-[#F59E0B]" />
            <div>
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                {activeStageObj.num}: {activeStageObj.title}
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Live payload reflecting active craft ({activeCraft.shortName}) &amp; current negotiation terms
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1120] hover:bg-[#1E293B] border border-white/15 text-xs font-medium text-[#F8FAFC] cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Copied JSON</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#94A3B8]" />
                <span>Copy Payload</span>
              </>
            )}
          </button>
        </div>

        <pre className="p-5 text-xs font-mono-tabular text-[#E2E8F0] overflow-x-auto leading-relaxed bg-[#0B1120]">
          <code>{jsonString}</code>
        </pre>
      </div>
    </div>
  );
};
