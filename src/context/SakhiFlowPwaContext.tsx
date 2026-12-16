import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import day2SampleBagImg from '../assets/images/day2_sample_tote_bag_1797418802750.jpg';
import kacchaClothBillImg from '../assets/images/kaccha_cloth_bill_1797418792442.jpg';
import { ONDC_BAG_IMAGE } from '../data/crafts';
import { sutraApi } from '../services/sutraApi';
import { BackendHealthStatus, sakhiFlowApi } from '../services/sakhiFlowApi';
import { playArtisanSpeech, SpeechPlaybackHandle } from '../utils/audioPlayer';
import {
  appendChainedLedgerEntry,
  BomAuditResult,
  buildGoldenRescuePlan,
  buildLokOsVoucher,
  buildUpiDisbursementCsv,
  computeFairPriceBreakdownPaise,
  computeMemberPayoutTable,
  computeReworkSplitPaise,
  createInitialShgMembers,
  deriveQuorumStatus,
  evaluateBomVariance,
  FairPriceBreakdown,
  formatPaiseToInr,
  GOLDEN_LOWBALL_INQUIRY_TEXT,
  LedgerEntry,
  LokOsVoucher,
  MemberPayoutRow,
  ParsedInquiry,
  parseInquiryText,
  QuorumLockStatus,
  RescuePlanProposal,
  RescueStage,
  ShgMemberState,
  verifyLedgerChain,
} from '../utils/sakhiflowLogic';

export type PwaScreenId = 'quote' | 'production' | 'qa' | 'ledger';
export type SimulatorTabId = 'whatsapp' | 'ivr' | 'speakerphone';

export interface SimChatBubble {
  id: string;
  sender: string;
  role: 'buyer' | 'member' | 'ai' | 'leader';
  timestamp: string;
  text: string;
  audioText?: string;
  audioTranscript?: string;
  audioDuration?: string;
}

export interface PeerFeedEvent {
  id: string;
  timestamp: string;
  speaker: string;
  text: string;
  transcriptHi: string;
  duration: string;
  tone: 'neutral' | 'warn' | 'ok';
}

export interface ActiveDisputeState {
  memberId: string;
  memberName: string;
  contestedAmountInr: string;
  hindiAudioText: string;
  duration: string;
}

interface SakhiFlowPwaContextValue {
  // Shell & Global
  activeScreen: PwaScreenId;
  setActiveScreen: (screen: PwaScreenId) => void;
  isSimulatorOpen: boolean;
  setIsSimulatorOpen: (open: boolean) => void;
  activeSimTab: SimulatorTabId;
  setActiveSimTab: (tab: SimulatorTabId) => void;
  shgName: string;
  orderId: string;
  liveOrderId: string;
  backendConnected: boolean;
  healthInfo: BackendHealthStatus | null;
  isSyncing: boolean;
  orderLocked: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  resetDemoData: () => void;

  // Global Voice Mic + Inline Audio Player
  isListeningMic: boolean;
  lastVoiceCommand: string | null;
  lastVoiceLanguage: 'Hindi' | 'English' | 'Kannada' | null;
  triggerPushToTalkCommand: (spokenText?: string) => void;
  playingAudioId: string | null;
  toggleInlineAudio: (id: string, spokenText: string, lang?: string) => void;

  // Tab Pending Badges
  badges: Record<PwaScreenId, number>;

  // Screen 1: Quote Guard
  inquiryText: string;
  setInquiryText: (text: string) => void;
  parsedInquiry: ParsedInquiry;
  fairPriceBreakdown: FairPriceBreakdown;
  selectedOfferId: 'A' | 'B' | 'C';
  setSelectedOfferId: (id: 'A' | 'B' | 'C') => void;
  bilingualQuotePreview: string;
  loadLowballPreset: () => void;
  copyQuoteToClipboard: () => void;
  sendWhatsAppQuote: () => void;
  confirmOrderAndAllocate: () => void;

  // Screen 2: Production & Rescue
  members: ShgMemberState[];
  daysRemaining: number;
  totalBagsAssigned: number;
  totalBagsApproved: number;
  rescueStage: RescueStage;
  unassignedDeficit: number;
  rescuePlan: RescuePlanProposal | null;
  peerFeed: PeerFeedEvent[];
  shortfallModalMemberId: string | null;
  setShortfallModalMemberId: (id: string | null) => void;
  submitShortfallReport: (params: {
    memberId: string;
    deliverableBags: number;
    unusedClothMeters: number;
    reason: string;
  }) => void;
  triggerKavyaCounterOffer: () => void;
  approveRescuePlan: () => void;

  // Screen 3: Day-2 QA Gate
  goldenSampleImageUrl: string;
  day2SampleImageUrl: string;
  selectedQaMemberId: string;
  setSelectedQaMemberId: (id: string) => void;
  reworkFixerId: string;
  setReworkFixerId: (id: string) => void;
  reworkSplit: ReturnType<typeof computeReworkSplitPaise>;
  loadDay2SamplePreset: () => void;
  uploadDay2SampleFile: (file: File) => void;
  approveMemberDay2Batch: (memberId: string) => void;
  requestMemberDay2Rework: (memberId: string, fixerId: string) => void;

  // Screen 4: BOM Auditor, Ledger & Quorum
  bomBillImageUrl: string | null;
  bomAudit: BomAuditResult | null;
  leaderVoiceAttached: boolean;
  leaderVoiceTranscript: string;
  setLeaderVoiceTranscript: (txt: string) => void;
  ledgerEntries: LedgerEntry[];
  isLedgerChainValid: boolean;
  payoutRows: MemberPayoutRow[];
  quorumState: {
    status: QuorumLockStatus;
    approvedCount: number;
    disputeCount: number;
    totalCount: number;
  };
  activeDispute: ActiveDisputeState | null;
  lokOsModalOpen: boolean;
  setLokOsModalOpen: (open: boolean) => void;
  lokOsVoucher: LokOsVoucher;
  loadClothBillPreset: () => void;
  uploadBomBillFile: (file: File) => void;
  attachLeaderVarianceVoice: (customTranscript?: string) => void;
  addLinkedAdjustment: (params: {
    parentId: string;
    amountRupees: number;
    reason: string;
    voiceTranscript: string;
  }) => void;
  resolveDisputeAndRerequest: () => void;
  downloadUpiBatchCsv: () => void;
  downloadLedgerCsv: () => void;
  downloadLedgerJson: () => void;

  // Right Simulator Drawer State & Actions
  simChatBubbles: SimChatBubble[];
  sendSimWhatsappMessage: (text: string) => void;
  triggerSimQuickScenario: (
    scenario: 'buyer_lowball' | 'sunita_shortfall' | 'kavya_counter' | 'member_dispute'
  ) => void;
  triggerIvrDtmf: (memberId: string, digit: '1' | '2' | '3') => void;
  lastIvrAudioFeedback: string | null;
  recordSpeakerphoneQuorum: (presentIds: string[]) => void;
}

const SakhiFlowPwaContext = createContext<SakhiFlowPwaContextValue | undefined>(undefined);

function buildInitialLedger(): LedgerEntry[] {
  let chain: LedgerEntry[] = [];
  chain = appendChainedLedgerEntry(chain, {
    id: 'TXN-001',
    timestamp: 'Day 1 · 10:15 AM',
    type: 'INFLOW',
    title: 'Buyer 50% Escrow Advance (₹39,500 Order)',
    amountPaise: 1975000,
    voiceNoteTranscript: 'Order ORD-2026-500 locked via FairPrice Guard @ ₹79/bag.',
    voiceDuration: '0:07',
  });
  chain = appendChainedLedgerEntry(chain, {
    id: 'TXN-002',
    timestamp: 'Day 1 · 02:30 PM',
    type: 'ADVANCE',
    title: 'Raw Material & Household Stitch Advances (5 Members)',
    amountPaise: -225000,
    voiceNoteTranscript: 'Issued ₹250–₹600 working advance per member before Day-1 cut.',
    voiceDuration: '0:08',
  });
  return chain;
}

