import { API_ENV_BASE_URLS } from './endpoints.ts';
import { requestJson } from './apiClient.ts';
import type { ClusterAllocation, CraftProfile, OrderProposal, VisionMode } from '../types/sutra.ts';
import {
  computeFairPriceFloor,
  evaluateCapacityAndSwarm,
  GOLDEN_SAMPLE_BAG_COST,
  buildBecknCatalogJson,
} from '../utils/ondcBridgeLogic.ts';
import {
  computePricingTiers,
  evaluateDealerOffer,
  type EvaluatedOfferResult,
  type PricingCalculationInput,
  type PricingCalculationResult,
} from '../utils/sutraLogic.ts';

export interface MemberInboundResponse {
  mode: 'live' | 'open-local';
  ackText?: string;
  eventId?: string;
}

export interface LeaderDecisionResponse {
  mode: 'live' | 'open-local';
  escrowStatus?: string;
  advanceAmountInr?: number;
}

export interface PricingOracleResponse extends PricingCalculationResult {
  mode: 'live' | 'open-local';
  ragNorms?: Record<string, unknown>;
}

export interface VisionCalibrationResponse {
  mode: 'live' | 'open-local';
  pipelineMode: VisionMode;
  preserveOriginalCraftPixels: boolean;
  vision: CraftProfile['vision'];
  normalizedUrl?: string | null;
}

export interface OndcCatalogResponse {
  mode: 'live' | 'open-local';
  catalog: Record<string, unknown>;
}

export interface OndcOrderIntakeResponse {
  mode: 'live' | 'open-local';
  orderId: string;
  quantity: number;
  lockedUnitPrice: number;
  floorProtected: boolean;
  totalInr: number;
  routingMode: 'SINGLE_SHG_ALLOCATION' | 'CLUSTER_SWARM';
  shgsRequired: number;
  womenEngaged: number;
  autoPaused: boolean;
}

export interface CraftsDbResponse {
  mode: 'live' | 'open-local';
  crafts: Partial<CraftProfile>[];
  members?: unknown[];
  norms?: Record<string, unknown>;
}

export interface ClusterLedgerResponse {
  mode: 'live' | 'open-local';
  clusterId: string;
  clusterSplit?: ClusterAllocation[];
  escrow?: Record<string, unknown>;
  ledgerEntries?: unknown[];
}

