export type CraftId = 'pochampally-ikat' | 'moradabad-brass' | 'channapatna-toys';

export type PageRoute = 'home' | 'pwa' | 'sandboxes' | 'orchestration' | 'storefront';

export type SandboxRole = 'member' | 'leader' | 'dealer';

export type AgentStage = 'vision' | 'pricing' | 'negotiator' | 'swarm';

export type VisionMode = 'raw' | 'opencv' | 'isolate';

export type NegotiationState =
  | 'IDLE'
  | 'LOWBALL_BLOCKED'
  | 'SWARM_QUOTED'
  | 'AWAITING_CLUSTER_CAPACITY'
  | 'AWAITING_LEADER_APPROVAL'
  | 'CONTRACT_LOCKED'
  | 'COUNTERED';

export type EndpointTeam = 'Backend' | 'Database' | 'AI / ML';

export interface OpenEndpointSpec {
  id: string;
  team: EndpointTeam;
  method: 'GET' | 'POST' | 'PATCH';
  path: string;
  envVar: string;
  purpose: string;
  samplePayload?: Record<string, unknown>;
}

export interface PersonaProfile {
  name: string;
  roleLabel: string;
  phone: string;
  location: string;
  language: string;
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
  category: 'Handloom' | 'Metal Craft' | 'Wood & Lac';
  giCode: string;
  giTag: string;
  originCity: string;
  clusterLocation: string;
  workshopImageUrl: string;
  makerProceedsShare: number;
  unitLabel: string;
  moq: number;
  defaultOrderQty: number;
  leadTimeDays: number;
  conciseSummary: string;
  noteBox: {
    left: number;
    top: number;
    width: number;
    height: number;
    rotateDeg: number;
  };
  personas: {
    member: PersonaProfile;
    leader: PersonaProfile;
    dealer: PersonaProfile;
  };
  voiceNote: {
    dialectScript: string;
    englishTranslation: string;
    speechLang: string;
    durationLabel: string;
  };
  vision: {
    scaleFactor: string;
    whiteBalanceShift: string;
    dimensions: string;
    craftMetric: string;
    provenanceTerms: ProvenanceTerm[];
  };
  pricing: {
    localTraderOffer: number;
    rawMaterial: number;
    rawMaterialLabel: string;
    hiddenHouseholdLabor: number;
    hiddenHouseholdLabel: string;
    defaultMasterDays: number;
    defaultDailyWage: number;
    walkAwayFloor: number;
    recommendedWholesale: number;
    recommendedRetail: number;
    marketComps: MarketComp[];
  };
  swarm: {
    singleMemberWeeklyCapacity: number;
    advanceRequiredPercent: number;
    peers: ClusterPeer[];
  };
}

export interface ClusterAllocation {
  householdName: string;
  distance: string;
  units: number;
  makerQrId: string;
  sharePercent: number;
  payoutInr: number;
  isPrimary: boolean;
}

export interface OrderProposal {
  unitPrice: number;
  quantity: number;
  deadlineDays: number;
  advancePercent: number;
  advanceAmount: number;
  totalValue: number;
  clusterSplit: ClusterAllocation[];
  varianceAccepted: boolean;
  dealerNote: string;
}

export interface WhatsAppMessage {
  id: string;
  direction: 'outgoing' | 'incoming' | 'system';
  senderLabel: string;
  timestamp: string;
  text: string;
  kind?:
    | 'text'
    | 'media-capture'
    | 'voice-note'
    | 'price-card'
    | 'approval-request'
    | 'escrow-dispatch'
    | 'dealer-quote';
  imageUrl?: string;
  caption?: string;
  actionTag?: string;
  canDispatchToLeader?: boolean;
}