function buildInitialSimBubbles(): SimChatBubble[] {
  return [
    {
      id: 'sim-1',
      sender: 'Buyer · Aarav Retail',
      role: 'buyer',
      timestamp: '09:30 AM',
      text: 'Namaste Didi, 500 cotton tote bags chahiye 10 din mein. Total budget ₹27,000 hai.',
    },
    {
      id: 'sim-2',
      sender: 'SakhiFlow FairPrice AI',
      role: 'ai',
      timestamp: '09:31 AM',
      text: 'Alert: ₹27,000 offer is ₹12,500 below MGNREGA + 8% cloth waste floor (₹39,500). Counter-offers A/B/C ready in Leader PWA.',
      audioText:
        'Savadhan Didi. Buyer ka 27,000 rupaye ka offer true floor se 12,500 rupaye kam hai. Counter offer bhejne ke liye Quote Guard dekhein.',
      audioTranscript: 'सावधान दीदी: ₹27,000 का ऑफर ₹12,500 कम है। सही रेट ₹79 प्रति बैग है।',
      audioDuration: '0:09',
    },
  ];
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

interface SpeechRecognitionResultLike {
  0: { transcript: string };
  isFinal: boolean;
  length: number;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function classifySpokenText(text: string): {
  language: 'Hindi' | 'English' | 'Kannada';
  locale: 'hi-IN' | 'en-IN' | 'kn-IN';
} {
  if (/[\u0C80-\u0CFF]/.test(text)) {
    return { language: 'Kannada', locale: 'kn-IN' };
  }
  if (/[\u0900-\u097F]/.test(text)) {
    return { language: 'Hindi', locale: 'hi-IN' };
  }
  return { language: 'English', locale: 'en-IN' };
}

export const SakhiFlowPwaProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [activeScreen, setActiveScreen] = useState<PwaScreenId>('quote');
  const [isSimulatorOpen, setIsSimulatorOpen] = useState<boolean>(true);
  const [activeSimTab, setActiveSimTab] = useState<SimulatorTabId>('whatsapp');
  const [liveOrderId, setLiveOrderId] = useState<string>('demo-500-tote');
  const [backendConnected, setBackendConnected] = useState<boolean>(false);
  const [healthInfo, setHealthInfo] = useState<BackendHealthStatus | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [orderLocked, setOrderLocked] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isListeningMic, setIsListeningMic] = useState<boolean>(false);
  const [lastVoiceCommand, setLastVoiceCommand] = useState<string | null>(null);
  const [lastVoiceLanguage, setLastVoiceLanguage] = useState<'Hindi' | 'English' | 'Kannada' | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioHandleRef = useRef<SpeechPlaybackHandle | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);
  const rescueTimersRef = useRef<ReturnType<typeof globalThis.setTimeout>[]>([]);
  const activeRescueIdRef = useRef<number | null>(null);
  const memberQaIdsRef = useRef<Record<string, number>>({});
  const backendAllocationsRef = useRef<Record<string, number>>({});
  const backendExpenseIdRef = useRef<number | null>(null);
  const quorumBatchIdRef = useRef<string | null>(null);
  const goldenSampleSyncedOrderRef = useRef<string | null>(null);

  // Screen 1 State
  const [inquiryText, setInquiryText] = useState<string>(GOLDEN_LOWBALL_INQUIRY_TEXT);
  const [selectedOfferId, setSelectedOfferId] = useState<'A' | 'B' | 'C'>('A');

  // Screen 2 State
  const [members, setMembers] = useState<ShgMemberState[]>(createInitialShgMembers);
  const [daysRemaining] = useState<number>(6);
  const [rescueStage, setRescueStage] = useState<RescueStage>('IDLE');
  const [unassignedDeficit, setUnassignedDeficit] = useState<number>(0);
  const [rescuePlan, setRescuePlan] = useState<RescuePlanProposal | null>(null);
  const [peerFeed, setPeerFeed] = useState<PeerFeedEvent[]>([]);
  const [shortfallModalMemberId, setShortfallModalMemberId] = useState<string | null>(null);

  // Screen 3 State
  const [day2SampleImageUrl, setDay2SampleImageUrl] = useState<string>(day2SampleBagImg);
  const [selectedQaMemberId, setSelectedQaMemberId] = useState<string>('kavya');
  const [reworkFixerId, setReworkFixerId] = useState<string>('meena');

  // Screen 4 State
  const [bomBillImageUrl, setBomBillImageUrl] = useState<string | null>(null);
  const [bomAudit, setBomAudit] = useState<BomAuditResult | null>(null);
  const [leaderVoiceAttached, setLeaderVoiceAttached] = useState<boolean>(false);
  const [leaderVoiceTranscript, setLeaderVoiceTranscript] = useState<string>(
    '240 GSM organic cotton wholesale price surged today in Johari Bazaar; balance unbleached cloth covers extra handle piping.'
  );
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(buildInitialLedger);
  const [activeDispute, setActiveDispute] = useState<ActiveDisputeState | null>(null);
  const [lokOsModalOpen, setLokOsModalOpen] = useState<boolean>(false);

  // Simulator Drawer State
  const [simChatBubbles, setSimChatBubbles] = useState<SimChatBubble[]>(buildInitialSimBubbles);
  const [lastIvrAudioFeedback, setLastIvrAudioFeedback] = useState<string | null>(null);

  const clearRescueTimers = useCallback(() => {
    for (const id of rescueTimersRef.current) {
      globalThis.clearTimeout(id);
    }
    rescueTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearRescueTimers();
      if (recognitionRef.current) recognitionRef.current.abort();
      if (toastTimerRef.current) globalThis.clearTimeout(toastTimerRef.current);
      if (audioHandleRef.current) audioHandleRef.current.stop();
    };
  }, [clearRescueTimers]);

  // Hydrate backend health and active order metadata on mount
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [healthRes, ordersRes] = await Promise.all([
        sakhiFlowApi.checkHealth(),
        sakhiFlowApi.listOrders(),
      ]);
      if (cancelled) return;
      if (healthRes.ok) {
        setBackendConnected(true);
        setHealthInfo(healthRes.data);
      } else {
        setBackendConnected(false);
        return;
      }

      const orders = ordersRes.ok ? ordersRes.data : [];
      const targetOrder =
        orders.find((o) => o.order_id === 'demo-500-tote') ?? orders[0];
      if (!targetOrder) return;

      setLiveOrderId(targetOrder.order_id);
      const [orderDetailRes, qaRes, ledgerRes, quorumRes] = await Promise.all([
        sakhiFlowApi.getOrder(targetOrder.order_id),
        sakhiFlowApi.getQaQueue(),
        sakhiFlowApi.getLedger(targetOrder.order_id),
        sakhiFlowApi.getQuorum(targetOrder.order_id),
      ]);
      if (cancelled) return;

      if (orderDetailRes.ok && Array.isArray(orderDetailRes.data.allocations)) {
        const allocMap: Record<string, number> = {};
        for (const a of orderDetailRes.data.allocations) {
          allocMap[a.member_id] = a.quantity;
        }
        backendAllocationsRef.current = allocMap;
      }

      if (qaRes.ok) {
        for (const item of qaRes.data) {
          if (item.order_id === targetOrder.order_id) {
            memberQaIdsRef.current[item.member_id] = item.id;
          }
        }
      }
      if (ledgerRes.ok && ledgerRes.data.length > 0) {
        const expRow = [...ledgerRes.data]
          .reverse()
          .find((e) => e.entry_type === 'MATERIAL_EXPENSE');
        if (expRow) backendExpenseIdRef.current = expRow.id;
      }
      if (quorumRes.ok) {
        if (quorumRes.data.batch_id) {
          quorumBatchIdRef.current = quorumRes.data.batch_id;
        }
        const votes = quorumRes.data.votes ?? {};
        if (Object.keys(votes).length > 0) {
          setMembers((prev) =>
            prev.map((m) => {
              const vote = votes[m.id];
              if (!vote) return m;
              return {
                ...m,
                voteStatus: vote.decision === 'disputed' ? 'DISPUTE' : 'APPROVED',
                voteMethod: 'WHATSAPP',
              };
            })
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) globalThis.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = globalThis.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  const stopAudio = useCallback(() => {
    if (audioHandleRef.current) {
      audioHandleRef.current.stop();
      audioHandleRef.current = null;
    }
    setPlayingAudioId(null);
  }, []);

  const toggleInlineAudio = useCallback(
    (id: string, spokenText: string, lang = 'hi-IN') => {
      if (playingAudioId === id) {
        stopAudio();
        return;
      }
      stopAudio();
      setPlayingAudioId(id);
      audioHandleRef.current = playArtisanSpeech(spokenText, lang, () => {
        setPlayingAudioId(null);
        audioHandleRef.current = null;
      });
    },
    [playingAudioId, stopAudio]
  );

  // Derived Screen 1
  const parsedInquiry = useMemo(() => parseInquiryText(inquiryText), [inquiryText]);
  const fairPriceBreakdown = useMemo(
    () => computeFairPriceBreakdownPaise(parsedInquiry),
    [parsedInquiry]
  );

  const bilingualQuotePreview = useMemo(() => {
    const chosen =
      fairPriceBreakdown.counterOffers.find((c) => c.id === selectedOfferId) ??
      fairPriceBreakdown.counterOffers[0];
    return `Namaste! Ujala Mahila SHG fair quote (${chosen.label}): ${chosen.quantity} bags @ ${formatPaiseToInr(chosen.unitPricePaise)}/pc = ${formatPaiseToInr(chosen.totalPricePaise)}. ${chosen.specNote}. Protects full artisan wages & 6% SHG coordination.`;
  }, [fairPriceBreakdown, selectedOfferId]);

  // Derived Screen 2
  const totalBagsAssigned = useMemo(
    () => members.reduce((s, m) => s + m.assignedBags, 0),
    [members]
  );
  const totalBagsApproved = useMemo(
    () => members.reduce((s, m) => s + m.approvedBags, 0),
    [members]
  );

  // Derived Screen 3
  const reworkSplit = useMemo(() => computeReworkSplitPaise(3400, 2), []);

  // Derived Screen 4
  const isLedgerChainValid = useMemo(() => verifyLedgerChain(ledgerEntries), [ledgerEntries]);
  const payoutRows = useMemo(() => computeMemberPayoutTable(members), [members]);
  const quorumState = useMemo(() => deriveQuorumStatus(members), [members]);

  const lokOsVoucher = useMemo(
    () =>
      buildLokOsVoucher({
        orderId: 'ORD-2026-500',
        shgName: 'Ujala Mahila SHG · Jaipur',
        rows: payoutRows,
        ledgerEntries,
        approvedCount: quorumState.approvedCount,
        totalCount: quorumState.totalCount,
      }),
    [payoutRows, ledgerEntries, quorumState.approvedCount, quorumState.totalCount]
  );

  // Badge counters for 4-Tab Bottom Navigation Bar
  const badges = useMemo<Record<PwaScreenId, number>>(() => {
    const quotePending = !orderLocked && fairPriceBreakdown.deficitTotalPaise < 0 ? 1 : 0;
    const prodPending =
      rescueStage === 'READY_FOR_LEADER' || rescueStage === 'ACTIVE' || rescueStage === 'AWAITING_PEER_CONSENT'
        ? 1
        : 0;
    const qaPending = members.filter((m) => m.qaStatus === 'PENDING_DAY2').length;
    const ledgerPending =
      quorumState.status === 'PAUSED_DISPUTE'
        ? 1
        : quorumState.totalCount - quorumState.approvedCount;
    return {
      quote: quotePending,
      production: prodPending,
      qa: qaPending,
      ledger: ledgerPending,
    };
  }, [orderLocked, fairPriceBreakdown.deficitTotalPaise, rescueStage, members, quorumState]);

  // Screen 1 Actions
  const loadLowballPreset = useCallback(() => {
    setInquiryText(GOLDEN_LOWBALL_INQUIRY_TEXT);
    setSelectedOfferId('A');
    setOrderLocked(false);
    showToast('Loaded golden 500-bag lowball inquiry (₹27,000 / ₹54/pc).');
  }, [showToast]);

  const copyQuoteToClipboard = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(bilingualQuotePreview).then(
        () => showToast('Bilingual counter-offer copied for buyer.'),
        () => showToast('Clipboard access failed. Select and copy the quote preview.')
      );
      return;
    }
    showToast('Clipboard unavailable. Select and copy the quote preview.');
  }, [bilingualQuotePreview, showToast]);

  const sendWhatsAppQuote = useCallback(() => {
    void sutraApi.dispatchWhatsappWebhook({
      senderRole: 'leader',
      orderId: liveOrderId,
      eventType: 'COUNTER_QUOTE_SENT',
      text: bilingualQuotePreview,
    });
    setSimChatBubbles((prev) => [
      ...prev,
      {
        id: `sim-q-${Date.now()}`,
        sender: 'Ujala SHG Leader (WhatsApp)',
        role: 'leader',
        timestamp: nowTimeLabel(),
        text: bilingualQuotePreview,
        audioText:
          'Namaste, 500 cotton bags ka sahi FairPrice quote 79 rupaye per piece hai. Ismein karigar ki poori mazdoori surakshit hai.',
        audioTranscript: 'नमस्ते, सही फेयर-प्राइस रेट ₹79 प्रति बैग है (कुल ₹39,500)।',
        audioDuration: '0:08',
      },
    ]);
    showToast('Counter-offer sent to Buyer WhatsApp thread.');
  }, [bilingualQuotePreview, liveOrderId, showToast]);

  const confirmOrderAndAllocate = useCallback(() => {
    const chosen =
      fairPriceBreakdown.counterOffers.find((offer) => offer.id === selectedOfferId) ??
      fairPriceBreakdown.counterOffers[0];
    if (chosen.unitPricePaise < fairPriceBreakdown.trueFloorPerUnitPaise) {
      showToast('Cannot lock order below the protected True Floor. Choose Option A or B.');
      return;
    }
    void sutraApi.createOndcOrderIntake({
      itemId: 'SHG-BAG-001',
      quantity: chosen.quantity,
      lockedUnitPrice: chosen.unitPricePaise / 100,
      triggerClusterSwarm: chosen.quantity > 180,
    });
    setOrderLocked(true);
    setActiveScreen('production');
    showToast(`Order ORD-2026-500 locked at ₹${chosen.unitPricePaise / 100}/pc & allocated across 5 members.`);
  }, [fairPriceBreakdown, selectedOfferId, showToast]);

  // Screen 2 Actions: Shortfall & Stateful Rescue
  const submitShortfallReport = useCallback(
    (params: {
      memberId: string;
      deliverableBags: number;
      unusedClothMeters: number;
      reason: string;
    }) => {
      clearRescueTimers();
      const source = members.find((m) => m.id === params.memberId);
      if (!source) {
        showToast('Member not found for rescue reporting.');
        return;
      }
      if (
        !Number.isFinite(params.deliverableBags) ||
        params.deliverableBags < 0 ||
        params.deliverableBags > source.assignedBags
      ) {
        showToast(`Deliverable pieces must be between 0 and ${source.assignedBags}.`);
        return;
      }
      if (!Number.isFinite(params.unusedClothMeters) || params.unusedClothMeters < 0) {
        showToast('Unused cloth metres cannot be negative.');
        return;
      }
      if (!params.reason.trim()) {
        showToast('Add a short reason for the rescue report.');
        return;
      }
      const plan = buildGoldenRescuePlan(
        members,
        params.deliverableBags,
        params.unusedClothMeters,
        params.reason,
        params.memberId
      );

      setRescuePlan(plan);
      setRescueStage(plan.deficitBags === 0 ? 'APPLIED' : 'ACTIVE');
      setUnassignedDeficit(plan.deficitBags);
      setShortfallModalMemberId(null);

      void sutraApi.reportPwaShortfall({
        orderId: 'ORD-2026-500',
        memberId: params.memberId,
        deliverableBags: params.deliverableBags,
        unusedClothMeters: params.unusedClothMeters,
        reason: params.reason,
      });

      void sutraApi.dispatchWhatsappWebhook({
        senderRole: 'member',
        memberId: params.memberId,
        orderId: liveOrderId,
        eventType: 'SHORTFALL_REPORTED',
        text: `${plan.sourceMemberName}: Deliverable ${params.deliverableBags}/${plan.originalAssignedBags}, deficit -${plan.deficitBags}, unused cloth ${params.unusedClothMeters}m`,
      });

      const backendShortfallPromise = backendConnected
        ? (async () => {
            let backendAssigned = backendAllocationsRef.current[params.memberId];
            if (typeof backendAssigned !== 'number') {
              const ordRes = await sakhiFlowApi.getOrder(liveOrderId);
              if (ordRes.ok && Array.isArray(ordRes.data.allocations)) {
                const allocMap: Record<string, number> = {};
                for (const a of ordRes.data.allocations) {
                  allocMap[a.member_id] = a.quantity;
                }
                backendAllocationsRef.current = allocMap;
                backendAssigned = allocMap[params.memberId];
              }
            }
            const backendNewPromisedQty =
              typeof backendAssigned === 'number'
                ? Math.max(0, backendAssigned - plan.deficitBags)
                : params.deliverableBags;
            const res = await sakhiFlowApi.reportShortfall({
              order_id: liveOrderId,
              member_id: params.memberId,
              new_promised_qty: backendNewPromisedQty,
              spare_cloth_meters: params.unusedClothMeters,
              reason: params.reason,
            });
            if (res.ok) {
              activeRescueIdRef.current = res.data.id;
              return res.data.id;
            }
            return null;
          })()
        : Promise.resolve(null);

      const ts = nowTimeLabel();
      setPeerFeed([
        {
          id: `pf-1-${Date.now()}`,
          timestamp: ts,
          speaker: `${plan.sourceMemberName} · Voice Note`,
          text: `Deliverable ${params.deliverableBags}/${plan.originalAssignedBags} bags (-${plan.deficitBags} deficit). ${params.unusedClothMeters}m unused cloth ready for pickup.`,
          transcriptHi: `दीदी, मैं केवल ${params.deliverableBags} बैग ही सिल पाऊँगी। ${params.unusedClothMeters} मीटर कपड़ा घर पर बचा है।`,
          duration: '0:09',
          tone: 'warn',
        },
        {
          id: `pf-2-${Date.now() + 1}`,
          timestamp: ts,
          speaker: 'SakhiFlow Rescue Agent',
          text: `Pinged ${plan.peerMemberNames[0]} and ${plan.peerMemberNames[1]} for spare capacity.`,
          transcriptHi: `${plan.peerMemberNames[0]} और ${plan.peerMemberNames[1]} बहन से खाली क्षमता के लिए वॉइस संदेश भेजा गया।`,
          duration: '0:07',
          tone: 'neutral',
        },
      ]);

      setSimChatBubbles((prev) => [
        ...prev,
        {
          id: `sim-sf-${Date.now()}`,
          sender: `${plan.sourceMemberName} (SHG Member)`,
          role: 'member',
          timestamp: ts,
          text: `Reported shortfall: ${params.deliverableBags}/${plan.originalAssignedBags} bags (-${plan.deficitBags}). ${params.unusedClothMeters}m cloth unused.`,
          audioText: `Didi, meri beti ki tabiyat kharab hai. Main sirf 15 bag bana paungi. 10 meter kapda bacha hai.`,
          audioTranscript: 'दीदी, मैं केवल 15 बैग बना पाऊँगी। 10 मीटर कपड़ा बचा है।',
          audioDuration: '0:09',
        },
      ]);

      showToast(`Rescue initiated for ${plan.sourceMemberName}: -${plan.deficitBags} bag deficit.`);

      if (plan.deficitBags > 0) {
        // Step 2: First peer accepts a partial counter-offer.
        const t1 = globalThis.setTimeout(() => {
        setRescueStage('AWAITING_PEER_CONSENT');
        setUnassignedDeficit(Math.max(0, plan.deficitBags - plan.kavyaExtraBags)); // 17
        void backendShortfallPromise.then((rescueId) => {
          if (rescueId !== null) {
            return sakhiFlowApi.submitPeerResponse(rescueId, {
              member_id: 'kavya',
              accepted_qty: plan.kavyaExtraBags,
            });
          }
          return null;
        });
        setPeerFeed((prev) => [
          ...prev,
          {
            id: `pf-3-${Date.now()}`,
            timestamp: nowTimeLabel(),
            speaker: `${plan.peerMemberNames[0]} · Partial Counter-Offer`,
            text: `${plan.peerMemberNames[0]} countered: "+${plan.kavyaExtraBags} bags available". Deficit reduced ${plan.deficitBags} → ${Math.max(0, plan.deficitBags - plan.kavyaExtraBags)} bags.`,
            transcriptHi: `दीदी, मैं +${plan.kavyaExtraBags} बैग संभाल लूँगी।`,
            duration: '0:06',
            tone: 'neutral',
          },
        ]);
        }, 650);

        // Step 3: Reroute the remaining deficit to the second peer.
        const t2 = globalThis.setTimeout(() => {
        setRescueStage(plan.unassignedDeficit === 0 ? 'READY_FOR_LEADER' : 'AWAITING_PEER_CONSENT');
        setUnassignedDeficit(plan.unassignedDeficit);
        setPeerFeed((prev) => [
          ...prev,
          {
            id: `pf-4-${Date.now()}`,
            timestamp: nowTimeLabel(),
            speaker: `${plan.peerMemberNames[1]} · Auto-Rerouted Consent`,
            text: `Agent rerouted ${plan.meenaOverflowBags + plan.meenaBaseExtraBags} bags to ${plan.peerMemberNames[1]}. Unassigned deficit is now ${plan.unassignedDeficit} bags.`,
            transcriptHi: `हाँ दीदी, बचे हुए बैग मुझे दे दीजिए, मैं समय पर पूरा कर दूँगी।`,
            duration: '0:08',
            tone: 'ok',
          },
        ]);
        }, 1450);

        rescueTimersRef.current.push(t1, t2);
      }
    },
    [backendConnected, clearRescueTimers, liveOrderId, members, showToast]
  );

  const triggerKavyaCounterOffer = useCallback(() => {
    clearRescueTimers();
    const plan =
      rescuePlan ??
      buildGoldenRescuePlan(
        members,
        15,
        10,
        'Family emergency — unable to finish remaining 25 bags'
      );
    setRescuePlan(plan);
    setRescueStage('READY_FOR_LEADER');
    setUnassignedDeficit(0);

    if (backendConnected) {
      void (async () => {
        let rescueId = activeRescueIdRef.current;
        if (rescueId === null) {
          let backendAssigned = backendAllocationsRef.current[plan.sourceMemberId];
          if (typeof backendAssigned !== 'number') {
            const ordRes = await sakhiFlowApi.getOrder(liveOrderId);
            if (ordRes.ok && Array.isArray(ordRes.data.allocations)) {
              const allocMap: Record<string, number> = {};
              for (const a of ordRes.data.allocations) {
                allocMap[a.member_id] = a.quantity;
              }
              backendAllocationsRef.current = allocMap;
              backendAssigned = allocMap[plan.sourceMemberId];
            }
          }
          const backendNewPromisedQty =
            typeof backendAssigned === 'number'
              ? Math.max(0, backendAssigned - plan.deficitBags)
              : plan.deliverableBags;
          const r = await sakhiFlowApi.reportShortfall({
            order_id: liveOrderId,
            member_id: plan.sourceMemberId,
            new_promised_qty: backendNewPromisedQty,
            spare_cloth_meters: plan.unusedClothMeters,
            reason: plan.reason,
          });
          if (r.ok) {
            rescueId = r.data.id;
            activeRescueIdRef.current = rescueId;
          }
        }
        if (rescueId !== null) {
          await sakhiFlowApi.submitPeerResponse(rescueId, {
            member_id: 'kavya',
            accepted_qty: plan.kavyaExtraBags,
          });
          await sakhiFlowApi.submitPeerResponse(rescueId, {
            member_id: 'meena',
            accepted_qty: plan.meenaOverflowBags + plan.meenaBaseExtraBags,
          });
        }
      })();
    }

    setPeerFeed((prev) => [
      ...prev,
      {
        id: `pf-kav-${Date.now()}`,
        timestamp: nowTimeLabel(),
        speaker: `${plan.peerMemberNames[0]} (+${plan.kavyaExtraBags}) → ${plan.peerMemberNames[1]} (+${plan.meenaOverflowBags + plan.meenaBaseExtraBags})`,
        text: `${plan.peerMemberNames[0]} accepted +${plan.kavyaExtraBags} bags. Remaining ${plan.meenaOverflowBags + plan.meenaBaseExtraBags} bags rerouted to ${plan.peerMemberNames[1]}.`,
        transcriptHi: `${plan.peerMemberNames[0]} ने +${plan.kavyaExtraBags} और ${plan.peerMemberNames[1]} ने +${plan.meenaOverflowBags + plan.meenaBaseExtraBags} बैग स्वीकार कर लिए हैं। लीडर अप्रूवल तैयार है।`,
        duration: '0:08',
        tone: 'ok',
      },
    ]);
    showToast(`Peer counter-offer resolved: ${plan.sourceMemberName} deficit ${plan.deficitBags} → ${plan.unassignedDeficit}. Ready for 1-Tap approval.`);
  }, [clearRescueTimers, members, rescuePlan, showToast]);

  const approveRescuePlan = useCallback(() => {
    if (!rescuePlan) return;
    void sutraApi.approvePwaRescue({
      orderId: 'ORD-2026-500',
      rescueId: 0,
    });
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === rescuePlan.sourceMemberId) {
          return {
            ...m,
            assignedBags: rescuePlan.deliverableBags,
            clothIssuedMeters: Number(
              (m.clothIssuedMeters - rescuePlan.unusedClothMeters).toFixed(1)
            ),
            spareDailyCapacity: 0,
          };
        }
        if (m.id === rescuePlan.peerMemberIds[0]) {
          return {
            ...m,
            assignedBags: m.assignedBags + rescuePlan.kavyaExtraBags,
            clothIssuedMeters: Number(
              (m.clothIssuedMeters + rescuePlan.handoffToKavyaMeters).toFixed(1)
            ),
            spareDailyCapacity: Math.max(0, m.spareDailyCapacity - 4),
          };
        }
        if (m.id === rescuePlan.peerMemberIds[1]) {
          const extra = rescuePlan.meenaOverflowBags + rescuePlan.meenaBaseExtraBags;
          return {
            ...m,
            assignedBags: m.assignedBags + extra,
            clothIssuedMeters: Number(
              (m.clothIssuedMeters + rescuePlan.handoffToMeenaMeters).toFixed(1)
            ),
            spareDailyCapacity: Math.max(0, m.spareDailyCapacity - 6),
          };
        }
        return m;
      })
    );
    setRescueStage('APPLIED');
    setSimChatBubbles((prev) => [
      ...prev,
      {
        id: `sim-res-ok-${Date.now()}`,
        sender: 'SakhiFlow Rescue Agent',
        role: 'ai',
        timestamp: nowTimeLabel(),
        text: `1-Tap Rescue Applied! ${rescuePlan.sourceMemberName}: ${rescuePlan.originalAssignedBags}→${rescuePlan.deliverableBags} bags, ${rescuePlan.peerMemberNames[0]}: +${rescuePlan.kavyaExtraBags}, ${rescuePlan.peerMemberNames[1]}: +${rescuePlan.meenaOverflowBags + rescuePlan.meenaBaseExtraBags}. Order remains ON TRACK.`,
      },
    ]);
    showToast(`Rescue Plan applied across ${rescuePlan.sourceMemberName}, ${rescuePlan.peerMemberNames[0]} & ${rescuePlan.peerMemberNames[1]}!`);
  }, [rescuePlan, showToast]);

  // Screen 3 Actions: Day-2 QA
  const loadDay2SamplePreset = useCallback(() => {
    setDay2SampleImageUrl(day2SampleBagImg);
    setSelectedQaMemberId('kavya');
    showToast('Loaded Kavya Day-2 tote photo (78% DINOv2 match — handle stitch offset detected).');
  }, [showToast]);

  const uploadDay2SampleFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      setDay2SampleImageUrl(url);
      setMembers((prev) =>
        prev.map((member) =>
          member.id === selectedQaMemberId
            ? {
                ...member,
                qaSimilarityScore: member.qaStatus === 'APPROVED' ? 94 : 84,
                qaDefectNote: 'Uploaded Day-2 sample ready for visual comparison',
              }
            : member
        )
      );
      showToast(`Loaded and queued Day-2 inspection photo: ${file.name}`);
    },
    [selectedQaMemberId, showToast]
  );

  const approveMemberDay2Batch = useCallback(
    (memberId: string) => {
      void sutraApi.submitPwaQaVerdict({
        orderId: 'ORD-2026-500',
        memberId,
        verdict: 'APPROVE',
      });
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                qaStatus: 'APPROVED',
                qaSimilarityScore: Math.max(92, m.qaSimilarityScore),
                approvedBags: Math.min(m.assignedBags, m.approvedBags + 2),
                qaDefectNote: 'Quality Didi approved Day-2 Golden Sample gate',
              }
            : m
        )
      );
      const qaId = memberQaIdsRef.current[memberId];
      if (backendConnected && qaId !== undefined) {
        void sakhiFlowApi.submitQaVerdict(qaId, { verdict: 'APPROVE' });
      }
      showToast('Batch approved on Day-2 QA gate! Next member ready.');
    },
    [backendConnected, showToast]
  );

  const requestMemberDay2Rework = useCallback(
    (memberId: string, fixerId: string) => {
      void sutraApi.submitPwaQaVerdict({
        orderId: 'ORD-2026-500',
        memberId,
        verdict: 'REQUEST_REWORK',
        fixerId,
      });
      const fixer = members.find((m) => m.id === fixerId);
      const split = computeReworkSplitPaise(3400, 2);
      setMembers((prev) =>
        prev.map((m) => {
          if (m.id === memberId) {
            return {
              ...m,
              qaStatus: 'REWORK_ASSIGNED',
              qaDefectNote: `70/30 Rework assigned to ${fixer?.name ?? 'Fixer'} (${formatPaiseToInr(split.originalMakerUnitPaise, true)} maker / ${formatPaiseToInr(split.reworkFixerUnitPaise, true)} fixer)`,
            };
          }
          if (m.id === fixerId) {
            return {
              ...m,
              reworkEarningsPaise: m.reworkEarningsPaise + split.reworkFixerTotalPaise,
            };
          }
          return m;
        })
      );
      const qaId = memberQaIdsRef.current[memberId];
      if (backendConnected && qaId !== undefined) {
        void sakhiFlowApi.submitQaVerdict(qaId, {
          verdict: 'REQUEST_REWORK',
          rework_fixer_id: fixerId,
        });
      }
      showToast(
        `Rework assigned to ${fixer?.name ?? 'Fixer'}: +${formatPaiseToInr(split.reworkFixerTotalPaise, true)} (30% split).`
      );
    },
    [backendConnected, members, showToast]
  );

  // Screen 4 Actions: BOM Auditor, Ledger & Quorum
  const loadClothBillPreset = useCallback(() => {
    setBomBillImageUrl(kacchaClothBillImg);
    const audit = evaluateBomVariance(1950000, 1100000);
    setBomAudit(audit);
    setLedgerEntries((prev) => {
      if (prev.some((e) => e.id === 'TXN-003')) return prev;
      return appendChainedLedgerEntry(prev, {
        id: 'TXN-003',
        timestamp: 'Day 3 · 04:10 PM',
        type: 'MATERIAL_EXPENSE',
        title: 'Rajesh Fabrics Kaccha Cash Memo (Cloth + Piping)',
        amountPaise: -1950000,
        varianceTag: 'VARIANCE_REVIEW (+77% Spike)',
        voiceNoteTranscript: leaderVoiceAttached ? leaderVoiceTranscript : undefined,
        voiceDuration: leaderVoiceAttached ? '0:10' : undefined,
      });
    });
    if (backendConnected) {
      void sakhiFlowApi
        .submitLedgerExpense({
          orderId: liveOrderId,
          category: 'material',
          amountInr: 19500,
          preset: 'cloth_bill_19500',
        })
        .then((res) => {
          if (res.ok) backendExpenseIdRef.current = res.data.id;
        });
    }
    showToast('Loaded ₹19,500 kaccha cloth bill (+77% BOM variance flagged for voice review).');
  }, [backendConnected, leaderVoiceAttached, leaderVoiceTranscript, liveOrderId, showToast]);

  const uploadBomBillFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      setBomBillImageUrl(url);
      const audit = evaluateBomVariance(1950000, 1100000, 'Local Mandi Cash Bill', file.name);
      setBomAudit(audit);
      setLedgerEntries((prev) => {
        if (prev.some((entry) => entry.title.includes(file.name))) return prev;
        return appendChainedLedgerEntry(prev, {
          id: `TXN-BILL-${prev.length + 1}`,
          timestamp: nowTimeLabel(),
          type: 'MATERIAL_EXPENSE',
          title: `${file.name} · Local Mandi Cash Bill`,
          amountPaise: -audit.billedPaise,
          varianceTag: audit.status === 'VARIANCE_REVIEW' ? `VARIANCE_REVIEW (+${audit.variancePercent}% Spike)` : undefined,
        });
      });
      void sutraApi.appendPwaLedgerEntry({
        orderId: 'ORD-2026-500',
        entryType: 'MATERIAL_EXPENSE',
        amountPaise: -audit.billedPaise,
        description: `${file.name} · Local Mandi Cash Bill`,
      });
      showToast(`Scanned receipt ${file.name} against BOM norms.`);

      if (!backendConnected) return;
      setIsSyncing(true);
      void sakhiFlowApi
        .submitLedgerExpense({
          orderId: liveOrderId,
          category: 'material',
          amountInr: 0,
          file,
        })
        .then((res) => {
          if (!res.ok) return;
          backendExpenseIdRef.current = res.data.id;
          const amountPaise = res.data.amount_paise > 0 ? res.data.amount_paise : 1950000;
          setBomAudit(evaluateBomVariance(amountPaise, 1100000, 'OCR Scanned Receipt', file.name));
          setLedgerEntries((prev) =>
            appendChainedLedgerEntry(prev, {
              id: `TXN-OCR-${res.data.id}`,
              timestamp: nowTimeLabel(),
              type: 'MATERIAL_EXPENSE',
              title: `Scanned Cash Memo (${file.name})`,
              amountPaise: -amountPaise,
              varianceTag:
                res.data.variance_status === 'VARIANCE_REVIEW'
                  ? `VARIANCE_REVIEW (+${Math.round(res.data.variance_pct ?? 77)}%)`
                  : undefined,
            })
          );
        })
        .finally(() => {
          setIsSyncing(false);
        });
    },
    [ledgerEntries, showToast]
  );

  const attachLeaderVarianceVoice = useCallback(
    (customTranscript?: string) => {
      const note = (customTranscript ?? leaderVoiceTranscript).trim();
      if (!note) {
        showToast('Add or record a leader voice explanation before binding.');
        return;
      }
      setLeaderVoiceTranscript(note);
      setLeaderVoiceAttached(true);
      void sutraApi.appendPwaLedgerEntry({
        orderId: 'ORD-2026-500',
        entryType: 'ADJUSTMENT',
        amountPaise: 0,
        description: 'Leader Voice Clarification Bound to Cloth Bill',
        voiceTranscript: note,
      });
      setLedgerEntries((prev) =>
        prev.some((entry) => entry.title === 'Leader Voice Clarification Bound to Cloth Bill')
          ? prev
          : appendChainedLedgerEntry(prev, {
              id: `TXN-VOICE-${prev.length + 1}`,
              timestamp: nowTimeLabel(),
              type: 'ADJUSTMENT',
              title: 'Leader Voice Clarification Bound to Cloth Bill',
              amountPaise: 0,
              parentId: prev.some((e) => e.id === 'TXN-003') ? 'TXN-003' : prev[prev.length - 1]?.id,
              voiceNoteTranscript: note,
              voiceDuration: '0:10',
            })
      );
      if (backendConnected && backendExpenseIdRef.current !== null) {
        const parentId = backendExpenseIdRef.current;
        void sakhiFlowApi.addLedgerAdjustment(parentId, {
          parent_entry_id: parentId,
          amount_paise: 0,
          description: 'Leader Voice Clarification Bound to Cloth Bill',
          voice_transcript: note,
        });
      }
      showToast('10-second Leader voice explanation immutably chained to ledger.');
    },
    [backendConnected, leaderVoiceTranscript, showToast]
  );

  const addLinkedAdjustment = useCallback(
    (params: {
      parentId: string;
      amountRupees: number;
      reason: string;
      voiceTranscript: string;
    }) => {
      if (!params.reason.trim()) {
        showToast('Adjustment reason is required.');
        return;
      }
      if (!params.voiceTranscript.trim()) {
        showToast('A voice-note explanation is required for linked adjustments.');
        return;
      }
      if (!Number.isFinite(params.amountRupees) || params.amountRupees === 0) {
        showToast('Enter a non-zero adjustment amount.');
        return;
      }
      if (!ledgerEntries.some((entry) => entry.id === params.parentId)) {
        showToast('Choose a valid parent ledger row.');
        return;
      }
      setLedgerEntries((prev) =>
        appendChainedLedgerEntry(prev, {
          id: `TXN-ADJ-${prev.length + 1}`,
          timestamp: nowTimeLabel(),
          type: 'ADJUSTMENT',
          title: `Linked Adjustment: ${params.reason}`,
          amountPaise,
          parentId: params.parentId,
          voiceNoteTranscript: params.voiceTranscript,
          voiceDuration: '0:08',
        })
      );
      void sutraApi.appendPwaLedgerEntry({
        orderId: 'ORD-2026-500',
        entryType: 'ADJUSTMENT',
        amountPaise: Math.round(params.amountRupees * 100),
        description: `Linked Adjustment: ${params.reason}`,
        voiceTranscript: params.voiceTranscript,
      });
      showToast(`Appended hash-chained adjustment linked to ${params.parentId}.`);
    },
    [ledgerEntries, showToast]
  );

  // Simulator Actions (Omnichannel)
  const triggerIvrDtmf = useCallback(
    (memberId: string, digit: '1' | '2' | '3') => {
      const member = members.find((m) => m.id === memberId) ?? members[0];
      void sutraApi
        .dispatchIvrDtmfWebhook({
          memberId: member.id,
          digit,
          orderId: liveOrderId,
          voiceNoteUrl: digit === '2' ? 'local://ivr-sawaal-hai.ogg' : undefined,
          batchId: quorumBatchIdRef.current ?? undefined,
        })
        .then((res) => {
          if (res.mode === 'live' && typeof res.data?.batch_id === 'string') {
            quorumBatchIdRef.current = res.data.batch_id;
          }
        });

      if (digit === '1') {
        setMembers((prev) =>
          prev.map((m) =>
            m.id === member.id ? { ...m, voteStatus: 'APPROVED', voteMethod: 'IVR_1' } : m
          )
        );
        if (activeDispute?.memberId === member.id) {
          setActiveDispute(null);
        }
        const msg = `${member.name} pressed 1 on Keypad IVR — Payout Approved ✓`;
        setLastIvrAudioFeedback(msg);
        showToast(msg);
      } else if (digit === '2') {
        const hindiDispute =
          'Didi, mere advance hisaab mein ₹250 kata hai jabki maine ₹150 hi liya tha. Kripya ledger check karein.';
        setMembers((prev) =>
          prev.map((m) =>
            m.id === member.id ? { ...m, voteStatus: 'DISPUTE', voteMethod: 'IVR_1' } : m
          )
        );
        setActiveDispute({
          memberId: member.id,
          memberName: member.name,
          contestedAmountInr: '₹100 Advance Mismatch',
          hindiAudioText: hindiDispute,
          duration: '0:11',
        });
        setLastIvrAudioFeedback(
          `${member.name} pressed 2 (Sawaal Hai ⚠️) — Quorum Paused for Dispute Review`
        );
        setActiveScreen('ledger');
        showToast(`${member.name} raised a Sawaal Hai voice dispute! Payout paused.`);
      } else {
        const row = payoutRows.find((r) => r.memberId === member.id) ?? payoutRows[0];
        const speech = `${member.name} behen, aapke ${row.approvedBags} approved bags ki kamai ${formatPaiseToInr(row.approvedEarningsPaise)}, advance katouti ${formatPaiseToInr(row.advancesPaise)}, aur kul net payout ${formatPaiseToInr(row.netPayablePaise)} hai.`;
        setLastIvrAudioFeedback(
          `Playing Audio Readout for ${member.name}: Net ${formatPaiseToInr(row.netPayablePaise)}`
        );
        toggleInlineAudio(`ivr-readout-${member.id}`, speech, 'hi-IN');
      }
    },
    [activeDispute?.memberId, liveOrderId, members, payoutRows, showToast, toggleInlineAudio]
  );

  const recordSpeakerphoneQuorum = useCallback(
    (presentIds: string[]) => {
      void sutraApi
        .submitSpeakerphoneConsent({
          orderId: liveOrderId,
          presentMemberIds: presentIds,
        })
        .then((res) => {
          if (res.mode === 'live' && typeof res.data?.batch_id === 'string') {
            quorumBatchIdRef.current = res.data.batch_id;
          }
        });
      setMembers((prev) =>
        prev.map((m) =>
          presentIds.includes(m.id)
            ? { ...m, voteStatus: 'APPROVED', voteMethod: 'SPEAKERPHONE' }
            : m
        )
      );
      if (activeDispute && presentIds.includes(activeDispute.memberId)) {
        setActiveDispute(null);
      }
      setActiveScreen('ledger');
      showToast(`Recorded verbal speakerphone quorum for ${presentIds.length}/5 members.`);
    },
    [activeDispute, liveOrderId, showToast]
  );

  const resolveDisputeAndRerequest = useCallback(() => {
    if (!activeDispute) return;
    const disputing = activeDispute;
    setLedgerEntries((prev) =>
      appendChainedLedgerEntry(prev, {
        id: `TXN-RES-${prev.length + 1}`,
        timestamp: nowTimeLabel(),
        type: 'ADJUSTMENT',
        title: `Dispute Resolved for ${disputing.memberName} (+₹100 Advance Credit)`,
        amountPaise: 10000,
        parentId: 'TXN-002',
        voiceNoteTranscript: `Verified register entry with ${disputing.memberName}; credited ₹100 advance difference.`,
        voiceDuration: '0:07',
      })
    );
    setMembers((prev) =>
      prev.map((m) =>
        m.id === disputing.memberId
          ? {
              ...m,
              advancesPaise: Math.max(0, m.advancesPaise - 10000),
              voteStatus: 'APPROVED',
              voteMethod: 'WHATSAPP',
            }
          : m
      )
    );
    setActiveDispute(null);
    if (backendConnected) {
      void sakhiFlowApi.castQuorumVote(liveOrderId, {
        member_id: disputing.memberId,
        decision: 'approved',
        batch_id: quorumBatchIdRef.current ?? undefined,
      });
    }
    showToast(`Dispute resolved for ${disputing.memberName}. Quorum re-verified!`);
  }, [activeDispute, backendConnected, liveOrderId, showToast]);

  const downloadUpiBatchCsv = useCallback(() => {
    if (quorumState.status !== 'UNLOCKED') {
      showToast('UPI Export locked until 5/5 collective voice quorum is unlocked.');
      return;
    }

    const triggerCsvDownload = (csvContent: string) => {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'sakhiflow-ORD-2026-500-upi-batch.csv';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      showToast('Downloaded UPI Disbursement Batch CSV (5 verified members).');
    };

    if (backendConnected) {
      void sakhiFlowApi.exportUpiCsv(liveOrderId).then((res) => {
        if (res.ok && res.data.trim().length > 0) {
          triggerCsvDownload(res.data);
        } else {
          triggerCsvDownload(buildUpiDisbursementCsv(payoutRows, 'ORD-2026-500'));
        }
      });
      return;
    }

    triggerCsvDownload(buildUpiDisbursementCsv(payoutRows, 'ORD-2026-500'));
  }, [backendConnected, liveOrderId, payoutRows, quorumState.status, showToast]);

  const downloadLedgerCsv = useCallback(() => {
    const header = [
      'ID',
      'Timestamp',
      'Type',
      'Title',
      'Amount (Paise)',
      'Parent ID',
      'Voice Transcript',
      'Previous Hash',
      'Entry Hash',
    ].join(',');
    const escapeCsv = (value: string | number | undefined) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = ledgerEntries.map((entry) =>
      [
        entry.id,
        entry.timestamp,
        entry.type,
        entry.title,
        entry.amountPaise,
        entry.parentId,
        entry.voiceNoteTranscript,
        entry.prevHash,
        entry.entryHash,
      ].map(escapeCsv).join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sakhiflow-ORD-2026-500-ledger.csv';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast('Downloaded hash-chained ledger CSV.');
  }, [ledgerEntries, showToast]);

  const downloadLedgerJson = useCallback(() => {
    const exportPayload = {
      orderId: 'ORD-2026-500',
      chainValid: verifyLedgerChain(ledgerEntries),
      ledgerEntries,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'sakhiflow-ORD-2026-500-ledger.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast(`Downloaded ledger JSON (${isLedgerChainValid ? 'chain valid' : 'chain alert'}).`);
  }, [isLedgerChainValid, ledgerEntries, showToast]);

  const sendSimWhatsappMessage = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      void sutraApi.dispatchWhatsappWebhook({
        senderRole: 'member',
        orderId: liveOrderId,
        memberId: /2|sawaal|dispute/i.test(clean) ? 'meena' : 'sunita',
        eventType: 'CHAT_TEXT',
        text: clean,
        voiceNoteUrl: /2|sawaal|dispute/i.test(clean) ? 'local://wa-dispute.ogg' : undefined,
      });
      setSimChatBubbles((prev) => [
        ...prev,
        {
          id: `sim-u-${Date.now()}`,
          sender: 'Simulated WhatsApp Sender',
          role: 'member',
          timestamp: nowTimeLabel(),
          text: clean,
        },
      ]);
      if (/2|sawaal|dispute/i.test(clean)) {
        triggerIvrDtmf('meena', '2');
      } else if (/shortfall|15\/40|-25/i.test(clean)) {
        setActiveScreen('production');
        submitShortfallReport({
          memberId: 'sunita',
          deliverableBags: 15,
          unusedClothMeters: 10,
          reason: clean,
        });
      } else if (/\+8|counter/i.test(clean)) {
        setActiveScreen('production');
        triggerKavyaCounterOffer();
      }
    },
    [liveOrderId, submitShortfallReport, triggerIvrDtmf, triggerKavyaCounterOffer]
  );

  const triggerSimQuickScenario = useCallback(
    (scenario: 'buyer_lowball' | 'sunita_shortfall' | 'kavya_counter' | 'member_dispute') => {
      if (scenario === 'buyer_lowball') {
        loadLowballPreset();
        setActiveScreen('quote');
        setSimChatBubbles((prev) => [
          ...prev,
          {
            id: `sim-q-low-${Date.now()}`,
            sender: 'Buyer · Aarav Retail',
            role: 'buyer',
            timestamp: nowTimeLabel(),
            text: '500 cotton tote bags in 10 days for ₹27,000 total (₹54/pc).',
          },
        ]);
      } else if (scenario === 'sunita_shortfall') {
        setOrderLocked(true);
        setActiveScreen('production');
        submitShortfallReport({
          memberId: 'sunita',
          deliverableBags: 15,
          unusedClothMeters: 10,
          reason: 'Family hospital visit — 25 bags short, 10m unused cloth at home',
        });
      } else if (scenario === 'kavya_counter') {
        setOrderLocked(true);
        setActiveScreen('production');
        triggerKavyaCounterOffer();
      } else {
        setActiveScreen('ledger');
        triggerIvrDtmf('meena', '2');
        setSimChatBubbles((prev) => [
          ...prev,
          {
            id: `sim-disp-${Date.now()}`,
            sender: 'Meena (WhatsApp Voice)',
            role: 'member',
            timestamp: nowTimeLabel(),
            text: '2 - Sawaal Hai! Advance amount mismatch in ledger.',
            audioText:
              'Didi, mere advance hisaab mein ₹250 kata hai jabki maine ₹150 hi liya tha.',
            audioTranscript: '2 - सवाल है: मेरे एडवांस में ₹100 का अंतर आ रहा है।',
            audioDuration: '0:11',
          },
        ]);
      }
    },
    [loadLowballPreset, submitShortfallReport, triggerIvrDtmf, triggerKavyaCounterOffer]
  );

  const processVoiceCommand = useCallback(
    (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) {
        showToast('No speech detected. Please speak again.');
        return;
      }

      const lower = clean.toLowerCase();
      setLastVoiceCommand(clean);
      const classified = classifySpokenText(clean);
      setLastVoiceLanguage(classified.language);
      void sutraApi.classifyPwaVoice({ text: clean }).then((serverClassification) => {
        if (serverClassification) setLastVoiceLanguage(serverClassification.language);
      });
      void sutraApi.dispatchWhatsappWebhook({
        senderRole: 'leader',
        eventType: 'VOICE_TRANSCRIPT',
        text: clean,
        memberId: 'sunita',
      });
      setSimChatBubbles((prev) => [
        ...prev,
        {
          id: `sim-voice-${Date.now()}`,
          sender: `Leader Voice · ${classified.language}`,
          role: 'leader',
          timestamp: nowTimeLabel(),
          text: clean,
          audioTranscript: clean,
        },
      ]);
      if (lower.includes('quote') || lower.includes('27')) {
        setActiveScreen('quote');
        loadLowballPreset();
      } else if (lower.includes('shortfall') || lower.includes('sunita') || lower.includes('rescue')) {
        triggerSimQuickScenario('sunita_shortfall');
      } else if (lower.includes('qa') || lower.includes('sample') || lower.includes('day')) {
        setActiveScreen('qa');
        loadDay2SamplePreset();
      } else if (lower.includes('bill') || lower.includes('quorum') || lower.includes('ledger')) {
        setActiveScreen('ledger');
        loadClothBillPreset();
      } else {
        setInquiryText(clean);
        showToast(`Voice command received: "${clean}"`);
      }
    },
    [
      loadClothBillPreset,
      loadDay2SamplePreset,
      loadLowballPreset,
      showToast,
      triggerSimQuickScenario,
    ]
  );

  const triggerPushToTalkCommand = useCallback(
    (spokenText?: string) => {
      if (spokenText) {
        processVoiceCommand(spokenText);
        return;
      }

      if (isListeningMic && recognitionRef.current) {
        recognitionRef.current.stop();
        return;
      }

      const speechWindow = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
      };
      const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!Recognition) {
        showToast('Voice recognition is unavailable in this browser. Use Presets or Chrome/Edge.');
        return;
      }
      const locales = ['hi-IN', 'en-IN', 'kn-IN'] as const;
      const startRecognition = (index: number) => {
        if (index >= locales.length) {
          recognitionRef.current = null;
          setIsListeningMic(false);
          showToast('No Hindi, English, or Kannada speech detected. Please speak again.');
          return;
        }

        const recognition = new Recognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = locales[index];
        recognition.onstart = () => setIsListeningMic(true);
        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i += 1) {
            transcript += event.results[i][0]?.transcript ?? '';
          }
          const classified = classifySpokenText(transcript);
          setLastVoiceLanguage(classified.language);
          setIsListeningMic(false);
          recognitionRef.current = null;
          processVoiceCommand(transcript);
        };
        recognition.onerror = (event) => {
          if (event.error === 'not-allowed') {
            recognitionRef.current = null;
            setIsListeningMic(false);
            showToast('Microphone permission denied. Allow microphone access and try again.');
          } else if (event.error === 'no-speech' || event.error === 'audio-capture') {
            startRecognition(index + 1);
          } else {
            recognitionRef.current = null;
            setIsListeningMic(false);
            showToast(`Voice recognition failed: ${event.error}`);
          }
        };
        recognition.onend = () => {
          if (recognitionRef.current === recognition) setIsListeningMic(false);
        };
        recognitionRef.current = recognition;

        try {
          recognition.start();
        } catch (error) {
          recognitionRef.current = null;
          setIsListeningMic(false);
          showToast('Microphone could not start. Check browser permissions.');
          console.error('[SakhiFlow PWA] Speech recognition could not start:', error);
        }
      };

      setLastVoiceLanguage(null);
      startRecognition(0);
    },
    [isListeningMic, processVoiceCommand, showToast]
  );

  const resetDemoData = useCallback(() => {
    clearRescueTimers();
    stopAudio();
    if (recognitionRef.current) recognitionRef.current.abort();
    recognitionRef.current = null;
    setIsListeningMic(false);
    setLastVoiceCommand(null);
    setLastVoiceLanguage(null);
    setInquiryText(GOLDEN_LOWBALL_INQUIRY_TEXT);
    setSelectedOfferId('A');
    setOrderLocked(false);
    setMembers(createInitialShgMembers());
    setRescueStage('IDLE');
    setUnassignedDeficit(0);
    setRescuePlan(null);
    setPeerFeed([]);
    setShortfallModalMemberId(null);
    setDay2SampleImageUrl(day2SampleBagImg);
    setSelectedQaMemberId('kavya');
    setReworkFixerId('meena');
    setBomBillImageUrl(null);
    setBomAudit(null);
    setLeaderVoiceAttached(false);
    setLedgerEntries(buildInitialLedger());
    setActiveDispute(null);
    setLokOsModalOpen(false);
    setSimChatBubbles(buildInitialSimBubbles());
    setLastIvrAudioFeedback(null);
    setLastVoiceCommand(null);
    setActiveScreen('quote');
    if (backendConnected) {
      void sakhiFlowApi.resetDemo().then(async (res) => {
        if (res.ok && res.data.order_id) {
          setLiveOrderId(res.data.order_id);
          const ordRes = await sakhiFlowApi.getOrder(res.data.order_id);
          if (ordRes.ok && Array.isArray(ordRes.data.allocations)) {
            const allocMap: Record<string, number> = {};
            for (const a of ordRes.data.allocations) {
              allocMap[a.member_id] = a.quantity;
            }
            backendAllocationsRef.current = allocMap;
          }
        }
      });
    }
    showToast('Golden 500-bag SakhiFlow demo re-seeded cleanly.');
  }, [backendConnected, clearRescueTimers, showToast, stopAudio]);

  const value: SakhiFlowPwaContextValue = {
    activeScreen,
    setActiveScreen,
    isSimulatorOpen,
    setIsSimulatorOpen,
    activeSimTab,
    setActiveSimTab,
    shgName: 'Ujala Mahila SHG · Jaipur',
    orderId: 'ORD-2026-500',
    liveOrderId,
    backendConnected,
    healthInfo,
    isSyncing,
    orderLocked,
    toastMessage,
    showToast,
    resetDemoData,
    isListeningMic,
    lastVoiceCommand,
    lastVoiceLanguage,
    triggerPushToTalkCommand,
    playingAudioId,
    toggleInlineAudio,
    badges,
    inquiryText,
    setInquiryText,
    parsedInquiry,
    fairPriceBreakdown,
    selectedOfferId,
    setSelectedOfferId,
    bilingualQuotePreview,
    loadLowballPreset,
    copyQuoteToClipboard,
    sendWhatsAppQuote,
    confirmOrderAndAllocate,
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
    triggerKavyaCounterOffer,
    approveRescuePlan,
    goldenSampleImageUrl: ONDC_BAG_IMAGE,
    day2SampleImageUrl,
    selectedQaMemberId,
    setSelectedQaMemberId,
    reworkFixerId,
    setReworkFixerId,
    reworkSplit,
    loadDay2SamplePreset,
    uploadDay2SampleFile,
    approveMemberDay2Batch,
    requestMemberDay2Rework,
    bomBillImageUrl,
    bomAudit,
    leaderVoiceAttached,
    leaderVoiceTranscript,
    setLeaderVoiceTranscript,
    ledgerEntries,
    isLedgerChainValid,
    payoutRows,
    quorumState,
    activeDispute,
    lokOsModalOpen,
    setLokOsModalOpen,
    lokOsVoucher,
    loadClothBillPreset,
    uploadBomBillFile,
    attachLeaderVarianceVoice,
    addLinkedAdjustment,
    resolveDisputeAndRerequest,
    downloadUpiBatchCsv,
    downloadLedgerCsv,
    downloadLedgerJson,
    simChatBubbles,
    sendSimWhatsappMessage,
    triggerSimQuickScenario,
    triggerIvrDtmf,
    lastIvrAudioFeedback,
    recordSpeakerphoneQuorum,
  };

  return (
    <SakhiFlowPwaContext.Provider value={value}>{children}</SakhiFlowPwaContext.Provider>
  );
};

export function useSakhiFlowPwa(): SakhiFlowPwaContextValue {
  const ctx = useContext(SakhiFlowPwaContext);
  if (!ctx) {
    throw new Error('useSakhiFlowPwa must be used within SakhiFlowPwaProvider');
  }
  return ctx;
}
