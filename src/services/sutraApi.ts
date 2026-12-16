import { API_ENV_BASE_URLS, buildEndpointUrl } from './endpoints';
import {
  ClusterAllocation,
  CraftProfile,
  NegotiationState,
  OrderProposal,
  VisionMode,
} from '../types/sutra';
import {
  EvaluatedOfferResult,
  PricingCalculationInput,
  PricingCalculationResult,
} from '../utils/sutraLogic';

export interface PricingOracleResponse extends PricingCalculationResult {
  order_id: string;
  entry_hash: string;
}

export interface ClusterLedgerSnapshot {
  cluster_id: string;
  members: { id: string; name: string; capacity_qty: number }[];
  order: {
    order_id: string;
    quantity: number;
    unit_price_inr: number;
    status: string;
    negotiation_state: NegotiationState | null;
    leader_decision: 'none' | 'pending' | 'approved' | 'countered';
    proposal: OrderProposal | null;
    model_status: 'online' | 'unavailable' | null;
    model_summary: string | null;
    allocations: (ClusterAllocation & { memberId: string; capacityQty: number })[];
  } | null;
  ledger: { id: number; entry_type: string; entry_hash: string }[];
}

export interface NegotiationResponse extends EvaluatedOfferResult {
  order_id: string;
  entry_hash: string;
  model_status: 'online' | 'unavailable';
  model_summary: string;
}

export interface VisionNormalizationResult {
  accepted: boolean;
  mode: VisionMode;
  status: string;
  entry_hash: string;
  raw_url: string;
  normalized_url: string;
  width: number;
  height: number;
  white_balance_applied: boolean;
  clahe_applied: boolean;
  isolation_applied: boolean;
  clahe_clip_limit?: number;
  color_temp_shift_k?: number;
  contrast_gain_pct?: number;
  foreground_pct?: number;
  scale_calibration?: string;
  color_reference?: 'inr_banknote' | null;
  reference_denomination?: string | null;
  calibration_confidence?: number | null;
  reference_box?: BanknoteReferenceBox | null;
  processing_ms?: number;
}

export type BanknoteDenomination = '10' | '20' | '50' | '100' | '200' | '500' | '2000';

export interface BanknoteReferenceBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface VisionAllModesResult {
  accepted: boolean;
  status: string;
  craft_id: string;
  filename?: string;
  width: number;
  height: number;
  entry_hash: string;
  results: Record<VisionMode, Omit<VisionNormalizationResult, 'accepted' | 'status' | 'entry_hash'>>;
}

export interface OndcOrderIntakeResponse {
  mode: 'live';
  orderId: string;
  itemId: string;
  quantity: number;
  lockedUnitPrice: number;
  totalInr: number;
  routingMode: 'CLUSTER_SWARM' | 'DIRECT';
  autoPaused: boolean;
  entryHash?: string;
  allocationStatus?: 'ALLOCATED' | 'AWAITING_PEER_CAPACITY';
}

export interface LeaderDealerChatResponse {
  accepted: boolean;
  order_id: string;
  dealer_name: string;
  dealer_reply: string;
  suggested_unit_price: number;
  suggested_quantity: number;
  suggested_days: number;
  entry_hash: string;
}

async function postIfConfigured<TResponse>(
  baseUrl: string,
  path: string,
  payload: unknown
): Promise<TResponse | null> {
  const url = buildEndpointUrl(baseUrl, path);
  if (!url) return null;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = await res.text();
      } catch {
        detail = '';
      }
      console.error(`[Sutra API] POST ${url} failed: ${res.status} ${res.statusText}${detail ? ` - ${detail}` : ''}`);
      return null;
    }
    return (await res.json()) as TResponse;
  } catch (error) {
    console.error(`[Sutra API] POST ${url} failed:`, error);
    return null;
  }
}

