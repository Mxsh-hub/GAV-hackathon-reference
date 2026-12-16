import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CRAFT_PROFILES } from '../data/crafts';
import {
  AgentStage,
  CraftId,
  CraftProfile,
  NegotiationState,
  OrderProposal,
  PageRoute,
  VisionMode,
  WhatsAppMessage,
} from '../types/sutra';
import { computeClusterSplit, computePricingTiers } from '../utils/sutraLogic';
import {
  computeFairPriceFloor,
  evaluateCapacityAndSwarm,
  GOLDEN_SAMPLE_BAG_COST,
} from '../utils/ondcBridgeLogic';
import { sutraApi } from '../services/sutraApi';
import { playArtisanSpeech, SpeechPlaybackHandle } from '../utils/audioPlayer';

export interface OndcOrderReceipt {
  orderId: string;
  itemName: string;
  quantity: number;
  unitPriceInr: number;
  totalInr: number;
  routingMode: 'SINGLE_SHG_ALLOCATION' | 'CLUSTER_SWARM';
  shgsRequired: number;
  womenEngaged: number;
  autoPaused: boolean;
}

interface SutraContextValue {
  page: PageRoute;
  setPage: (p: PageRoute) => void;

  crafts: CraftProfile[];
  activeCraftId: CraftId;
  activeCraft: CraftProfile;
  setActiveCraftId: (id: CraftId) => void;

  // Page 1: 3 Synchronized WhatsApp Sandboxes
  memberMessages: WhatsAppMessage[];
  leaderMessages: WhatsAppMessage[];
  dealerMessages: WhatsAppMessage[];
  sendMemberMessage: (text: string, isBatchSubmit?: boolean) => void;
  sendLeaderMessage: (text: string) => void;
  sendDealerMessage: (text: string, preset?: 'lowball' | 'realistic' | 'custom-dye') => void;

  // Cross-sandbox Order Lifecycle
  negotiationState: NegotiationState;
  leaderDecision: 'none' | 'pending' | 'approved' | 'countered';
  proposal: OrderProposal;
  dispatchTermsToLeader: () => void;
  approveOrderAsLeader: () => void;
  counterOrderAsLeader: () => void;

  // Page 3: ONDC Seller Bridge (SakhiFlow)
  ondcListingGenerated: boolean;
  generateOndcListing: () => void;
  ondcListingPrice: number;
  setOndcListingPrice: (price: number) => void;
  ondcFloorProtectedNotice: boolean;
  ondcCommittedUnits: number;
  setOndcCommittedUnits: (units: number) => void;
  ondcLastOrder: OndcOrderReceipt | null;
  simulateOndcBulkOrder: (quantity: number) => void;
  resetOndcBridge: () => void;

  // Variance Clause Modal
  isVarianceModalOpen: boolean;
  setIsVarianceModalOpen: (open: boolean) => void;
  confirmVarianceAndDispatch: () => void;

  // Page 2: Simplified Multi-Agent Orchestration State
  activeAgentStage: AgentStage;
  setActiveAgentStage: (stage: AgentStage) => void;
  visionMode: VisionMode;
  setVisionMode: (mode: VisionMode) => void;
  compareSlider: number;
  setCompareSlider: (val: number) => void;

  rawMaterialCost: number;
  setRawMaterialCost: (val: number) => void;
  masterDays: number;
  setMasterDays: (val: number) => void;
  dailyFairWage: number;
  setDailyFairWage: (val: number) => void;
  includeHiddenLabor: boolean;
  setIncludeHiddenLabor: (val: boolean) => void;
  computedFloor: number;
  computedWholesale: number;
  computedRetail: number;
  masterLaborTotal: number;

  // Audio playback
  isPlayingVoice: boolean;
  activeVoiceId: string | null;
  toggleVoiceNote: (voiceId: string, craftOverride?: CraftProfile) => void;

  resetWorkspace: () => void;
}

const SutraContext = createContext<SutraContextValue | undefined>(undefined);

