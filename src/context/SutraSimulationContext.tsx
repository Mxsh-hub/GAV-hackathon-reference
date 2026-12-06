import React, { createContext, useContext, useState, useMemo, useRef, useCallback } from 'react';
import {
  AgentTab,
  ChatMessage,
  ClusterAllocation,
  CraftId,
  CraftProfile,
  NegotiationState,
  PhoneChannel,
  PhonePersona,
  ProposedTerms,
  TelemetryEvent,
  ViewMode,
  VisionStep,
} from '../types/sutra';
import { CRAFT_PROFILES } from '../data/crafts';
import { playArtisanSpeech, SpeechPlaybackHandle } from '../utils/audioPlayer';

interface SutraSimulationContextValue {
  crafts: CraftProfile[];
  activeCraftId: CraftId;
  activeCraft: CraftProfile;
  setActiveCraftId: (id: CraftId) => void;

  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;

  phonePersona: PhonePersona;
  setPhonePersona: (persona: PhonePersona) => void;
  phoneChannel: PhoneChannel;
  setPhoneChannel: (channel: PhoneChannel) => void;

  activeAgentTab: AgentTab;
  setActiveAgentTab: (tab: AgentTab) => void;

  visionStep: VisionStep;
  setVisionStep: (step: VisionStep) => void;
  comparePosition: number;
  setComparePosition: (val: number) => void;

  // Pricing Oracle sliders & state
  rawMaterialCost: number;
  setRawMaterialCost: (v: number) => void;
  masterDays: number;
  setMasterDays: (v: number) => void;
  dailyFairWage: number;
  setDailyFairWage: (v: number) => void;
  includeHiddenLabor: boolean;
  setIncludeHiddenLabor: (v: boolean) => void;
  computedFloor: number;
  computedWholesale: number;
  computedRetail: number;

  // Voice playback state
  isPlayingVoice: boolean;
  activeVoiceSource: string | null;
  togglePlayVoice: (sourceId: string, textOverride?: string) => void;

  // Negotiator & B2B Chat
  negotiationState: NegotiationState;
  chatMessages: ChatMessage[];
  proposedTerms: ProposedTerms;
  sendBuyerMessage: (text: string, preset?: 'lowball' | 'realistic' | 'custom-dye') => void;
  sendTermsToArtisan: () => void;

  // Human-in-the-Loop Artisan Approval
  artisanDecision: 'none' | 'pending' | 'approved' | 'counter_requested';
  approveOrder: () => void;
  requestTermChange: (counterUnitPrice?: number) => void;

  // Handmade Variance Clause
  isVarianceModalOpen: boolean;
  setIsVarianceModalOpen: (open: boolean) => void;
  acceptHandmadeVariance: () => void;

  // Telemetry log
  telemetryLogs: TelemetryEvent[];
  addTelemetry: (
    agent: TelemetryEvent['agent'],
    message: string,
    status: TelemetryEvent['status']
  ) => void;

  // Reset simulation for current craft
  resetSimulation: () => void;
}

const SutraSimulationContext = createContext<SutraSimulationContextValue | undefined>(undefined);

