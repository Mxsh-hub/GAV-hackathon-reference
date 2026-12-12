import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSutra } from '../context/SutraContext';
import { SandboxRole } from '../types/sutra';
import { WhatsAppSandboxColumn } from './WhatsAppSandboxColumn';

export const WhatsAppSandboxesPage: React.FC = () => {
  const {
    crafts,
    activeCraft,
    activeCraftId,
    setActiveCraftId,
    memberMessages,
    leaderMessages,
    dealerMessages,
    sendMemberMessage,
    sendLeaderMessage,
    sendDealerMessage,
    proposal,
    computedFloor,
    computedWholesale,
    computedRetail,
    leaderDecision,
    dispatchTermsToLeader,
    approveOrderAsLeader,
    counterOrderAsLeader,
    isPlayingVoice,
    activeVoiceId,
    toggleVoiceNote,
    resetWorkspace,
  } = useSutra();

  const [mobileRole, setMobileRole] = useState<SandboxRole>('member');

  const lowballPrice =
    activeCraft.id === 'pochampally-ikat'
      ? 1600
      : activeCraft.id === 'moradabad-brass'
      ? 1950
      : 480;

  return (
    <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 flex-1 lg:flex-none lg:h-[calc(100vh-57px)] lg:max-h-[calc(100vh-57px)] lg:overflow-hidden">
      {/* Compact Workspace Header & Cluster Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#17191C]">
            WhatsApp Sandboxes
          </h1>
          <p className="text-xs sm:text-sm text-[#5C6066]">
            Synchronized SHG Member, SHG Leader, and B2B Dealer simulation.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap max-w-full">
          <div
            role="group"
            aria-label="Select craft cluster"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFECE6] max-w-full overflow-x-auto"
          >
            {crafts.map((c) => {
              const active = c.id === activeCraftId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCraftId(c.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#FFFFFF] text-[#17191C] shadow-xs'
                      : 'text-[#5C6066] hover:text-[#17191C]'
                  }`}
                >
                  {c.shortName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={resetWorkspace}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EFECE6] border border-[#E2DFD7] text-xs font-medium text-[#17191C] whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Role Switcher */}
      <div className="lg:hidden grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EFECE6] shrink-0">
        {(
          [
            { id: 'member', label: '1. SHG Member' },
            { id: 'leader', label: leaderDecision === 'pending' ? '2. SHG Leader (Action)' : '2. SHG Leader' },
            { id: 'dealer', label: '3. Dealer' },
          ] as { id: SandboxRole; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileRole(tab.id)}
            className={`py-2 px-2 rounded-md text-xs font-medium whitespace-nowrap truncate cursor-pointer transition-colors ${
              mobileRole === tab.id
                ? 'bg-[#FFFFFF] text-[#1E3A5F] shadow-xs'
                : 'text-[#5C6066]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3 Synchronized WhatsApp Sandboxes Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-1 gap-4 flex-1 min-h-0">
        {/* Sandbox 1: SHG Member */}
        <div className={`${mobileRole === 'member' ? 'block' : 'hidden'} lg:block h-full min-h-0 overflow-hidden`}>
          <WhatsAppSandboxColumn
            role="member"
            stepNumber="01"
            roleTitle="SHG Member"
            personName={activeCraft.personas.member.name}
            personSub={`${activeCraft.personas.member.roleLabel} · ${activeCraft.personas.member.language}`}
            phoneNumber={activeCraft.personas.member.phone}
            messages={memberMessages}
            placeholder="Send craft photo note or loom update..."
            onSendText={(t) => sendMemberMessage(t, false)}
            quickActions={[
              {
                label: 'Submit New Craft Lot',
                onClick: () =>
                  sendMemberMessage(
                    `Fresh batch of 6 ${activeCraft.unitLabel}s ready with ₹100 calibration note.`,
                    true
                  ),
              },
              {
                label: 'Confirm Loom Ready',
                onClick: () =>
                  sendMemberMessage(
                    `Workshop ready for cluster dispatch — raw yarn stocked.`
                  ),
              },
            ]}
            craft={activeCraft}
            proposal={proposal}
            computedFloor={computedFloor}
            computedWholesale={computedWholesale}
            computedRetail={computedRetail}
            leaderDecision={leaderDecision}
            isPlayingVoice={isPlayingVoice}
            activeVoiceId={activeVoiceId}
            onToggleVoice={(id) => toggleVoiceNote(id)}
          />
        </div>

        {/* Sandbox 2: SHG Leader */}
        <div className={`${mobileRole === 'leader' ? 'block' : 'hidden'} lg:block h-full min-h-0 overflow-hidden`}>
          <WhatsAppSandboxColumn
            role="leader"
            stepNumber="02"
            roleTitle="SHG Leader"
            personName={activeCraft.personas.leader.name}
            personSub={`${activeCraft.personas.leader.roleLabel} · ${activeCraft.personas.leader.location}`}
            phoneNumber={activeCraft.personas.leader.phone}
            messages={leaderMessages}
            placeholder="Message cluster members or confirm dispatch..."
            onSendText={sendLeaderMessage}
            quickActions={
              leaderDecision === 'pending'
                ? [
                    {
                      label: 'Approve Pending Order',
                      onClick: approveOrderAsLeader,
                      tone: 'accent',
                    },
                    {
                      label: 'Counter +6%',
                      onClick: counterOrderAsLeader,
                    },
                  ]
                : [
                    {
                      label: 'Ping Cluster Members',
                      onClick: () =>
                        sendLeaderMessage(
                          `All ${activeCraft.swarm.peers.length + 1} households: please confirm weekly loom availability for upcoming bulk lot.`
                        ),
                    },
                    {
                      label: 'Confirm Quality Check',
                      onClick: () =>
                        sendLeaderMessage(
                          `GI quality check completed for ${activeCraft.shortName} lot. Ready for dealer booking.`
                        ),
                    },
                  ]
            }
            craft={activeCraft}
            proposal={proposal}
            computedFloor={computedFloor}
            computedWholesale={computedWholesale}
            computedRetail={computedRetail}
            leaderDecision={leaderDecision}
            onApproveOrder={approveOrderAsLeader}
            onCounterOrder={counterOrderAsLeader}
            isPlayingVoice={isPlayingVoice}
            activeVoiceId={activeVoiceId}
            onToggleVoice={(id) => toggleVoiceNote(id)}
          />
        </div>

        {/* Sandbox 3: B2B Dealer */}
        <div className={`${mobileRole === 'dealer' ? 'block' : 'hidden'} lg:block h-full min-h-0 overflow-hidden`}>
          <WhatsAppSandboxColumn
            role="dealer"
            stepNumber="03"
            roleTitle="Dealer (B2B Buyer)"
            personName={activeCraft.personas.dealer.name}
            personSub={`${activeCraft.personas.dealer.roleLabel} · ${activeCraft.personas.dealer.location}`}
            phoneNumber={activeCraft.personas.dealer.phone}
            messages={dealerMessages}
            placeholder="Type offer (e.g. ₹3,500 for 25 units)..."
            onSendText={(t) => sendDealerMessage(t)}
            quickActions={[
              {
                label: `Lowball ₹${lowballPrice.toLocaleString('en-IN')}`,
                tone: 'danger',
                onClick: () =>
                  sendDealerMessage(
                    `Offer ₹${lowballPrice.toLocaleString('en-IN')}/${activeCraft.unitLabel} for ${activeCraft.defaultOrderQty} units in 10 days, no advance.`,
                    'lowball'
                  ),
              },
              {
                label: 'Fair Bulk Quote',
                onClick: () =>
                  sendDealerMessage(
                    `Need ${activeCraft.id === 'channapatna-toys' ? 45 : 20} ${activeCraft.unitLabel}s in 14 days at fair wholesale rate.`,
                    'realistic'
                  ),
              },
              {
                label: 'Custom Dye Query',
                onClick: () =>
                  sendDealerMessage(
                    `Can we order custom natural dye shades, and how is handmade variation handled?`,
                    'custom-dye'
                  ),
              },
            ]}
            craft={activeCraft}
            proposal={proposal}
            computedFloor={computedFloor}
            computedWholesale={computedWholesale}
            computedRetail={computedRetail}
            leaderDecision={leaderDecision}
            onDispatchToLeader={dispatchTermsToLeader}
            isPlayingVoice={isPlayingVoice}
            activeVoiceId={activeVoiceId}
            onToggleVoice={(id) => toggleVoiceNote(id)}
          />
        </div>
      </div>
    </main>
  );
};
