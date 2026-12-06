export type CraftId = 'pochampally-ikat' | 'moradabad-brass' | 'channapatna-toys';

export type ViewMode = 'studio' | 'architecture' | 'research';

export type PhonePersona = 'master' | 'handler';

export type PhoneChannel = 'whatsapp' | 'ivr';

export type AgentTab = 'vision' | 'pricing' | 'negotiator' | 'swarm';

export type VisionStep = 'raw' | 'opencv' | 'sam2';

export type NegotiationState =
  | 'IDLE'
  | 'COUNTERING_LOWBALL'
  | 'CLUSTER_SWARM_CALCULATING'
  | 'AWAITING_ARTISAN_APPROVAL'
  | 'CONTRACT_LOCKED';

export interface HouseholdMember {
  name: string;
  age: number;
  role: string;
  device: string;
  language?: string;
  relation?: string;
}

export interface MarketComp {
  platform: string;
  title: string;
  price: number;
}

export interface ClusterPeer {
  id: string;
  name: string;
  distance: string;
  weeklyCapacity: number;
  status: string;
}

export interface ProvenanceTerm {
  dialectTerm: string;
  script: string;
  giRecord: string;
  meaning: string;
}

export interface CraftProfile {
  id: CraftId;
  craftName: string;
  shortName: string;
  category: string;
  giTag: string;
  clusterLocation: string;
  imageUrl: string;
  makerProceedsShare: number;
  unitLabel: string;
  defaultOrderQty: number;
  noteBox: {
    left: number;
    top: number;
    width: number;
    height: number;
    rotateDeg: number;
  };
  sam2Polygon: string;
  household: {
    masterArtisan: HouseholdMember;
    digitalHandler: HouseholdMember;
  };
  voiceTranscript: {
    originalDialect: string;
    romanized: string;
    englishTranslation: string;
    speechLang: string;
  };
  regionalLabels: {
    languageName: string;
    priceCardHeader: string;
    floorLabel: string;
    wholesaleLabel: string;
    retailLabel: string;
    traderLabel: string;
    approvalTitle: string;
    approveBtn: string;
    changeBtn: string;
  };
  visionCalibration: {
    referenceObject: string;
    scaleFactor: string;
    whiteBalanceShift: string;
    measuredDimensions: string;
    weaveCountDetected: string;
    pixelFidelityScore: string;
    provenanceTerms: ProvenanceTerm[];
  };
  pricingOracle: {
    localTraderOffer: number;
    costBreakdown: {
      rawMaterial: number;
      rawMaterialLabel: string;
      hiddenHouseholdLabor: number;
      hiddenHouseholdLabel: string;
      masterLoomLabor: number;
      masterLoomLabel: string;
      defaultMasterDays: number;
      defaultDailyWage: number;
    };
    walkAwayFloor: number;
    recommendedWholesale: number;
    recommendedRetail: number;
    marketComps: MarketComp[];
  };
  capacityAndSwarm: {
    singleLoomWeeklyCapacity: number;
    advanceRequiredPercent: number;
    clusterPeers: ClusterPeer[];
  };
}

export interface ChatMessage {
  id: string;
  sender: 'buyer' | 'agent' | 'system';
  text: string;
  timestamp: string;
  tag?: string;
  canSendToArtisan?: boolean;
}

export interface ClusterAllocation {
  householdName: string;
  distance: string;
  units: number;
  makerQrId: string;
  payoutShare: number;
  isPrimary: boolean;
}

export interface ProposedTerms {
  unitPrice: number;
  quantity: number;
  deadlineDays: number;
  advancePercent: number;
  advanceAmount: number;
  totalValue: number;
  clusterSplit: ClusterAllocation[];
  buyerNote: string;
  handmadeVarianceAccepted: boolean;
}

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  agent: 'Vision' | 'Oracle' | 'Negotiator' | 'Swarm' | 'Artisan HITL' | 'UPI Escrow';
  message: string;
  status: 'verified' | 'guardrail' | 'action' | 'alert';
}

export interface FieldResearchItem {
  id: string;
  number: string;
  question: string;
  fieldFinding: string;
  designSolution: string;
  metricProof: string;
  targetPaneAction: {
    label: string;
    persona?: PhonePersona;
    channel?: PhoneChannel;
    agentTab?: AgentTab;
  };
}
