import React from 'react';
import { ArrowRight, Lock, ShieldAlert, ShieldCheck, Wallet } from 'lucide-react';
import { useSutraSimulation } from '../../context/SutraSimulationContext';
import { NegotiationState } from '../../types/sutra';

const STATES: { id: NegotiationState; label: string; desc: string }[] = [
  { id: 'IDLE', label: 'IDLE', desc: 'Awaiting B2B offer' },
  {
    id: 'COUNTERING_LOWBALL',
    label: 'COUNTERING_LOWBALL',
    desc: 'Floor / Advance guardrail active',
  },
  {
    id: 'CLUSTER_SWARM_CALCULATING',
    label: 'CLUSTER_SWARM_CALCULATING',
    desc: 'Pooling cluster households',
  },
  {
    id: 'AWAITING_ARTISAN_APPROVAL',
    label: 'AWAITING_ARTISAN_APPROVAL',
    desc: 'HITL WhatsApp / IVR locked',
  },
  {
    id: 'CONTRACT_LOCKED',
    label: 'CONTRACT_LOCKED',
    desc: 'UPI Escrow & QR dispatched',
  },
];

export const Agent3Negotiator: React.FC = () => {
  const {
    activeCraft,
    negotiationState,
    computedFloor,
    proposedTerms,
    sendBuyerMessage,
  } = useSutraSimulation();

  const activeIdx = STATES.findIndex((s) => s.id === negotiationState);

  return (
    <div className="space-y-4">
      {/* Active Guardrail Locks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-[#0B1120] border border-[#E05A47]/40 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Artisan Floor Price</span>
            <Lock className="w-3.5 h-3.5 text-[#E05A47]" />
          </div>
          <div className="text-lg font-mono-tabular font-bold text-[#F8FAFC]">
            ₹{computedFloor.toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-[#94A3B8]">
            Hard-locked; agent cannot accept below cost
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#0B1120] border border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Single-Loom Capacity</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
          </div>
          <div className="text-lg font-mono-tabular font-bold text-[#F8FAFC]">
            {activeCraft.capacityAndSwarm.singleLoomWeeklyCapacity} pcs / wk
          </div>
          <p className="text-[10px] text-[#94A3B8]">
            Auto-triggers Agent 4 swarm if exceeded
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#0B1120] border border-[#10B981]/40 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
            <span>Material Advance</span>
            <Wallet className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <div className="text-lg font-mono-tabular font-bold text-[#10B981]">
            {activeCraft.capacityAndSwarm.advanceRequiredPercent}% Upfront
          </div>
          <p className="text-[10px] text-[#94A3B8]">
            Mandatory via NPCI UPI Escrow
          </p>
        </div>
      </div>

      {/* State Machine Pipeline */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#F8FAFC]">
            Negotiation State Machine
          </h3>
          <span className="text-[11px] font-mono-tabular text-[#F59E0B]">
            {negotiationState}
          </span>
        </div>

        <div className="space-y-2">
          {STATES.map((st, idx) => {
            const isCurrent = st.id === negotiationState;
            const isPassed = idx < activeIdx;
            return (
              <div
                key={st.id}
                className={`p-2.5 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                  isCurrent
                    ? 'bg-[#1E293B] border-[#F59E0B] text-[#F8FAFC]'
                    : isPassed
                    ? 'bg-[#064E3B]/25 border-[#10B981]/40 text-[#D1FAE5]'
                    : 'bg-[#111827]/60 border-white/8 text-[#94A3B8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono-tabular font-bold shrink-0 ${
                      isCurrent
                        ? 'bg-[#F59E0B] text-[#0B1120]'
                        : isPassed
                        ? 'bg-[#10B981] text-[#0B1120]'
                        : 'bg-white/10 text-[#94A3B8]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular font-semibold truncate">
                      {st.label}
                    </div>
                    <div className="text-[11px] opacity-80 truncate">{st.desc}</div>
                  </div>
                </div>

                {isCurrent && (
                  <span className="text-[10px] font-mono-tabular font-semibold text-[#F59E0B] shrink-0">
                    ACTIVE
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Terms Snapshot + Quick Guardrail Test */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#F8FAFC]">Active Proposal Buffer</span>
          <span className="font-mono-tabular text-[#94A3B8]">
            Variance Clause: {proposedTerms.handmadeVarianceAccepted ? 'Signed' : 'Pending'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono-tabular bg-[#1E293B]/60 p-2.5 rounded-lg">
          <div>
            <span className="block text-[10px] text-[#94A3B8]">Unit Rate</span>
            <span className="font-semibold text-[#10B981]">
              ₹{proposedTerms.unitPrice.toLocaleString('en-IN')}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#94A3B8]">Order Lot</span>
            <span className="font-semibold text-[#F8FAFC]">
              {proposedTerms.quantity} pcs / {proposedTerms.deadlineDays}d
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[#94A3B8]">UPI Advance</span>
            <span className="font-semibold text-[#F59E0B]">
              ₹{proposedTerms.advanceAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              sendBuyerMessage(
                `Offer ₹${activeCraft.pricingOracle.localTraderOffer}/${activeCraft.unitLabel} for ${activeCraft.defaultOrderQty} units needed in 10 days (No advance)`,
                'lowball'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E05A47]/15 hover:bg-[#E05A47]/25 border border-[#E05A47]/50 text-[#FCA5A5] text-xs font-medium cursor-pointer transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Simulate Lowball Attack</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