async function postFormIfConfigured<TResponse>(
  baseUrl: string,
  path: string,
  form: FormData
): Promise<TResponse | null> {
  const url = buildEndpointUrl(baseUrl, path);
  if (!url) return null;
  try {
    const res = await fetch(url, { method: 'POST', body: form });
    if (!res.ok) {
      let detail = '';
      try {
        detail = await res.text();
      } catch {
        detail = '';
      }
      console.error(`[Sutra API] POST ${url} failed: ${res.status} ${res.statusText}${detail ? ` - ${detail}` : ''}`);
      return null;
    }
    return (await res.json()) as TResponse;
  } catch (error) {
    console.error(`[Sutra API] POST ${url} failed:`, error);
    return null;
  }
}

async function getIfConfigured<TResponse>(baseUrl: string, path: string): Promise<TResponse | null> {
  const url = buildEndpointUrl(baseUrl, path);
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as TResponse;
  } catch {
    return null;
  }
}

async function postRequired<TResponse>(
  path: string,
  payload: unknown,
  signal?: AbortSignal
): Promise<TResponse> {
  const url = buildEndpointUrl(API_ENV_BASE_URLS.backend, path);
  if (!url) {
    const error = new Error('VITE_BACKEND_API_URL is not configured');
    console.error(`[Sutra API] POST ${path} failed:`, error);
    throw error;
  }
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    if (!response.ok) {
      const detail = await response.text();
      const error = new Error(
        `${response.status} ${response.statusText}${detail ? ` - ${detail}` : ''}`
      );
      console.error(`[Sutra API] POST ${url} failed:`, error);
      throw error;
    }
    return (await response.json()) as TResponse;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      console.error(`[Sutra API] POST ${url} failed:`, error);
    }
    throw error;
  }
}

async function getRequired<TResponse>(path: string, signal?: AbortSignal): Promise<TResponse> {
  const url = buildEndpointUrl(API_ENV_BASE_URLS.backend, path);
  if (!url) {
    const error = new Error('VITE_BACKEND_API_URL is not configured');
    console.error(`[Sutra API] GET ${path} failed:`, error);
    throw error;
  }
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) {
      const detail = await response.text();
      const error = new Error(
        `${response.status} ${response.statusText}${detail ? ` - ${detail}` : ''}`
      );
      console.error(`[Sutra API] GET ${url} failed:`, error);
      throw error;
    }
    return (await response.json()) as TResponse;
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      console.error(`[Sutra API] GET ${url} failed:`, error);
    }
    throw error;
  }
}