function timeNow(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function buildInitialThreads(craft: CraftProfile) {
  const qty = craft.defaultOrderQty;
  const unitPrice = craft.pricing.recommendedWholesale;
  const totalValue = qty * unitPrice;
  const advPct = craft.swarm.advanceRequiredPercent;
  const advAmount = Math.round(totalValue * (advPct / 100));

  const initialProposal: OrderProposal = {
    unitPrice,
    quantity: qty,
    deadlineDays: craft.leadTimeDays,
    advancePercent: advPct,
    advanceAmount: advAmount,
    totalValue,
    clusterSplit: computeClusterSplit(craft, qty, unitPrice),
    varianceAccepted: false,
    dealerNote: 'Standard GI wholesale lot',
  };

  const memberMessages: WhatsAppMessage[] = [
    {
      id: 'm-1',
      direction: 'outgoing',
      senderLabel: craft.personas.member.name,
      timestamp: '09:12 am',
      kind: 'media-capture',
      imageUrl: craft.workshopImageUrl,
      caption: `New batch ready · ₹100 note placed beside ${craft.unitLabel} for calibration.`,
      text: `Uploaded craft photo with ₹100 note reference.`,
    },
    {
      id: 'm-2',
      direction: 'outgoing',
      senderLabel: craft.personas.member.name,
      timestamp: '09:13 am',
      kind: 'voice-note',
      text: craft.voiceNote.englishTranslation,
    },
    {
      id: 'm-3',
      direction: 'incoming',
      senderLabel: 'SUTRA Guild Bot',
      timestamp: '09:14 am',
      kind: 'price-card',
      text: `Fair Price Card ready (${craft.giCode}). Floor ₹${craft.pricing.walkAwayFloor.toLocaleString('en-IN')} · Fair Wholesale ₹${unitPrice.toLocaleString('en-IN')}.`,
    },
  ];

  const leaderMessages: WhatsAppMessage[] = [
    {
      id: 'l-1',
      direction: 'incoming',
      senderLabel: 'SUTRA Cluster Desk',
      timestamp: '09:15 am',
      kind: 'text',
      actionTag: 'Member Lot Verified',
      text: `${craft.personas.member.name} submitted a verified ${craft.shortName} lot (${craft.vision.dimensions}). Floor locked at ₹${craft.pricing.walkAwayFloor.toLocaleString('en-IN')}/${craft.unitLabel}.`,
    },
    {
      id: 'l-2',
      direction: 'incoming',
      senderLabel: 'SUTRA Cluster Desk',
      timestamp: '09:16 am',
      kind: 'text',
      text: `${craft.swarm.peers.length + 1} SHG households are marked available for pooled bulk orders. Incoming dealer proposals will appear here for your final approval.`,
    },
  ];

  const dealerMessages: WhatsAppMessage[] = [
    {
      id: 'd-1',
      direction: 'incoming',
      senderLabel: 'SUTRA Wholesale Agent',
      timestamp: '09:20 am',
      kind: 'text',
      actionTag: 'Shielded Desk Online',
      text: `Welcome ${craft.personas.dealer.name}. ${craft.craftName} (${craft.giCode}) is available direct from ${craft.personas.leader.location}. Fair wholesale benchmark is ₹${unitPrice.toLocaleString('en-IN')}/${craft.unitLabel} (MOQ ${craft.moq}, ${advPct}% material escrow). Send an offer or test a quick prompt below.`,
    },
  ];

  return { initialProposal, memberMessages, leaderMessages, dealerMessages };
}

function getInitialPage(): PageRoute {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pwa') === '1') return 'pwa';
    if (params.get('autostart') === '1') return 'sandboxes';
  }
  return 'home';
}

