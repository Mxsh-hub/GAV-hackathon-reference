import { API_ENV_BASE_URLS, buildEndpointUrl } from './endpoints';
import { CraftProfile, OrderProposal } from '../types/sutra';
import {
  computePricingTiers,
  evaluateDealerOffer,
  EvaluatedOfferResult,
  PricingCalculationInput,
  PricingCalculationResult,
} from '../utils/sutraLogic';

/**
 * Open API client adapter for SUTRA frontend.
 * When Backend / Database / AI-ML developers configure VITE_*_API_URL in .env,
 * requests automatically call their live endpoints. When left unconfigured,
 * deterministic client-side logic runs seamlessly so the frontend stays testable.
 */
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
    if (!res.ok) return null;
    return (await res.json()) as TResponse;
  } catch {
    return null;
  }
}

export const sutraApi = {
  async notifyMemberInbound(payload: {
    craftId: string;
    senderPhone: string;
    text: string;
    messageType: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/v1/whatsapp/member/inbound',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },

  async evaluateDealerNegotiation(params: {
    craft: CraftProfile;
    text: string;
    floor: number;
    wholesale: number;
    currentProposal: OrderProposal;
    preset?: 'lowball' | 'realistic' | 'custom-dye';
  }): Promise<EvaluatedOfferResult> {
    const live = await postIfConfigured<EvaluatedOfferResult>(
      API_ENV_BASE_URLS.aiml,
      '/api/v1/aiml/negotiator/evaluate',
      {
        craftId: params.craft.id,
        offerText: params.text,
        lockedFloor: params.floor,
        recommendedWholesale: params.wholesale,
      }
    );
    if (live) return live;
    return evaluateDealerOffer(params);
  },

  async submitLeaderDecision(payload: {
    craftId: string;
    decision: 'APPROVE' | 'COUNTER';
    unitPrice: number;
    quantity: number;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/v1/whatsapp/leader/decision',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },

  async runPricingOracle(input: PricingCalculationInput): Promise<PricingCalculationResult> {
    const live = await postIfConfigured<PricingCalculationResult>(
      API_ENV_BASE_URLS.aiml,
      '/api/v1/aiml/pricing/oracle',
      input
    );
    if (live) return live;
    return computePricingTiers(input);
  },

  async generateOndcCatalog(payload: {
    itemId: string;
    fairPriceFloorInr: number;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.aiml,
      '/api/v1/ondc/catalog/generate',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },

  async createOndcOrderIntake(payload: {
    itemId: string;
    quantity: number;
    lockedUnitPrice: number;
    triggerClusterSwarm: boolean;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/v1/ondc/orders/intake',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },

  async dispatchWhatsappWebhook(payload: {
    senderRole: 'buyer' | 'member' | 'leader';
    memberId?: string;
    eventType: string;
    text: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const base = API_ENV_BASE_URLS.whatsappWebhook || API_ENV_BASE_URLS.backend;
    const live = await postIfConfigured(base, '/webhooks/whatsapp', payload);
    return { mode: live ? 'live' : 'open-local' };
  },

  async dispatchIvrDtmfWebhook(payload: {
    memberId: string;
    digit: '1' | '2' | '3';
    orderId: string;
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/webhooks/ivr-dtmf',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },

  async submitSpeakerphoneConsent(payload: {
    orderId: string;
    presentMemberIds: string[];
  }): Promise<{ mode: 'live' | 'open-local' }> {
    const live = await postIfConfigured(
      API_ENV_BASE_URLS.backend,
      '/api/speakerphone/consent',
      payload
    );
    return { mode: live ? 'live' : 'open-local' };
  },
};