export const sutraApi = {
  async getSystemHealth(): Promise<{
    status: string;
    database: string;
    openrouter_configured: boolean;
    gemini_configured: boolean;
  } | null> {
    return getIfConfigured(API_ENV_BASE_URLS.backend, '/health');
  },

  async normalizeVisionImage(
    file: File,
    mode: VisionMode,
    craftId: string,
    signal?: AbortSignal,
    options?: {
      claheClip?: number;
      whiteBalance?: boolean;
      referenceBox?: BanknoteReferenceBox;
      referenceDenomination?: BanknoteDenomination;
    }
  ): Promise<VisionNormalizationResult> {
    const url = buildEndpointUrl(
      API_ENV_BASE_URLS.backend,
      '/api/v1/aiml/vision/calibrate'
    );
    if (!url) {
      const error = new Error('VITE_BACKEND_API_URL is not configured');
      console.error('[Sutra API] Vision image upload failed:', error);
      throw error;
    }

    const form = new FormData();
    form.set('file', file);
    form.set('mode', mode);
    form.set('craftId', craftId);
    if (options?.claheClip !== undefined) form.set('claheClip', String(options.claheClip));
    if (options?.whiteBalance !== undefined) form.set('whiteBalance', String(options.whiteBalance));
    form.set('colorReference', 'inr_banknote');
    if (options?.referenceDenomination) {
      form.set('referenceDenomination', options.referenceDenomination);
    }
    if (options?.referenceBox) {
      form.set('referenceBoxLeft', String(options.referenceBox.left));
      form.set('referenceBoxTop', String(options.referenceBox.top));
      form.set('referenceBoxWidth', String(options.referenceBox.width));
      form.set('referenceBoxHeight', String(options.referenceBox.height));
    }

    try {
      const response = await fetch(url, { method: 'POST', body: form, signal });
      if (!response.ok) {
        const detail = await response.text();
        console.error(
          `[Sutra API] POST ${url} failed: ${response.status} ${response.statusText}${detail ? ` - ${detail}` : ''}`
        );
        throw new Error(`Image normalization failed (${response.status})`);
      }
      return (await response.json()) as VisionNormalizationResult;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        console.error(`[Sutra API] POST ${url} failed:`, error);
      }
      throw error;
    }
  },

  async normalizeVisionAllModes(
    file: File,
    craftId: string,
    options?: {
      claheClip?: number;
      whiteBalance?: boolean;
      referenceBox?: BanknoteReferenceBox;
      referenceDenomination?: BanknoteDenomination;
    },
    signal?: AbortSignal
  ): Promise<VisionAllModesResult> {
    const url = buildEndpointUrl(
      API_ENV_BASE_URLS.backend,
      '/api/v1/aiml/vision/calibrate-all'
    );
    if (!url) {
      throw new Error('VITE_BACKEND_API_URL is not configured');
    }
    const form = new FormData();
    form.set('file', file);
    form.set('craftId', craftId);
    if (options?.claheClip !== undefined) form.set('claheClip', String(options.claheClip));
    if (options?.whiteBalance !== undefined) form.set('whiteBalance', String(options.whiteBalance));
    form.set('colorReference', 'inr_banknote');
    if (options?.referenceDenomination) {
      form.set('referenceDenomination', options.referenceDenomination);
    }
    if (options?.referenceBox) {
      form.set('referenceBoxLeft', String(options.referenceBox.left));
      form.set('referenceBoxTop', String(options.referenceBox.top));
      form.set('referenceBoxWidth', String(options.referenceBox.width));
      form.set('referenceBoxHeight', String(options.referenceBox.height));
    }

    const response = await fetch(url, { method: 'POST', body: form, signal });
    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`3-mode image normalization failed (${response.status})${detail ? ` - ${detail}` : ''}`);
    }
    return (await response.json()) as VisionAllModesResult;
  },

  async lockPwaOrder(payload: {
    orderId: string;
    product: string;
    quantity: number;
    unitPricePaise: number;
    buyerOfferPaise: number;
    deadlineDays: number;
    selectedOfferId: 'A' | 'B' | 'C';
    allocations: { memberId: string; assignedBags: number; clothMeters: number; pieceRatePaise: number }[];
  }): Promise<{ order_id: string; status: string; entry_hash: string } | null> {
    return postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/orders/lock', payload);
  },

  async reportPwaShortfall(payload: {
    orderId: string;
    memberId: string;
    deliverableBags: number;
    unusedClothMeters: number;
    reason: string;
  }): Promise<{ rescue_id: number; deficit_qty: number; state: string } | null> {
    return postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/rescue/report-shortfall', payload);
  },

  async approvePwaRescue(payload: {
    orderId: string;
    rescueId: number;
    sourceDeliverableBags?: number;
    peerAllocations?: { memberId: string; extraBags: number; clothMeters: number }[];
  }): Promise<{ rescue_id: number; state: string; entry_hash?: string } | null> {
    return postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/rescue/approve', payload);
  },

  async submitPwaQaSample(payload: {
    orderId: string;
    memberId: string;
    file: File;
    locale: string;
  }): Promise<{
    qa_id: number;
    raw_url: string;
    normalized_url: string;
    comparison_url: string;
    similarity_score: number;
    similarity_pct: number;
    status: string;
    feedback: string;
  } | null> {
    const form = new FormData();
    form.set('orderId', payload.orderId);
    form.set('memberId', payload.memberId);
    form.set('locale', payload.locale);
    form.set('file', payload.file);
    return postFormIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/qa/sample', form);
  },

  async submitPwaQaVerdict(payload: {
    orderId: string;
    memberId: string;
    verdict: 'APPROVE' | 'REQUEST_REWORK';
    fixerId?: string;
    fixerCreditPaise?: number;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/qa/verdict', payload);
    return { mode: live ? 'live' : 'open-local' };
  },

  async submitPwaLedgerExpense(payload: {
    orderId: string;
    category: string;
    vendor?: string;
    item?: string;
    amountRupees?: number;
    expectedNormRupees?: number;
    file?: File;
  }): Promise<{
    entry_id: number;
    entry_hash: string;
    vendor: string;
    item: string;
    billed_paise: number;
    expected_norm_paise: number;
    variance_paise: number;
    variance_pct: number;
    variance_status: 'OK' | 'VARIANCE_REVIEW';
    raw_url: string | null;
    normalized_url: string | null;
  } | null> {
    if (payload.file) {
      const form = new FormData();
      form.set('orderId', payload.orderId);
      form.set('category', payload.category);
      if (payload.vendor) form.set('vendor', payload.vendor);
      if (payload.item) form.set('item', payload.item);
      if (payload.amountRupees !== undefined) form.set('amountRupees', String(payload.amountRupees));
      if (payload.expectedNormRupees !== undefined) {
        form.set('expectedNormRupees', String(payload.expectedNormRupees));
      }
      form.set('file', payload.file);
      return postFormIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/ledger/expense', form);
    }
    return postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/ledger/expense', payload);
  },

  async appendPwaLedgerEntry(payload: {
    orderId: string;
    parentEntryId?: number;
    entryType: 'MATERIAL_EXPENSE' | 'ADJUSTMENT';
    amountPaise: number;
    description: string;
    voiceTranscript?: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/ledger/entry', payload);
    return { mode: live ? 'live' : 'open-local' };
  },

  async classifyPwaVoice(payload: { text: string }): Promise<{
    language: 'Hindi' | 'English' | 'Kannada';
    locale: 'hi-IN' | 'en-IN' | 'kn-IN';
  } | null> {
    return postIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/voice/classify', payload);
  },

  async transcribePwaAudio(
    file: File,
    hintLanguage?: 'Hindi' | 'English' | 'Kannada'
  ): Promise<{
    transcript: string;
    language: 'Hindi' | 'English' | 'Kannada';
    locale: 'hi-IN' | 'en-IN' | 'kn-IN';
    audio_url?: string;
  } | null> {
    const form = new FormData();
    form.set('file', file);
    if (hintLanguage) form.set('hintLanguage', hintLanguage);
    return postFormIfConfigured(API_ENV_BASE_URLS.backend, '/api/v1/pwa/voice/transcribe', form);
  },

  async notifyMemberInbound(payload: {
    craftId: string;
    senderPhone: string;
    text: string;
    messageType: string;
    orderId?: string;
  }): Promise<MemberInboundResponse> {
    const res = await requestJson<{ ackText?: string; eventId?: string }>(
      API_ENV_BASE_URLS.backend,
      '/api/v1/whatsapp/member/inbound',
      { method: 'POST', body: payload }
    );
    if (res.ok) {
      return { mode: 'live', ackText: res.data.ackText, eventId: res.data.eventId };
    }
    return { mode: 'open-local' };
  },

  async sendLeaderDealerChat(payload: {
    craftId: string;
    orderId: string;
    dealerName: string;
    leaderName: string;
    craftName: string;
    unitLabel: string;
    text: string;
    lockedFloor: number;
    recommendedWholesale: number;
    quantity: number;
    deadlineDays: number;
    advancePercent: number;
  }): Promise<LeaderDealerChatResponse | null> {
    return postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/v1/whatsapp/leader/dealer-chat',
      payload
    );
  },

  async evaluateDealerNegotiation(params: {
    craft: CraftProfile;
    text: string;
    floor: number;
    wholesale: number;
    currentProposal: OrderProposal;
    orderId: string;
    pricingInputs: PricingCalculationInput;
    preset?: 'lowball' | 'realistic' | 'custom-dye';
  }): Promise<NegotiationResponse> {
    return postRequired<NegotiationResponse>(
      '/api/v1/aiml/negotiator/evaluate',
      {
        craftId: params.craft.id,
        orderId: params.orderId,
        offerText: params.text,
        lockedFloor: params.floor,
        recommendedWholesale: params.wholesale,
        advancePercent: params.craft.swarm.advanceRequiredPercent,
        makerProceedsShare: params.craft.makerProceedsShare,
        defaultOrderQty: params.craft.defaultOrderQty,
        realisticQuantity: params.craft.id === 'channapatna-toys' ? 45 : 20,
        currentQuantity: params.currentProposal.quantity,
        currentDeadlineDays: params.currentProposal.deadlineDays,
        pricingInputs: params.pricingInputs,
        preset: params.preset,
      }
    );
  },

  async submitLeaderDecision(payload: {
    orderId: string;
    craftId: string;
    decision: 'REQUEST_APPROVAL' | 'APPROVE' | 'COUNTER';
    unitPrice: number;
    quantity: number;
    varianceAccepted?: boolean;
  }): Promise<{
    accepted: boolean;
    order_id: string;
    status: string;
    decision: string;
    entry_hash: string;
  }> {
    return postRequired(
      '/api/v1/whatsapp/leader/decision',
      payload
    );
  },

  async runPricingOracle(
    input: PricingCalculationInput & { orderId: string; craftId: string },
    signal?: AbortSignal
  ): Promise<PricingOracleResponse> {
    return postRequired<PricingOracleResponse>(
      '/api/v1/aiml/pricing/oracle',
      input,
      signal
    );
  },

  async getClusterLedger(clusterId: string, signal?: AbortSignal): Promise<ClusterLedgerSnapshot> {
    return getRequired<ClusterLedgerSnapshot>(
      `/api/v1/db/shg/${encodeURIComponent(clusterId)}/ledger`,
      signal
    );
  },

  async generateOndcCatalog(payload: {
    itemId: string;
    fairPriceFloorInr: number;
    availableQty?: number;
    availableWomen?: number;
    memberCapacities?: unknown[];
    catalogItems?: unknown[];
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/v1/ondc/catalog/generate',
      { method: 'POST', body: payload }
    );
    if (res.ok && res.data.catalog) {
      return { mode: 'live', catalog: res.data.catalog };
    }
    const floor = computeFairPriceFloor(GOLDEN_SAMPLE_BAG_COST).trueFloorInr;
    return {
      mode: 'open-local',
      catalog: buildBecknCatalogJson({
        itemId: payload.itemId,
        name: 'Handwoven SHG Cotton-Jute Tote Bag',
        shortDesc:
          'Handwoven natural cotton-jute tote with indigo border. Isolated Golden Sample (Engine 3), calibrated via ₹10 note.',
        dimensionsCm: '36 × 28 × 12 cm',
        priceInr: payload.priceInr ?? payload.fairPriceFloorInr,
        floorInr: floor,
        availableQty: payload.availableQty ?? 72,
        shgName: payload.shgName ?? 'Pochampally Handloom SHG',
        cityCode: payload.cityCode ?? 'std:040',
        isPaused: payload.isPaused ?? false,
      }),
    };
  },

  async createOndcOrderIntake(payload: {
    itemId: string;
    quantity: number;
    lockedUnitPrice: number;
    triggerClusterSwarm: boolean;
    committedUnits?: number;
    availableWomen?: number;
    memberCapacities?: unknown[];
    catalogItems?: unknown[];
  }): Promise<OndcOrderIntakeResponse> {
    const response = await postRequired<{
      order_id?: unknown;
      orderId?: unknown;
      item_id?: unknown;
      itemId?: unknown;
      quantity?: unknown;
      locked_unit_price_paise?: unknown;
      lockedUnitPrice?: unknown;
      routing_mode?: unknown;
      routingMode?: unknown;
      total_inr?: unknown;
      totalInr?: unknown;
      auto_paused?: unknown;
      autoPaused?: unknown;
      entry_hash?: unknown;
      entryHash?: unknown;
      allocation_status?: unknown;
      allocationStatus?: unknown;
    }>(
      '/api/v1/ondc/orders/intake',
      payload
    );
    if (!response || typeof response !== 'object') {
      throw new Error('The ONDC backend returned an incomplete order response.');
    }
    const orderId = response.order_id ?? response.orderId;
    const itemId = response.item_id ?? response.itemId;
    const quantity = Number(response.quantity);
    const lockedUnitPrice =
      response.locked_unit_price_paise !== undefined
        ? Number(response.locked_unit_price_paise) / 100
        : Number(response.lockedUnitPrice);
    const routingMode = response.routing_mode ?? response.routingMode;
    const totalInr = Number(response.total_inr ?? response.totalInr);
    const autoPaused = response.auto_paused ?? response.autoPaused;
    const entryHash = response.entry_hash ?? response.entryHash;
    const allocationStatus = response.allocation_status ?? response.allocationStatus;
    if (
      typeof orderId !== 'string' ||
      !orderId.trim() ||
      typeof itemId !== 'string' ||
      !itemId.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      !Number.isFinite(lockedUnitPrice) ||
      lockedUnitPrice <= 0 ||
      !Number.isFinite(totalInr) ||
      (routingMode !== 'CLUSTER_SWARM' &&
        routingMode !== 'DIRECT' &&
        routingMode !== 'SINGLE_SHG_ALLOCATION') ||
      typeof autoPaused !== 'boolean' ||
      (entryHash !== undefined && typeof entryHash !== 'string') ||
      (allocationStatus !== undefined &&
        allocationStatus !== 'ALLOCATED' &&
        allocationStatus !== 'AWAITING_PEER_CAPACITY')
    ) {
      throw new Error('The ONDC backend returned an incomplete order response.');
    }
    return {
      mode: 'live',
      orderId,
      itemId,
      quantity,
      lockedUnitPrice,
      totalInr,
      routingMode: routingMode === 'CLUSTER_SWARM' ? 'CLUSTER_SWARM' : 'DIRECT',
      autoPaused,
      entryHash: typeof entryHash === 'string' ? entryHash : undefined,
      allocationStatus:
        allocationStatus === 'ALLOCATED' ||
        allocationStatus === 'AWAITING_PEER_CAPACITY'
          ? allocationStatus
          : undefined,
    };
  },

  async dispatchWhatsappWebhook(payload: {
    senderRole: 'buyer' | 'member' | 'leader';
    memberId?: string;
    orderId?: string;
    eventType: string;
    text: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const base = API_ENV_BASE_URLS.backend;
    const live = await postIfConfigured(base, '/webhooks/whatsapp', payload);
    return { mode: live ? 'live' : 'open-local' };
  },

  async dispatchIvrDtmfWebhook(payload: {
    memberId: string;
    digit: '1' | '2' | '3';
    orderId: string;
    voiceNoteUrl?: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const body =
      payload.digit === '2' && !payload.voiceNoteUrl
        ? { ...payload, voice_note_url: '/uploads/voice/ivr-dispute.ogg' }
        : payload;
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/webhooks/ivr-dtmf',
      body
    );
    return res.ok ? { mode: 'live', data: res.data } : { mode: 'open-local' };
  },

  async submitSpeakerphoneConsent(payload: {
    orderId: string;
    presentMemberIds: string[];
  }): Promise<{ mode: 'live' | 'open-local'; data?: Record<string, unknown> }> {
    const res = await requestJson<Record<string, unknown>>(
      API_ENV_BASE_URLS.backend,
      '/api/speakerphone/consent',
      { method: 'POST', body: payload }
    );
    return res.ok ? { mode: 'live', data: res.data } : { mode: 'open-local' };
  },
};