export const SutraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPage] = useState<PageRoute>(getInitialPage);
  const [activeCraftId, setActiveCraftIdState] = useState<CraftId>('pochampally-ikat');

  const activeCraft = useMemo(
    () => CRAFT_PROFILES.find((c) => c.id === activeCraftId) ?? CRAFT_PROFILES[0],
    [activeCraftId]
  );

  // Orchestration controls
  const [activeAgentStage, setActiveAgentStage] = useState<AgentStage>('vision');
  const [visionMode, setVisionModeState] = useState<VisionMode>('opencv');
  const [compareSlider, setCompareSlider] = useState<number>(34);

  const [rawMaterialCost, setRawMaterialCost] = useState<number>(activeCraft.pricing.rawMaterial);
  const [masterDays, setMasterDays] = useState<number>(activeCraft.pricing.defaultMasterDays);
  const [dailyFairWage, setDailyFairWage] = useState<number>(activeCraft.pricing.defaultDailyWage);
  const [includeHiddenLabor, setIncludeHiddenLabor] = useState<boolean>(true);

  const pricingComputed = useMemo(
    () =>
      computePricingTiers({
        rawMaterialCost,
        masterDays,
        dailyFairWage,
        hiddenHouseholdLabor: activeCraft.pricing.hiddenHouseholdLabor,
        includeHiddenLabor,
        wholesaleMarginSpread:
          activeCraft.pricing.recommendedWholesale - activeCraft.pricing.walkAwayFloor,
        retailToWholesaleRatio:
          activeCraft.pricing.recommendedRetail / activeCraft.pricing.recommendedWholesale,
      }),
    [rawMaterialCost, masterDays, dailyFairWage, includeHiddenLabor, activeCraft]
  );

  const initialBundle = useMemo(() => buildInitialThreads(activeCraft), [activeCraft]);

  const [memberMessages, setMemberMessages] = useState<WhatsAppMessage[]>(initialBundle.memberMessages);
  const [leaderMessages, setLeaderMessages] = useState<WhatsAppMessage[]>(initialBundle.leaderMessages);
  const [dealerMessages, setDealerMessages] = useState<WhatsAppMessage[]>(initialBundle.dealerMessages);
  const [proposal, setProposal] = useState<OrderProposal>(initialBundle.initialProposal);
  const [negotiationState, setNegotiationState] = useState<NegotiationState>('IDLE');
  const [leaderDecision, setLeaderDecision] = useState<'none' | 'pending' | 'approved' | 'countered'>('none');
  const [isVarianceModalOpen, setIsVarianceModalOpen] = useState<boolean>(false);

  // Page 3: ONDC Seller Bridge state
  const bagFairPriceFloor = useMemo(() => computeFairPriceFloor(GOLDEN_SAMPLE_BAG_COST).trueFloorInr, []);
  const [ondcListingGenerated, setOndcListingGenerated] = useState<boolean>(false);
  const [ondcListingPrice, setOndcListingPriceState] = useState<number>(bagFairPriceFloor);
  const [ondcFloorProtectedNotice, setOndcFloorProtectedNotice] = useState<boolean>(false);
  const [ondcCommittedUnits, setOndcCommittedUnits] = useState<number>(108); // 60% of 180 single-SHG cap
  const [ondcLastOrder, setOndcLastOrder] = useState<OndcOrderReceipt | null>(null);

  // Voice playback
  const [isPlayingVoice, setIsPlayingVoice] = useState<boolean>(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const audioRef = useRef<SpeechPlaybackHandle | null>(null);

  const stopVoice = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.stop();
      audioRef.current = null;
    }
    setIsPlayingVoice(false);
    setActiveVoiceId(null);
  }, []);

  const toggleVoiceNote = useCallback(
    (voiceId: string, craftOverride?: CraftProfile) => {
      if (isPlayingVoice && activeVoiceId === voiceId) {
        stopVoice();
        return;
      }
      stopVoice();
      const target = craftOverride ?? activeCraft;
      setIsPlayingVoice(true);
      setActiveVoiceId(voiceId);
      audioRef.current = playArtisanSpeech(
        target.voiceNote.englishTranslation,
        target.voiceNote.speechLang,
        () => {
          setIsPlayingVoice(false);
          setActiveVoiceId(null);
        }
      );
    },
    [isPlayingVoice, activeVoiceId, stopVoice, activeCraft]
  );

  const setVisionMode = useCallback((mode: VisionMode) => {
    setVisionModeState(mode);
    if (mode === 'raw') setCompareSlider(92);
    if (mode === 'opencv') setCompareSlider(34);
    if (mode === 'sam2') setCompareSlider(0);
  }, []);

  const resetForCraft = useCallback(
    (craft: CraftProfile) => {
      stopVoice();
      const fresh = buildInitialThreads(craft);
      setRawMaterialCost(craft.pricing.rawMaterial);
      setMasterDays(craft.pricing.defaultMasterDays);
      setDailyFairWage(craft.pricing.defaultDailyWage);
      setIncludeHiddenLabor(true);
      setVisionModeState('opencv');
      setCompareSlider(34);
      setMemberMessages(fresh.memberMessages);
      setLeaderMessages(fresh.leaderMessages);
      setDealerMessages(fresh.dealerMessages);
      setProposal(fresh.initialProposal);
      setNegotiationState('IDLE');
      setLeaderDecision('none');
      setIsVarianceModalOpen(false);
    },
    [stopVoice]
  );

  const setActiveCraftId = useCallback(
    (id: CraftId) => {
      const next = CRAFT_PROFILES.find((c) => c.id === id) ?? CRAFT_PROFILES[0];
      setActiveCraftIdState(id);
      resetForCraft(next);
    },
    [resetForCraft]
  );

  const resetWorkspace = useCallback(() => {
    resetForCraft(activeCraft);
  }, [activeCraft, resetForCraft]);

  // 1. SHG Member Sandbox Action
  const sendMemberMessage = useCallback(
    (text: string, isBatchSubmit = false) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const ts = timeNow();

      void sutraApi.notifyMemberInbound({
        craftId: activeCraft.id,
        senderPhone: activeCraft.personas.member.phone,
        text: trimmed,
        messageType: isBatchSubmit ? 'batch_submit' : 'text',
      });

      const outgoing: WhatsAppMessage = {
        id: `m-${Date.now()}`,
        direction: 'outgoing',
        senderLabel: activeCraft.personas.member.name,
        timestamp: ts,
        kind: isBatchSubmit ? 'media-capture' : 'text',
        imageUrl: isBatchSubmit ? activeCraft.workshopImageUrl : undefined,
        caption: isBatchSubmit ? trimmed : undefined,
        text: trimmed,
      };

      const botAck: WhatsAppMessage = {
        id: `m-ack-${Date.now() + 1}`,
        direction: 'incoming',
        senderLabel: 'SUTRA Guild Bot',
        timestamp: ts,
        kind: 'text',
        actionTag: isBatchSubmit ? 'Logged to SHG' : 'Synced',
        text: isBatchSubmit
          ? `Batch logged and shared with SHG Leader ${activeCraft.personas.leader.name}. Floor protected at ₹${pricingComputed.floor.toLocaleString('en-IN')}.`
          : `Update received and synced with SHG Leader ${activeCraft.personas.leader.name}.`,
      };

      setMemberMessages((prev) => [...prev, outgoing, botAck]);

      setLeaderMessages((prev) => [
        ...prev,
        {
          id: `l-sync-${Date.now() + 2}`,
          direction: 'incoming',
          senderLabel: activeCraft.personas.member.name,
          timestamp: ts,
          kind: 'text',
          actionTag: isBatchSubmit ? 'New Member Lot' : 'Member Update',
          text: `${activeCraft.personas.member.name}: "${trimmed}"`,
        },
      ]);

      if (isBatchSubmit) {
        setDealerMessages((prev) => [
          ...prev,
          {
            id: `d-stock-${Date.now() + 3}`,
            direction: 'system',
            senderLabel: 'SUTRA',
            timestamp: ts,
            text: `Live SHG Stock Update: ${activeCraft.personas.leader.location} logged a fresh verified ${activeCraft.shortName} lot (Wholesale ₹${pricingComputed.wholesale.toLocaleString('en-IN')}/${activeCraft.unitLabel}).`,
          },
        ]);
      }
    },
    [activeCraft, pricingComputed.floor, pricingComputed.wholesale]
  );

  // 2. SHG Leader Sandbox Action
  const sendLeaderMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const ts = timeNow();

      setLeaderMessages((prev) => [
        ...prev,
        {
          id: `l-${Date.now()}`,
          direction: 'outgoing',
          senderLabel: activeCraft.personas.leader.name,
          timestamp: ts,
          kind: 'text',
          text: trimmed,
        },
      ]);

      setMemberMessages((prev) => [
        ...prev,
        {
          id: `m-from-l-${Date.now() + 1}`,
          direction: 'incoming',
          senderLabel: `SHG Leader · ${activeCraft.personas.leader.name}`,
          timestamp: ts,
          kind: 'text',
          text: trimmed,
        },
      ]);

      if (/quality|dealer|booking|dispatch|ready|stock/i.test(trimmed)) {
        setDealerMessages((prev) => [
          ...prev,
          {
            id: `d-from-l-${Date.now() + 2}`,
            direction: 'system',
            senderLabel: 'SUTRA',
            timestamp: ts,
            text: `SHG Leader ${activeCraft.personas.leader.name}: "${trimmed}"`,
          },
        ]);
      }
    },
    [activeCraft]
  );

  // 3. Dealer Sandbox Action
  const sendDealerMessage = useCallback(
    (text: string, preset?: 'lowball' | 'realistic' | 'custom-dye') => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const ts = timeNow();

      const dealerMsg: WhatsAppMessage = {
        id: `d-${Date.now()}`,
        direction: 'outgoing',
        senderLabel: activeCraft.personas.dealer.name,
        timestamp: ts,
        kind: 'text',
        text: trimmed,
      };

      setDealerMessages((prev) => [...prev, dealerMsg]);

      void sutraApi
        .evaluateDealerNegotiation({
          craft: activeCraft,
          text: trimmed,
          floor: pricingComputed.floor,
          wholesale: pricingComputed.wholesale,
          currentProposal: proposal,
          preset,
        })
        .then((evaluated) => {
          setProposal(evaluated.proposal);
          setNegotiationState(evaluated.nextState);
          setLeaderDecision('none');

          setDealerMessages((prev) => [
            ...prev,
            {
              id: `d-bot-${Date.now() + 1}`,
              direction: 'incoming',
              senderLabel: 'SUTRA Wholesale Agent',
              timestamp: timeNow(),
              kind: 'dealer-quote',
              actionTag: evaluated.actionTag,
              text: evaluated.replyText,
              canDispatchToLeader: true,
            },
          ]);

          // Sync live shielded status into SHG Leader sandbox immediately
          const leaderAlertText =
            evaluated.nextState === 'LOWBALL_BLOCKED'
              ? `Shielded below-floor offer from ${activeCraft.personas.dealer.name}. Member chat protected; countered at ₹${evaluated.proposal.unitPrice.toLocaleString('en-IN')}/${activeCraft.unitLabel}.`
              : evaluated.nextState === 'SWARM_QUOTED'
              ? `Live quote drafted for ${activeCraft.personas.dealer.name}: ${evaluated.proposal.quantity} ${activeCraft.unitLabel}s @ ₹${evaluated.proposal.unitPrice.toLocaleString('en-IN')} (${evaluated.proposal.clusterSplit.length} SHG homes). Waiting for dealer to dispatch terms.`
              : `${activeCraft.personas.dealer.name} asked about custom dye/handmade variance. Agent shared GI tolerance policy.`;

          setLeaderMessages((prev) => [
            ...prev,
            {
              id: `l-live-${Date.now() + 2}`,
              direction: 'system',
              senderLabel: 'SUTRA',
              timestamp: timeNow(),
              text: leaderAlertText,
            },
          ]);
        });
    },
    [activeCraft, pricingComputed.floor, pricingComputed.wholesale, proposal]
  );

  const pushApprovalCardToLeader = useCallback(
    (targetProposal: OrderProposal, craft: CraftProfile) => {
      const ts = timeNow();
      setNegotiationState('AWAITING_LEADER_APPROVAL');
      setLeaderDecision('pending');

      setDealerMessages((prev) => [
        ...prev,
        {
          id: `d-sys-${Date.now()}`,
          direction: 'system',
          senderLabel: 'SUTRA',
          timestamp: ts,
          text: `Proposal dispatched to SHG Leader ${craft.personas.leader.name} (${targetProposal.quantity} pcs @ ₹${targetProposal.unitPrice.toLocaleString('en-IN')}, ${targetProposal.advancePercent}% UPI Escrow).`,
        },
      ]);

      setLeaderMessages((prev) => [
        ...prev,
        {
          id: `l-app-${Date.now() + 1}`,
          direction: 'incoming',
          senderLabel: 'SUTRA Order Desk',
          timestamp: ts,
          kind: 'approval-request',
          actionTag: 'Approval Required',
          text: `Dealer ${craft.personas.dealer.name} proposed ${targetProposal.quantity} ${craft.unitLabel}s @ ₹${targetProposal.unitPrice.toLocaleString('en-IN')}/unit.`,
        },
      ]);

      setMemberMessages((prev) => [
        ...prev,
        {
          id: `m-pending-${Date.now() + 2}`,
          direction: 'system',
          senderLabel: 'SUTRA',
          timestamp: ts,
          text: `SHG Leader ${craft.personas.leader.name} is reviewing a verified ${targetProposal.quantity}-unit wholesale proposal @ ₹${targetProposal.unitPrice.toLocaleString('en-IN')}/${craft.unitLabel}.`,
        },
      ]);
    },
    []
  );

  const dispatchTermsToLeader = useCallback(() => {
    if (!proposal.varianceAccepted) {
      setIsVarianceModalOpen(true);
      return;
    }
    pushApprovalCardToLeader(proposal, activeCraft);
  }, [proposal, activeCraft, pushApprovalCardToLeader]);

  const confirmVarianceAndDispatch = useCallback(() => {
    const signedProposal: OrderProposal = { ...proposal, varianceAccepted: true };
    setProposal(signedProposal);
    setIsVarianceModalOpen(false);
    pushApprovalCardToLeader(signedProposal, activeCraft);
  }, [proposal, activeCraft, pushApprovalCardToLeader]);

  const approveOrderAsLeader = useCallback(() => {
    const ts = timeNow();
    setLeaderDecision('approved');
    setNegotiationState('CONTRACT_LOCKED');

    void sutraApi.submitLeaderDecision({
      craftId: activeCraft.id,
      decision: 'APPROVE',
      unitPrice: proposal.unitPrice,
      quantity: proposal.quantity,
    });

    const primaryAlloc = proposal.clusterSplit[0];

    setLeaderMessages((prev) => [
      ...prev,
      {
        id: `l-ok-${Date.now()}`,
        direction: 'outgoing',
        senderLabel: activeCraft.personas.leader.name,
        timestamp: ts,
        kind: 'escrow-dispatch',
        actionTag: 'Order Approved & Escrow Released',
        text: `Approved ${proposal.quantity} ${activeCraft.unitLabel}s. UPI Escrow advance ₹${proposal.advanceAmount.toLocaleString('en-IN')} unlocked across ${proposal.clusterSplit.length} SHG households.`,
      },
    ]);

    setMemberMessages((prev) => [
      ...prev,
      {
        id: `m-alloc-${Date.now() + 1}`,
        direction: 'incoming',
        senderLabel: `SHG Leader · ${activeCraft.personas.leader.name}`,
        timestamp: ts,
        kind: 'escrow-dispatch',
        actionTag: 'Production Assigned',
        text: `Order confirmed! Your household allocation: ${primaryAlloc?.units ?? proposal.quantity} ${activeCraft.unitLabel}s (${primaryAlloc?.makerQrId ?? 'SUTRA-01'}). Raw-material UPI advance credited.`,
      },
    ]);

    setDealerMessages((prev) => [
      ...prev,
      {
        id: `d-locked-${Date.now() + 2}`,
        direction: 'incoming',
        senderLabel: 'SUTRA Wholesale Agent',
        timestamp: ts,
        kind: 'escrow-dispatch',
        actionTag: 'Contract Locked',
        text: `SHG Leader ${activeCraft.personas.leader.name} approved your order! ${proposal.quantity} ${activeCraft.unitLabel}s scheduled for ${proposal.deadlineDays}-day dispatch via unified IndiaPost/ONDC pickup.`,
      },
    ]);
  }, [activeCraft, proposal]);

  const counterOrderAsLeader = useCallback(() => {
    const ts = timeNow();
    const bumpedRate = Math.round(proposal.unitPrice * 1.06);
    const newTotal = bumpedRate * proposal.quantity;
    const newAdvance = Math.round(newTotal * (proposal.advancePercent / 100));
    const updatedSplit = computeClusterSplit(activeCraft, proposal.quantity, bumpedRate);

    const updatedProposal: OrderProposal = {
      ...proposal,
      unitPrice: bumpedRate,
      totalValue: newTotal,
      advanceAmount: newAdvance,
      clusterSplit: updatedSplit,
    };

    setProposal(updatedProposal);
    setLeaderDecision('countered');
    setNegotiationState('SWARM_QUOTED');

    void sutraApi.submitLeaderDecision({
      craftId: activeCraft.id,
      decision: 'COUNTER',
      unitPrice: bumpedRate,
      quantity: proposal.quantity,
    });

    setLeaderMessages((prev) => [
      ...prev,
      {
        id: `l-cnt-${Date.now()}`,
        direction: 'outgoing',
        senderLabel: activeCraft.personas.leader.name,
        timestamp: ts,
        kind: 'text',
        actionTag: 'Counter Sent',
        text: `Requested updated wholesale rate of ₹${bumpedRate.toLocaleString('en-IN')}/${activeCraft.unitLabel} due to current yarn/material costs.`,
      },
    ]);

    setDealerMessages((prev) => [
      ...prev,
      {
        id: `d-cnt-${Date.now() + 1}`,
        direction: 'incoming',
        senderLabel: 'SUTRA Wholesale Agent',
        timestamp: ts,
        kind: 'dealer-quote',
        actionTag: 'SHG Leader Counter-Offer',
        canDispatchToLeader: true,
        text: `SHG Leader ${activeCraft.personas.leader.name} proposed ₹${bumpedRate.toLocaleString('en-IN')}/${activeCraft.unitLabel} (Total ₹${newTotal.toLocaleString('en-IN')}, Advance ₹${newAdvance.toLocaleString('en-IN')}). Click below to resend acceptance.`,
      },
    ]);

    setMemberMessages((prev) => [
      ...prev,
      {
        id: `m-cnt-${Date.now() + 2}`,
        direction: 'system',
        senderLabel: 'SUTRA',
        timestamp: ts,
        text: `SHG Leader ${activeCraft.personas.leader.name} countered dealer offer to ₹${bumpedRate.toLocaleString('en-IN')}/${activeCraft.unitLabel} to protect material margins.`,
      },
    ]);
  }, [activeCraft, proposal]);

  const generateOndcListing = useCallback(() => {
    setOndcListingGenerated(true);
    setOndcFloorProtectedNotice(false);
    void sutraApi.generateOndcCatalog({
      itemId: 'SHG-BAG-001',
      fairPriceFloorInr: bagFairPriceFloor,
    });
  }, [bagFairPriceFloor]);

  const setOndcListingPrice = useCallback(
    (price: number) => {
      if (price < bagFairPriceFloor) {
        setOndcListingPriceState(bagFairPriceFloor);
        setOndcFloorProtectedNotice(true);
      } else {
        setOndcListingPriceState(Math.round(price));
        setOndcFloorProtectedNotice(false);
      }
    },
    [bagFairPriceFloor]
  );

  const simulateOndcBulkOrder = useCallback(
    (quantity: number) => {
      const unitPrice = Math.max(ondcListingPrice, bagFairPriceFloor);
      const cap = evaluateCapacityAndSwarm({
        shgWomenCount: 15,
        weeklyCapacityPerWoman: 12,
        committedUnits: ondcCommittedUnits,
        incomingOrderQty: quantity,
      });

      const orderId = `ONDC-${Math.floor(1000 + Math.random() * 9000)}`;
      const totalInr = quantity * unitPrice;
      const advPct = activeCraft.swarm.advanceRequiredPercent;
      const advAmount = Math.round(totalInr * (advPct / 100));

      setOndcListingGenerated(true);
      setOndcCommittedUnits(cap.totalUnitsRequired);

      const receipt: OndcOrderReceipt = {
        orderId,
        itemName: 'Handwoven SHG Cotton-Jute Tote Bag',
        quantity,
        unitPriceInr: unitPrice,
        totalInr,
        routingMode: cap.routingMode,
        shgsRequired: cap.shgsRequired,
        womenEngaged: cap.womenEngaged,
        autoPaused: cap.listingAutoPaused,
      };
      setOndcLastOrder(receipt);

      void sutraApi.createOndcOrderIntake({
        itemId: 'SHG-BAG-001',
        quantity,
        lockedUnitPrice: unitPrice,
        triggerClusterSwarm: cap.routingMode === 'CLUSTER_SWARM',
      });

      // Push live ONDC order straight into SakhiFlow WhatsApp Sandboxes & Cluster Swarm
      const ts = timeNow();
      const split = computeClusterSplit(activeCraft, quantity, unitPrice);
      const updatedProposal: OrderProposal = {
        unitPrice,
        quantity,
        deadlineDays: 14,
        advancePercent: advPct,
        advanceAmount: advAmount,
        totalValue: totalInr,
        clusterSplit: split,
        varianceAccepted: true,
        dealerNote: `${orderId} · Incoming ONDC ${quantity}-bag order`,
      };

      setProposal(updatedProposal);
      setNegotiationState('AWAITING_LEADER_APPROVAL');
      setLeaderDecision('pending');

      setDealerMessages((prev) => [
        ...prev,
        {
          id: `d-ondc-${Date.now()}`,
          direction: 'outgoing',
          senderLabel: 'ONDC Buyer App (eSaras B2B)',
          timestamp: ts,
          kind: 'text',
          actionTag: `ONDC Order ${orderId}`,
          text: `Placed ONDC order for ${quantity} Handwoven SHG Tote Bags @ ₹${unitPrice}/bag (Total ₹${totalInr.toLocaleString('en-IN')}).`,
        },
        {
          id: `d-ondc-ack-${Date.now() + 1}`,
          direction: 'incoming',
          senderLabel: 'SakhiFlow ONDC Bridge',
          timestamp: ts,
          kind: 'text',
          actionTag:
            cap.routingMode === 'CLUSTER_SWARM'
              ? `Cluster Swarm (${cap.shgsRequired} SHGs)`
              : 'Single SHG Allocated',
          text: `FairPrice floor ₹${bagFairPriceFloor} verified. Routed to ${cap.shgsRequired} SHG(s) (${cap.womenEngaged} women). ${
            cap.listingAutoPaused ? 'ONDC stock auto-paused at 100% workload.' : ''
          } Awaiting SHG Leader approval.`,
        },
      ]);

      setLeaderMessages((prev) => [
        ...prev,
        {
          id: `l-ondc-${Date.now() + 2}`,
          direction: 'incoming',
          senderLabel: 'SakhiFlow ONDC Bridge',
          timestamp: ts,
          kind: 'approval-request',
          actionTag: `ONDC Bulk Order · ${orderId}`,
          text: `Incoming ONDC order: ${quantity} bags @ ₹${unitPrice}/bag (${
            cap.routingMode === 'CLUSTER_SWARM'
              ? `Cluster Swarm across ${cap.shgsRequired} SHGs`
              : 'Single SHG Engine 2 Allocation'
          }).`,
        },
      ]);

      setMemberMessages((prev) => [
        ...prev,
        {
          id: `m-ondc-${Date.now() + 3}`,
          direction: 'system',
          senderLabel: 'SakhiFlow ONDC Bridge',
          timestamp: ts,
          text: `Incoming ONDC ${orderId}: ${quantity} bags @ ₹${unitPrice}/bag (${
            cap.routingMode === 'CLUSTER_SWARM'
              ? `Cluster Swarm across ${cap.shgsRequired} SHGs`
              : 'Single SHG lot'
          }). Awaiting SHG Leader approval.`,
        },
      ]);
    },
    [ondcListingPrice, bagFairPriceFloor, ondcCommittedUnits, activeCraft]
  );

  const resetOndcBridge = useCallback(() => {
    setOndcCommittedUnits(108);
    setOndcLastOrder(null);
    setOndcListingPriceState(bagFairPriceFloor);
    setOndcFloorProtectedNotice(false);
  }, [bagFairPriceFloor]);

  const value: SutraContextValue = {
    page,
    setPage,
    crafts: CRAFT_PROFILES,
    activeCraftId,
    activeCraft,
    setActiveCraftId,
    memberMessages,
    leaderMessages,
    dealerMessages,
    sendMemberMessage,
    sendLeaderMessage,
    sendDealerMessage,
    negotiationState,
    leaderDecision,
    proposal,
    dispatchTermsToLeader,
    approveOrderAsLeader,
    counterOrderAsLeader,
    ondcListingGenerated,
    generateOndcListing,
    ondcListingPrice,
    setOndcListingPrice,
    ondcFloorProtectedNotice,
    ondcCommittedUnits,
    setOndcCommittedUnits,
    ondcLastOrder,
    simulateOndcBulkOrder,
    resetOndcBridge,
    isVarianceModalOpen,
    setIsVarianceModalOpen,
    confirmVarianceAndDispatch,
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
    computedFloor: pricingComputed.floor,
    computedWholesale: pricingComputed.wholesale,
    computedRetail: pricingComputed.retail,
    masterLaborTotal: pricingComputed.masterLaborTotal,
    isPlayingVoice,
    activeVoiceId,
    toggleVoiceNote,
    resetWorkspace,
  };

  return <SutraContext.Provider value={value}>{children}</SutraContext.Provider>;
};

export function useSutra(): SutraContextValue {
  const ctx = useContext(SutraContext);
  if (!ctx) {
    throw new Error('useSutra must be used within SutraProvider');
  }
  return ctx;
}