export const sutraApi = {
  async fetchCrafts(): Promise<CraftsDbResponse> {
    const res = await requestJson<{
      crafts: Partial<CraftProfile>[];
      members?: unknown[];
      norms?: Record<string, unknown>;
    }>(API_ENV_BASE_URLS.database || API_ENV_BASE_URLS.backend, '/api/v1/db/crafts');
    if (res.ok && Array.isArray(res.data.crafts)) {
      return {
        mode: 'live',
        crafts: res.data.crafts,
        members: res.data.members,
        norms: res.data.norms,
      };
    }
    return { mode: 'open-local', crafts: [] };
  },

  async fetchClusterLedger(clusterId: string): Promise<ClusterLedgerResponse> {
    const res = await requestJson<{
      clusterId: string;
      clusterSplit?: ClusterAllocation[];
      escrow?: Record<string, unknown>;
      ledgerEntries?: unknown[];
    }>(
      API_ENV_BASE_URLS.database || API_ENV_BASE_URLS.backend,
      `/api/v1/db/shg/${encodeURIComponent(clusterId)}/ledger`
    );
    if (res.ok) {
      return {
        mode: 'live',
        clusterId: res.data.clusterId ?? clusterId,
        clusterSplit: res.data.clusterSplit,
        escrow: res.data.escrow,
        ledgerEntries: res.data.ledgerEntries,
      };
    }
    return { mode: 'open-local', clusterId };
  },

  async persistOrderEscrow(
    orderId: string,
    payload: {
      escrowStatus: string;
      advanceAmountInr: number;
      makerQrCount: number;
      varianceAccepted?: boolean;
      indiapostLotId?: string;
    }
  ): Promise<{ mode: 'live' | 'open-local'; updatedAt?: string }> {
    const res = await requestJson<{ updatedAt?: string }>(
      API_ENV_BASE_URLS.database || API_ENV_BASE_URLS.backend,
      `/api/v1/db/orders/${encodeURIComponent(orderId)}/escrow`,
      { method: 'PATCH', body: payload }
    );
    return res.ok ? { mode: 'live', updatedAt: res.data.updatedAt } : { mode: 'open-local' };
  },

  async calibrateVision(params: {
    craft: CraftProfile;
    mode: VisionMode;
    preserveOriginalCraftPixels?: boolean;
  }): Promise<VisionCalibrationResponse> {
    const res = await requestJson<{
      pipelineMode?: VisionMode;
      preserveOriginalCraftPixels?: boolean;
      vision?: CraftProfile['vision'];
      normalizedUrl?: string | null;
    }>(API_ENV_BASE_URLS.aiml || API_ENV_BASE_URLS.backend, '/api/v1/aiml/vision/calibrate', {
      method: 'POST',
      body: {
        craftId: params.craft.id,
        mode: params.mode,
        preserveOriginalCraftPixels: params.preserveOriginalCraftPixels ?? true,
      },
    });
    if (res.ok && res.data.vision) {
      return {
        mode: 'live',
        pipelineMode: res.data.pipelineMode ?? params.mode,
        preserveOriginalCraftPixels: res.data.preserveOriginalCraftPixels ?? true,
        vision: res.data.vision,
        normalizedUrl: res.data.normalizedUrl,
      };
    }
    return {
      mode: 'open-local',
      pipelineMode: params.mode,
      preserveOriginalCraftPixels: true,
      vision: params.craft.vision,
    };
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

  async evaluateDealerNegotiation(params: {
    craft: CraftProfile;
    text: string;
    floor: number;
    wholesale: number;
    currentProposal: OrderProposal;
    preset?: 'lowball' | 'realistic' | 'custom-dye';
  }): Promise<EvaluatedOfferResult & { mode: 'live' | 'open-local' }> {
    const aimlBase = API_ENV_BASE_URLS.aiml || API_ENV_BASE_URLS.backend;
    const res = await requestJson<EvaluatedOfferResult>(
      aimlBase,
      '/api/v1/aiml/negotiator/evaluate',
      {
        method: 'POST',
        body: {
          craftId: params.craft.id,
          offerText: params.text,
          lockedFloor: params.floor,
          recommendedWholesale: params.wholesale,
          preset: params.preset,
          currentProposal: params.currentProposal,
        },
        timeoutMs: 12000,
      }
    );
    if (res.ok && res.data.proposal && res.data.replyText) {
      return { ...res.data, mode: 'live' };
    }
    return { ...evaluateDealerOffer(params), mode: 'open-local' };
  },

  async submitLeaderDecision(payload: {
    orderId?: string;
    craftId: string;
    decision: 'APPROVE' | 'COUNTER';
    unitPrice: number;
    quantity: number;
  }): Promise<LeaderDecisionResponse> {
    const res = await requestJson<{ escrowStatus?: string; advanceAmountInr?: number }>(
      API_ENV_BASE_URLS.backend,
      '/api/v1/whatsapp/leader/decision',
      { method: 'POST', body: payload }
    );
    if (res.ok) {
      return {
        mode: 'live',
        escrowStatus: res.data.escrowStatus,
        advanceAmountInr: res.data.advanceAmountInr,
      };
    }
    return { mode: 'open-local' };
  },

  async runPricingOracle(
    input: PricingCalculationInput & { craftId?: string }
  ): Promise<PricingOracleResponse> {
    const res = await requestJson<PricingCalculationResult & { ragNorms?: Record<string, unknown> }>(
      API_ENV_BASE_URLS.aiml || API_ENV_BASE_URLS.backend,
      '/api/v1/aiml/pricing/oracle',
      { method: 'POST', body: input }
    );
    if (res.ok && typeof res.data.floor === 'number') {
      return { ...res.data, mode: 'live' };
    }
    return { ...computePricingTiers(input), mode: 'open-local' };
  },

  async generateOndcCatalog(payload: {
    itemId: string;
    fairPriceFloorInr: number;
    priceInr?: number;
    availableQty?: number;
    shgName?: string;
    cityCode?: string;
    isPaused?: boolean;
  }): Promise<OndcCatalogResponse> {
    const res = await requestJson<{ catalog?: Record<string, unknown> }>(
      API_ENV_BASE_URLS.aiml || API_ENV_BASE_URLS.backend,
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
  }): Promise<OndcOrderIntakeResponse> {
    const res = await requestJson<{
      orderId: string;
      quantity: number;
      lockedUnitPrice: number;
      floorProtected: boolean;
      totalInr: number;
      routingMode: 'SINGLE_SHG_ALLOCATION' | 'CLUSTER_SWARM';
      shgsRequired: number;
      womenEngaged: number;
      autoPaused: boolean;
    }>(API_ENV_BASE_URLS.backend, '/api/v1/ondc/orders/intake', {
      method: 'POST',
      body: {
        itemId: payload.itemId,
        quantity: payload.quantity,
        lockedUnitPrice: payload.lockedUnitPrice,
        triggerClusterSwarm: payload.triggerClusterSwarm,
        ...(payload.committedUnits !== undefined ? { committedUnits: payload.committedUnits } : {}),
      },
    });
    if (res.ok && res.data.orderId) {
      return { mode: 'live', ...res.data };
    }
    const cap = evaluateCapacityAndSwarm({
      shgWomenCount: 15,
      weeklyCapacityPerWoman: 12,
      committedUnits: payload.committedUnits ?? 108,
      incomingOrderQty: payload.quantity,
    });
    return {
      mode: 'open-local',
      orderId: `ONDC-${Math.floor(1000 + Math.random() * 9000)}`,
      quantity: payload.quantity,
      lockedUnitPrice: payload.lockedUnitPrice,
      floorProtected: true,
      totalInr: payload.quantity * payload.lockedUnitPrice,
      routingMode: cap.routingMode,
      shgsRequired: cap.shgsRequired,
      womenEngaged: cap.womenEngaged,
      autoPaused: cap.listingAutoPaused,
    };
  },

  async dispatchWhatsappWebhook(payload: {
    senderRole: 'buyer' | 'member' | 'leader';
    memberId?: string;
    orderId?: string;
    eventType: string;
    text: string;
    voiceNoteUrl?: string;
  }): Promise<{ mode: 'live' | 'open-local'; data?: Record<string, unknown> }> {
    const base = API_ENV_BASE_URLS.whatsappWebhook || API_ENV_BASE_URLS.backend;
    const res = await requestJson<Record<string, unknown>>(base, '/webhooks/whatsapp', {
      method: 'POST',
      body: {
        senderRole: payload.senderRole,
        memberId: payload.memberId,
        orderId: payload.orderId,
        eventType: payload.eventType,
        text: payload.text,
        voice_note_url: payload.voiceNoteUrl,
      },
    });
    return res.ok ? { mode: 'live', data: res.data } : { mode: 'open-local' };
  },

  async dispatchIvrDtmfWebhook(payload: {
    memberId: string;
    digit: '1' | '2' | '3';
    orderId: string;
    voiceNoteUrl?: string;
    batchId?: string;
  }): Promise<{ mode: 'live' | 'open-local'; data?: Record<string, unknown> }> {
    const res = await requestJson<Record<string, unknown>>(
      API_ENV_BASE_URLS.backend,
      '/webhooks/ivr-dtmf',
      {
        method: 'POST',
        body: {
          memberId: payload.memberId,
          digit: payload.digit,
          orderId: payload.orderId,
          voiceNoteUrl: payload.voiceNoteUrl,
          batchId: payload.batchId,
        },
      }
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
