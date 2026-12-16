import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  RefreshCw,
  X,
} from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { formatPaiseToInr, RescueStage } from '../../utils/sakhiflowLogic';
import { InlineAudioPill } from './InlineAudioPill';

const RESCUE_STEPS: { id: RescueStage; label: string }[] = [
  { id: 'ACTIVE', label: 'ACTIVE' },
  { id: 'AWAITING_PEER_CONSENT', label: 'AWAITING_PEER' },
  { id: 'READY_FOR_LEADER', label: 'READY_FOR_LEADER' },
  { id: 'APPLIED', label: 'APPLIED' },
];

export const Screen2ProductionRescue: React.FC = () => {
  const {
    members,
    daysRemaining,
    totalBagsAssigned,
    totalBagsApproved,
    rescueStage,
    unassignedDeficit,
    rescuePlan,
    peerFeed,
    shortfallModalMemberId,
    setShortfallModalMemberId,
    submitShortfallReport,
    approveRescuePlan,
  } = useSakhiFlowPwa();

  const [formDeliverable, setFormDeliverable] = useState<number>(15);
  const [formUnusedCloth, setFormUnusedCloth] = useState<number>(10);
  const [formReason, setFormReason] = useState<string>(
    'Family hospital visit — unable to stitch remaining 25 bags before deadline'
  );

  const modalMember = members.find((m) => m.id === shortfallModalMemberId) ?? null;

  useEffect(() => {
    if (modalMember) {
      setFormDeliverable(modalMember.id === 'sunita' ? 15 : modalMember.approvedBags);
      setFormUnusedCloth(modalMember.id === 'sunita' ? 10 : 6);
    }
  }, [modalMember]);

  const progressPct = Math.min(
    100,
    Math.round((totalBagsApproved / Math.max(1, totalBagsAssigned)) * 100)
  );
  const isBottleneckRisk =
    rescueStage === 'ACTIVE' ||
    rescueStage === 'AWAITING_PEER_CONSENT' ||
    rescueStage === 'READY_FOR_LEADER';

  return (
    <div className="space-y-4">
      {/* 1. Order Progress & Velocity Header */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#17191C]">
              Live Production &amp; Rescue
            </h2>
            <p className="text-[11px] text-[#5C6066]">
              Kaam ka hisaab aur beech-order madad
            </p>
          </div>
          <span
            data-testid="pwa-delay-risk-pill"
            className={`px-2 py-1 rounded-md text-[10px] font-mono-tabular font-bold border ${
              isBottleneckRisk
                ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                : 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
            }`}
          >
            {isBottleneckRisk ? 'BOTTLENECK RISK' : 'ON TRACK'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono-tabular">
            <span className="font-bold text-[#17191C]">
              {totalBagsApproved} / {totalBagsAssigned} bags completed ({progressPct}%)
            </span>
            <span className="inline-flex items-center gap-1 text-[#5C6066]">
              <Clock className="w-3.5 h-3.5" />
              {daysRemaining} Days Left
            </span>
          </div>
          <div className="h-2.5 rounded-md bg-[#EFECE6] overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className={`h-full transition-all duration-300 ${
                isBottleneckRisk ? 'bg-[#D97706]' : 'bg-[#15803D]'
              }`}
            />
          </div>
        </div>
      </section>

      {/* 2. Stateful Rescue State Tracker (visible once rescue starts) */}
      {rescueStage !== 'IDLE' && rescuePlan && (
        <section
          data-testid="pwa-rescue-tracker"
          className="rounded-xl bg-[#FFFFFF] border border-[#1E3A5F]/35 p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F]">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Autonomous Rescue Pipeline</span>
            </div>
            <span
              data-testid="pwa-unassigned-deficit-badge"
              className={`px-2 py-0.5 rounded-md font-mono-tabular text-[11px] font-bold border ${
                unassignedDeficit === 0
                  ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                  : 'bg-[#FEF3C7] border-[#FCD34D] text-[#B45309]'
              }`}
            >
              Unassigned Deficit: {unassignedDeficit} bags
            </span>
          </div>

          {/* 4-Step Pipeline Pill */}
          <div className="grid grid-cols-2 gap-1.5">
            {RESCUE_STEPS.map((step, index) => {
              const currentIndex = RESCUE_STEPS.findIndex((s) => s.id === rescueStage);
              const active = step.id === rescueStage;
              const passed = index < currentIndex;
              return (
                <div
                  key={step.id}
                  className={`rounded-md px-2 py-1.5 text-center text-[10px] font-mono-tabular font-semibold border ${
                    active
                      ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                      : passed
                      ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                      : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#5C6066]'
                  }`}
                >
                  {step.id}
                </div>
              );
            })}
          </div>

          {/* Peer Negotiation Feed */}
          <div className="space-y-2">
            {peerFeed.map((evt) => (
              <div
                key={evt.id}
                className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[10px] font-semibold">
                  <span
                    className={
                      evt.tone === 'warn'
                        ? 'text-[#B91C1C]'
                        : evt.tone === 'ok'
                        ? 'text-[#15803D]'
                        : 'text-[#1E3A5F]'
                    }
                  >
                    {evt.speaker}
                  </span>
                  <span className="font-mono-tabular text-[#5C6066]">{evt.timestamp}</span>
                </div>
                <p className="text-[11px] text-[#17191C] leading-snug">{evt.text}</p>
                <InlineAudioPill
                  id={`peer-${evt.id}`}
                  spokenText={evt.transcriptHi}
                  transcript={evt.transcriptHi}
                  duration={evt.duration}
                  tone={evt.tone === 'warn' ? 'warn' : 'default'}
                />
              </div>
            ))}
          </div>

          {/* 1-Tap Consolidated Leader Approval Card (appears when deficit == 0 & READY_FOR_LEADER) */}
          {unassignedDeficit === 0 && rescueStage === 'READY_FOR_LEADER' && (
            <div
              data-testid="pwa-consolidated-approval-card"
              className="rounded-xl bg-[#F0FDF4] border border-[#86EFAC] p-3 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>1-Tap Consolidated Rescue Plan Ready</span>
              </div>

              {/* Physical Material Handoff Box */}
              <div className="rounded-lg bg-[#FFFFFF] border border-[#BBF7D0] p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#17191C]">
                  <Package className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Physical Material Handoff</span>
                </div>
                <p className="text-[11px] text-[#17191C] leading-snug">
                  Collect <strong>{rescuePlan.unusedClothMeters}m unused cloth</strong> from{' '}
                  {rescuePlan.sourceMemberName} → Transfer{' '}
                  <strong>{rescuePlan.handoffToKavyaMeters}m to {rescuePlan.peerMemberNames[0]}</strong> (+
                  {rescuePlan.kavyaExtraBags} bags) &amp;{' '}
                  <strong>{rescuePlan.handoffToMeenaMeters}m to {rescuePlan.peerMemberNames[1]}</strong> (+
                  {rescuePlan.meenaOverflowBags + rescuePlan.meenaBaseExtraBags} bags).
                </p>
              </div>

              {/* Before-vs-After Payout Preview */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C6066]">
                  Before-vs-After Payout Preview
                </div>
                <div className="rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] divide-y divide-[#E2DFD7]">
                  {rescuePlan.beforeAfterPayouts.map((row) => (
                    <div
                      key={row.memberName}
                      className="px-2.5 py-1.5 flex items-center justify-between text-[11px]"
                    >
                      <span className="font-semibold text-[#17191C]">{row.memberName}</span>
                      <span className="font-mono-tabular text-[#5C6066]">
                        {row.beforeBags}→<strong className="text-[#17191C]">{row.afterBags}</strong>{' '}
                        bags
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#1E3A5F]">
                        {formatPaiseToInr(row.beforePaise)} → {formatPaiseToInr(row.afterPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={approveRescuePlan}
                data-testid="pwa-approve-rescue-btn"
                className="w-full min-h-[46px] rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Approve Rescue Plan (Commit All 3 Updates)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {rescueStage === 'APPLIED' && (
            <div className="rounded-lg bg-[#DCFCE7] border border-[#86EFAC] px-3 py-2 text-xs font-semibold text-[#15803D] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Rescue Plan applied across {rescuePlan.sourceMemberName}, {rescuePlan.peerMemberNames[0]} &amp; {rescuePlan.peerMemberNames[1]}.
              </span>
            </div>
          )}
        </section>
      )}

      {/* 3. 5-Member Capacity & Task Board */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#17191C]">
          <span>5-Member Capacity &amp; Task Board</span>
          <span className="font-mono-tabular text-[11px] font-medium text-[#5C6066]">
            Total Assigned: {totalBagsAssigned} bags
          </span>
        </div>

        <div className="space-y-2">
          {members.map((m) => {
            const pct = Math.min(100, Math.round((m.approvedBags / Math.max(1, m.assignedBags)) * 100));
            return (
              <article
                key={m.id}
                data-testid={`pwa-member-card-${m.id}`}
                className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#17191C]">{m.name}</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-[#F7F6F2] border border-[#E2DFD7] font-mono-tabular text-[10px] text-[#1E3A5F]">
                        Spare +{m.spareDailyCapacity}/day
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-mono-tabular text-[#5C6066]">
                      <span>
                        Assigned: <strong className="text-[#17191C]">{m.assignedBags}</strong>
                      </span>
                      <span>
                        Approved: <strong className="text-[#15803D]">{m.approvedBags}</strong>
                      </span>
                      <span>
                        Cloth: <strong className="text-[#17191C]">{m.clothIssuedMeters}m</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShortfallModalMemberId(m.id)}
                    data-testid={`pwa-shortfall-btn-${m.id}`}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Report Shortfall
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="h-1.5 rounded-md bg-[#EFECE6] overflow-hidden">
                    <div style={{ width: `${pct}%` }} className="h-full bg-[#1E3A5F]" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Shortfall Reporting Modal */}
      {modalMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortfall-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] p-4 space-y-3.5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#B91C1C]" />
                <h3 id="shortfall-modal-title" className="font-display text-base font-bold text-[#17191C]">
                  Report Shortfall · {modalMember.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShortfallModalMemberId(null)}
                aria-label="Close shortfall modal"
                className="p-1 rounded-md text-[#5C6066] hover:bg-[#EFECE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[11px] text-[#5C6066] mb-1">
                  Deliverable Pieces (of {modalMember.assignedBags})
                </label>
                <input
                  type="number"
                  min={0}
                  max={modalMember.assignedBags}
                  value={formDeliverable}
                  onChange={(e) => setFormDeliverable(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-2.5 py-2 font-mono-tabular font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C6066] mb-1">
                  Unused Cloth on Hand (m)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  value={formUnusedCloth}
                  onChange={(e) => setFormUnusedCloth(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-2.5 py-2 font-mono-tabular font-semibold"
                />
              </div>
            </div>

            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-center justify-between text-xs font-mono-tabular font-bold text-[#B91C1C]">
              <span>Calculated Deficit</span>
              <span>-{Math.max(0, modalMember.assignedBags - formDeliverable)} bags</span>
            </div>

            <div>
              <label className="block text-[11px] text-[#5C6066] mb-1">
                Voice Reason / Transcript
              </label>
              <textarea
                rows={2}
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
                className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-2.5 py-2 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShortfallModalMemberId(null)}
                className="flex-1 min-h-[44px] rounded-lg border border-[#E2DFD7] text-xs font-semibold text-[#5C6066] hover:bg-[#EFECE6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="pwa-submit-shortfall-btn"
                onClick={() =>
                  submitShortfallReport({
                    memberId: modalMember.id,
                    deliverableBags: formDeliverable,
                    unusedClothMeters: formUnusedCloth,
                    reason: formReason,
                  })
                }
                className="flex-1 min-h-[44px] rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold cursor-pointer"
              >
                Launch Rescue Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