function formatNow(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function buildClusterSplit(craft: CraftProfile, qty: number): ClusterAllocation[] {
  const primaryCap = craft.capacityAndSwarm.singleLoomWeeklyCapacity;
  const peers = craft.capacityAndSwarm.clusterPeers;

  if (qty <= primaryCap * 2) {
    return [
      {
        householdName: `${craft.household.masterArtisan.name} (Primary)`,
        distance: 'Origin Loom',
        units: qty,
        makerQrId: `SUTRA-${craft.id.slice(0, 3).toUpperCase()}-001`,
        payoutShare: Math.round(qty * craft.pricingOracle.recommendedWholesale * (craft.makerProceedsShare / 100)),
        isPrimary: true,
      },
    ];
  }

  const households = [
    { name: `${craft.household.masterArtisan.name} (Primary)`, distance: 'Origin Node', isPrimary: true },
    ...peers.map((p) => ({ name: p.name, distance: p.distance, isPrimary: false })),
  ];

  const baseEach = Math.floor(qty / households.length);
  let remainder = qty % households.length;

  return households.map((h, idx) => {
    const units = baseEach + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return {
      householdName: h.name,
      distance: h.distance,
      units,
      makerQrId: `SUTRA-${craft.id.slice(0, 3).toUpperCase()}-0${idx + 1}`,
      payoutShare: Math.round((units / qty) * 100),
      isPrimary: h.isPrimary,
    };
  });
}

function createInitialStateForCraft(craft: CraftProfile) {
  const qty = craft.defaultOrderQty;
  const unitPrice = craft.pricingOracle.recommendedWholesale;
  const totalValue = qty * unitPrice;
  const advancePercent = craft.capacityAndSwarm.advanceRequiredPercent;
  const advanceAmount = Math.round(totalValue * (advancePercent / 100));

  const initialChat: ChatMessage[] = [
    {
      id: 'init-agent-1',
      sender: 'agent',
      timestamp: formatNow(),
      tag: 'SHIELDED NEGOTIATOR READY',
      text: `Namaste. I represent Master Artisan ${craft.household.masterArtisan.name} (${craft.clusterLocation}). This ${craft.craftName} is ${craft.giTag} certified. Wholesale benchmark is ₹${unitPrice.toLocaleString('en-IN')}/${craft.unitLabel} with ${advancePercent}% material advance escrow. How many units and what delivery window does your boutique require?`,
    },
  ];

  const initialLogs: TelemetryEvent[] = [
    {
      id: 'log-1',
      timestamp: formatNow(),
      agent: 'Vision',
      message: `OpenCV locked ${craft.visionCalibration.referenceObject} at ${craft.visionCalibration.scaleFactor}; SAM-2 pixel alteration: 0.0%.`,
      status: 'verified',
    },
    {
      id: 'log-2',
      timestamp: formatNow(),
      agent: 'Oracle',
      message: `Walk-away floor locked at ₹${craft.pricingOracle.walkAwayFloor.toLocaleString('en-IN')} (hidden household labor ₹${craft.pricingOracle.costBreakdown.hiddenHouseholdLabor} included).`,
      status: 'guardrail',
    },
    {
      id: 'log-3',
      timestamp: formatNow(),
      agent: 'Negotiator',
      message: `Shielded state machine initialized for ${craft.household.masterArtisan.name}. Awaiting B2B buyer offer.`,
      status: 'action',
    },
  ];

  return {
    initialChat,
    initialLogs,
    initialTerms: {
      unitPrice,
      quantity: qty,
      deadlineDays: 14,
      advancePercent,
      advanceAmount,
      totalValue,
      clusterSplit: buildClusterSplit(craft, qty),
      buyerNote: 'Standard GI-certified bulk lot',
      handmadeVarianceAccepted: false,
    } as ProposedTerms,
  };
}

export const SutraSimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeCraftId, setActiveCraftIdState] = useState<CraftId>('pochampally-ikat');
  const [viewMode, setViewMode] = useState<ViewMode>('studio');
  const [phonePersona, setPhonePersona] = useState<PhonePersona>('master');
  const [phoneChannel, setPhoneChannel] = useState<PhoneChannel>('whatsapp');
  const [activeAgentTab, setActiveAgentTab] = useState<AgentTab>('vision');
  const [visionStep, setVisionStepState] = useState<VisionStep>('opencv');
  const [comparePosition, setComparePosition] = useState<number>(62);

  const activeCraft = useMemo(
    () => CRAFT_PROFILES.find((c) => c.id === activeCraftId) ?? CRAFT_PROFILES[0],
    [activeCraftId]
  );

  // Pricing Oracle interactive state
  const [rawMaterialCost, setRawMaterialCost] = useState<number>(
    activeCraft.pricingOracle.costBreakdown.rawMaterial
  );
  const [masterDays, setMasterDays] = useState<number>(
    activeCraft.pricingOracle.costBreakdown.defaultMasterDays
  );
  const [dailyFairWage, setDailyFairWage] = useState<number>(
    activeCraft.pricingOracle.costBreakdown.defaultDailyWage
  );
  const [includeHiddenLabor, setIncludeHiddenLabor] = useState<boolean>(true);

  const hiddenLaborCost = includeHiddenLabor
    ? activeCraft.pricingOracle.costBreakdown.hiddenHouseholdLabor
    : 0;

  const computedFloor = Math.round(rawMaterialCost + masterDays * dailyFairWage + hiddenLaborCost);
  const computedWholesale = Math.round(
    computedFloor + (activeCraft.pricingOracle.recommendedWholesale - activeCraft.pricingOracle.walkAwayFloor)
  );
  const computedRetail = Math.round(
    computedWholesale *
      (activeCraft.pricingOracle.recommendedRetail / activeCraft.pricingOracle.recommendedWholesale)
  );

  // Negotiator, Chat & Approval state
  const initBundle = useMemo(() => createInitialStateForCraft(activeCraft), [activeCraft]);
  const [negotiationState, setNegotiationState] = useState<NegotiationState>('IDLE');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initBundle.initialChat);
  const [proposedTerms, setProposedTerms] = useState<ProposedTerms>(initBundle.initialTerms);
  const [artisanDecision, setArtisanDecision] = useState<
    'none' | 'pending' | 'approved' | 'counter_requested'
  >('none');
  const [isVarianceModalOpen, setIsVarianceModalOpen] = useState<boolean>(false);
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryEvent[]>(initBundle.initialLogs);

  // Audio playback
  const [isPlayingVoice, setIsPlayingVoice] = useState<boolean>(false);
  const [activeVoiceSource, setActiveVoiceSource] = useState<string | null>(null);
  const speechHandleRef = useRef<SpeechPlaybackHandle | null>(null);

  const addTelemetry = useCallback(
    (
      agent: TelemetryEvent['agent'],
      message: string,
      status: TelemetryEvent['status']
    ) => {
      setTelemetryLogs((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: formatNow(),
          agent,
          message,
          status,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const stopAudio = useCallback(() => {
    if (speechHandleRef.current) {
      speechHandleRef.current.stop();
      speechHandleRef.current = null;
    }
    setIsPlayingVoice(false);
    setActiveVoiceSource(null);
  }, []);

  const togglePlayVoice = useCallback(
    (sourceId: string, textOverride?: string) => {
      if (isPlayingVoice && activeVoiceSource === sourceId) {
        stopAudio();
        return;
      }
      stopAudio();
      setIsPlayingVoice(true);
      setActiveVoiceSource(sourceId);
      const textToSpeak = textOverride ?? activeCraft.voiceTranscript.englishTranslation;
      const lang = textOverride ? 'en-IN' : activeCraft.voiceTranscript.speechLang;

      addTelemetry(
        'Vision',
        `Bhashini ASR/TTS streaming ${activeCraft.household.masterArtisan.language} provenance clip (${sourceId}).`,
        'verified'
      );

      speechHandleRef.current = playArtisanSpeech(textToSpeak, lang, () => {
        setIsPlayingVoice(false);
        setActiveVoiceSource(null);
      });
    },
    [isPlayingVoice, activeVoiceSource, stopAudio, activeCraft, addTelemetry]
  );

  const setVisionStep = useCallback(
    (step: VisionStep) => {
      setVisionStepState(step);
      if (step === 'raw') setComparePosition(15);
      if (step === 'opencv') setComparePosition(58);
      if (step === 'sam2') setComparePosition(100);
      addTelemetry(
        'Vision',
        step === 'raw'
          ? 'Viewing raw warm-lit workshop frame with ₹100 reference note.'
          : step === 'opencv'
          ? `OpenCV detected ₹100 note (${activeCraft.visionCalibration.scaleFactor}); applied ${activeCraft.visionCalibration.whiteBalanceShift}.`
          : 'SAM-2 background isolation active — 0.0% generative modification to craft pixels.',
        'verified'
      );
    },
    [activeCraft, addTelemetry]
  );

  const resetForCraft = useCallback(
    (craft: CraftProfile) => {
      stopAudio();
      const fresh = createInitialStateForCraft(craft);
      setRawMaterialCost(craft.pricingOracle.costBreakdown.rawMaterial);
      setMasterDays(craft.pricingOracle.costBreakdown.defaultMasterDays);
      setDailyFairWage(craft.pricingOracle.costBreakdown.defaultDailyWage);
      setIncludeHiddenLabor(true);
      setNegotiationState('IDLE');
      setChatMessages(fresh.initialChat);
      setProposedTerms(fresh.initialTerms);
      setArtisanDecision('none');
      setIsVarianceModalOpen(false);
      setTelemetryLogs(fresh.initialLogs);
      setVisionStepState('opencv');
      setComparePosition(62);
    },
    [stopAudio]
  );

  const setActiveCraftId = useCallback(
    (id: CraftId) => {
      const nextCraft = CRAFT_PROFILES.find((c) => c.id === id) ?? CRAFT_PROFILES[0];
      setActiveCraftIdState(id);
      resetForCraft(nextCraft);
    },
    [resetForCraft]
  );

  const resetSimulation = useCallback(() => {
    resetForCraft(activeCraft);
  }, [activeCraft, resetForCraft]);

  const sendBuyerMessage = useCallback(
    (text: string, preset?: 'lowball' | 'realistic' | 'custom-dye') => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const buyerMsg: ChatMessage = {
        id: `msg-b-${Date.now()}`,
        sender: 'buyer',
        timestamp: formatNow(),
        text: trimmed,
      };

      const floor = computedFloor;
      const wholesale = computedWholesale;
      const compMin = Math.min(...activeCraft.pricingOracle.marketComps.map((m) => m.price));
      const compMax = Math.max(...activeCraft.pricingOracle.marketComps.map((m) => m.price));
      const advPct = activeCraft.capacityAndSwarm.advanceRequiredPercent;
      const singleCap = activeCraft.capacityAndSwarm.singleLoomWeeklyCapacity;

      // Parse user input if custom
      const qtyMatch = trimmed.match(/(\d+)\s*(units?|pcs|pieces?|sets?|dupatta|urlis?)/i);
      const priceMatch = trimmed.match(/(?:₹|rs\.?|inr)\s*([\d,]+)/i);
      const daysMatch = trimmed.match(/(\d+)\s*days?/i);

      const parsedQty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : activeCraft.defaultOrderQty;
      const parsedDays = daysMatch ? Math.max(7, parseInt(daysMatch[1], 10)) : 14;
      const parsedOffer = priceMatch ? parseInt(priceMatch[1].replace(/,/g, ''), 10) : null;

      let agentResponseText = '';
      let nextState: NegotiationState = 'CLUSTER_SWARM_CALCULATING';
      let nextTag = 'CLUSTER SWARM TERMS PREPARED';
      let nextUnitPrice = wholesale;
      let nextQty = parsedQty;
      let nextDays = parsedDays;
      let canSend = true;

      const isLowball =
        preset === 'lowball' ||
        (parsedOffer !== null && parsedOffer < floor) ||
        /no advance|without advance|zero advance/i.test(trimmed);

      if (preset === 'custom-dye' || /custom dye|variation|defect|uniform|consistent/i.test(trimmed)) {
        nextState = 'CLUSTER_SWARM_CALCULATING';
        nextTag = 'PROVENANCE & VARIANCE GUARDRAIL';
        canSend = true;
        nextUnitPrice = wholesale;
        nextQty = proposedTerms.quantity;
        nextDays = proposedTerms.deadlineDays;

        agentResponseText = `Natural ${activeCraft.category.toLowerCase()} uses authentic hand-worked techniques (${activeCraft.visionCalibration.provenanceTerms[0].dialectTerm}). Minor organic variations of 3–5% in motif tension or natural pigment tone are proof of GI certification (${activeCraft.giTag}), not defects. Custom natural dye batches require a ${advPct}% upfront material escrow and a ${Math.max(14, nextDays)} day lead time under the Handmade Variance Clause. Ready to dispatch ${nextQty} units at ₹${nextUnitPrice.toLocaleString('en-IN')}/unit.`;

        addTelemetry(
          'Negotiator',
          `Invoked Handmade Variance Clause & GI provenance defense for custom inquiry.`,
          'guardrail'
        );
      } else if (isLowball) {
        nextState = 'COUNTERING_LOWBALL';
        nextTag = 'LOWBALL & ZERO-ADVANCE BLOCKED';
        if (preset === 'lowball') {
          nextQty = activeCraft.defaultOrderQty;
          nextDays = 10;
        }
        const totalVal = nextQty * wholesale;
        const advAmt = Math.round(totalVal * (advPct / 100));
        const clusterCount = activeCraft.capacityAndSwarm.clusterPeers.length + 1;
        const singleCapacityWindow = Math.max(1, Math.round((singleCap * nextDays) / 7));

        const compNames = activeCraft.pricingOracle.marketComps
          .slice(0, 2)
          .map((c) => c.platform)
          .join(' and ');

        agentResponseText = `I represent Master Artisan ${activeCraft.household.masterArtisan.name}. Comparable ${activeCraft.giTag} pieces trade at ₹${compMin.toLocaleString('en-IN')}–₹${compMax.toLocaleString('en-IN')} on ${compNames}. Accounting for ${activeCraft.pricingOracle.costBreakdown.rawMaterialLabel.toLowerCase()} and household craft labor (${activeCraft.pricingOracle.costBreakdown.masterLoomLabel}), offers below the ₹${floor.toLocaleString('en-IN')} floor are rejected. The fair wholesale rate for ${nextQty} units is ₹${wholesale.toLocaleString('en-IN')}/unit. Furthermore, 1 workshop produces ${singleCap} units/week (~${singleCapacityWindow} in ${nextDays} days). To fulfill ${nextQty} units on time, our Cluster-Swarm Coordinator has pooled ${clusterCount} verified households in ${activeCraft.clusterLocation.split(',')[0]}. Mandatory terms: ₹${wholesale.toLocaleString('en-IN')}/unit with a ${advPct}% raw-material advance (₹${advAmt.toLocaleString('en-IN')}) via UPI Escrow. Shall I send this to ${activeCraft.household.masterArtisan.name.split(' ')[0]} for final approval?`;

        addTelemetry(
          'Negotiator',
          `Blocked predatory offer${parsedOffer ? ` (₹${parsedOffer})` : ''}. Enforced floor ₹${floor.toLocaleString('en-IN')} & ${advPct}% UPI advance.`,
          'alert'
        );
        addTelemetry(
          'Swarm',
          `Pooled ${clusterCount} verified households in ${activeCraft.clusterLocation.split(',')[0]} for ${nextQty}-unit capacity.`,
          'action'
        );
      } else {
        // Realistic inquiry or valid wholesale offer
        if (preset === 'realistic') {
          nextQty = activeCraft.id === 'channapatna-toys' ? 45 : 20;
          nextDays = 14;
        }
        const negotiatedRate =
          parsedOffer && parsedOffer >= floor ? Math.max(floor, parsedOffer) : wholesale;
        nextUnitPrice = negotiatedRate;
        const totalVal = nextQty * nextUnitPrice;
        const advAmt = Math.round(totalVal * (advPct / 100));
        const clusterSplit = buildClusterSplit(activeCraft, nextQty);
        nextState = 'CLUSTER_SWARM_CALCULATING';
        nextTag = 'WHOLESALE TERMS & SWARM READY';

        agentResponseText = `Verified wholesale quote for ${nextQty} ${activeCraft.unitLabel}s in ${nextDays} days: ₹${nextUnitPrice.toLocaleString('en-IN')}/unit (Total: ₹${totalVal.toLocaleString('en-IN')}). ${
          clusterSplit.length > 1
            ? `Cluster-Swarm Coordinator split this across ${clusterSplit.length} verified households in ${activeCraft.clusterLocation.split(',')[0]} into 1 unified ONDC/IndiaPost pickup.`
            : `Single household capacity confirmed (${activeCraft.household.masterArtisan.name}).`
        } Material working capital advance: ${advPct}% (₹${advAmt.toLocaleString('en-IN')}) locked in UPI Escrow, releasing ${activeCraft.makerProceedsShare}% directly to artisan households. Ready to send to ${activeCraft.household.masterArtisan.name} for WhatsApp approval.`;

        addTelemetry(
          'Swarm',
          `Allocated ${nextQty} units across ${clusterSplit.length} household(s); total ₹${totalVal.toLocaleString('en-IN')}.`,
          'action'
        );
      }

      const split = buildClusterSplit(activeCraft, nextQty);
      const totalVal = nextQty * nextUnitPrice;
      const advAmt = Math.round(totalVal * (advPct / 100));

      setProposedTerms((prev) => ({
        ...prev,
        unitPrice: nextUnitPrice,
        quantity: nextQty,
        deadlineDays: nextDays,
        advancePercent: advPct,
        advanceAmount: advAmt,
        totalValue: totalVal,
        clusterSplit: split,
        buyerNote: trimmed.slice(0, 90),
      }));

      setNegotiationState(nextState);
      setArtisanDecision('none');

      const agentMsg: ChatMessage = {
        id: `msg-a-${Date.now() + 1}`,
        sender: 'agent',
        timestamp: formatNow(),
        tag: nextTag,
        text: agentResponseText,
        canSendToArtisan: canSend,
      };

      setChatMessages((prev) => [...prev, buyerMsg, agentMsg]);
    },
    [activeCraft, computedFloor, computedWholesale, proposedTerms.quantity, proposedTerms.deadlineDays, addTelemetry]
  );

  const sendTermsToArtisan = useCallback(() => {
    if (!proposedTerms.handmadeVarianceAccepted) {
      setIsVarianceModalOpen(true);
      addTelemetry(
        'Negotiator',
        'Paused dispatch: Buyer must acknowledge Handmade Variance Clause before locking artisan approval.',
        'guardrail'
      );
      return;
    }

    setNegotiationState('AWAITING_ARTISAN_APPROVAL');
    setArtisanDecision('pending');
    setPhonePersona('master');

    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-sys-${Date.now()}`,
        sender: 'system',
        timestamp: formatNow(),
        tag: 'DISPATCHED TO ARTISAN PHONE',
        text: `Proposal sent via Bhashini voice + WhatsApp card to ${activeCraft.household.masterArtisan.name}: ${proposedTerms.quantity} units @ ₹${proposedTerms.unitPrice.toLocaleString('en-IN')}/unit (${proposedTerms.advancePercent}% advance ₹${proposedTerms.advanceAmount.toLocaleString('en-IN')}). Waiting for Master Craftsperson approval.`,
      },
    ]);

    addTelemetry(
      'Artisan HITL',
      `Dispatched ${activeCraft.household.masterArtisan.language} approval card to ${activeCraft.household.masterArtisan.name}.`,
      'action'
    );
  }, [proposedTerms, activeCraft, addTelemetry]);

  const acceptHandmadeVariance = useCallback(() => {
    setProposedTerms((prev) => ({ ...prev, handmadeVarianceAccepted: true }));
    setIsVarianceModalOpen(false);
    setNegotiationState('AWAITING_ARTISAN_APPROVAL');
    setArtisanDecision('pending');
    setPhonePersona('master');

    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-sys-${Date.now()}`,
        sender: 'system',
        timestamp: formatNow(),
        tag: 'VARIANCE CLAUSE SIGNED · SENT TO ARTISAN',
        text: `Handmade Variance Clause accepted. Dispatched binding proposal (${proposedTerms.quantity} units @ ₹${proposedTerms.unitPrice.toLocaleString('en-IN')}/unit, ₹${proposedTerms.advanceAmount.toLocaleString('en-IN')} UPI advance) to ${activeCraft.household.masterArtisan.name}.`,
      },
    ]);

    addTelemetry(
      'Negotiator',
      'Handmade Variance Clause signed by buyer. Human-in-the-loop WhatsApp approval active.',
      'verified'
    );
  }, [proposedTerms, activeCraft, addTelemetry]);

  const approveOrder = useCallback(() => {
    setArtisanDecision('approved');
    setNegotiationState('CONTRACT_LOCKED');

    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-sys-app-${Date.now()}`,
        sender: 'system',
        timestamp: formatNow(),
        tag: 'CONTRACT LOCKED BY ARTISAN',
        text: `${activeCraft.household.masterArtisan.name} approved the order! UPI Escrow of ₹${proposedTerms.advanceAmount.toLocaleString('en-IN')} (${proposedTerms.advancePercent}%) is now released to ${proposedTerms.clusterSplit.length} cluster household(s), and IndiaPost/ONDC QR labels are ready on ${activeCraft.household.digitalHandler.name}'s phone.`,
      },
    ]);

    addTelemetry(
      'Artisan HITL',
      `${activeCraft.household.masterArtisan.name} tapped [Approve Order]. Smart contract locked.`,
      'verified'
    );
    addTelemetry(
      'UPI Escrow',
      `Disbursed ₹${proposedTerms.advanceAmount.toLocaleString('en-IN')} raw-material advance & generated ${proposedTerms.clusterSplit.length} Maker QR codes.`,
      'verified'
    );
  }, [activeCraft, proposedTerms, addTelemetry]);

  const requestTermChange = useCallback(
    (counterUnitPrice?: number) => {
      const bumpedPrice =
        counterUnitPrice ?? Math.round(proposedTerms.unitPrice * 1.06);
      const newTotal = bumpedPrice * proposedTerms.quantity;
      const newAdvance = Math.round(newTotal * (proposedTerms.advancePercent / 100));

      setArtisanDecision('counter_requested');
      setNegotiationState('COUNTERING_LOWBALL');
      setProposedTerms((prev) => ({
        ...prev,
        unitPrice: bumpedPrice,
        totalValue: newTotal,
        advanceAmount: newAdvance,
      }));

      setChatMessages((prev) => [
        ...prev,
        {
          id: `msg-counter-${Date.now()}`,
          sender: 'agent',
          timestamp: formatNow(),
          tag: 'ARTISAN COUNTER-PROPOSAL',
          canSendToArtisan: true,
          text: `Master Artisan ${activeCraft.household.masterArtisan.name} reviewed the WhatsApp card and requested a term adjustment via voice note: "Raw dye/silk prices rose this week—please adjust rate to ₹${bumpedPrice.toLocaleString('en-IN')}/unit or extend delivery by +4 days." Updated total: ₹${newTotal.toLocaleString('en-IN')} (Advance: ₹${newAdvance.toLocaleString('en-IN')}).`,
        },
      ]);

      addTelemetry(
        'Artisan HITL',
        `${activeCraft.household.masterArtisan.name} requested term counter (₹${bumpedPrice.toLocaleString('en-IN')}/unit) via Bhashini voice.`,
        'alert'
      );
    },
    [activeCraft, proposedTerms, addTelemetry]
  );

  const value: SutraSimulationContextValue = {
    crafts: CRAFT_PROFILES,
    activeCraftId,
    activeCraft,
    setActiveCraftId,
    viewMode,
    setViewMode,
    phonePersona,
    setPhonePersona,
    phoneChannel,
    setPhoneChannel,
    activeAgentTab,
    setActiveAgentTab,
    visionStep,
    setVisionStep,
    comparePosition,
    setComparePosition,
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
    isPlayingVoice,
    activeVoiceSource,
    togglePlayVoice,
    negotiationState,
    chatMessages,
    proposedTerms,
    sendBuyerMessage,
    sendTermsToArtisan,
    artisanDecision,
    approveOrder,
    requestTermChange,
    isVarianceModalOpen,
    setIsVarianceModalOpen,
    acceptHandmadeVariance,
    telemetryLogs,
    addTelemetry,
    resetSimulation,
  };

  return (
    <SutraSimulationContext.Provider value={value}>
      {children}
    </SutraSimulationContext.Provider>
  );
};

export function useSutraSimulation(): SutraSimulationContextValue {
  const ctx = useContext(SutraSimulationContext);
  if (!ctx) {
    throw new Error('useSutraSimulation must be used within SutraSimulationProvider');
  }
  return ctx;
}
