import type { OpenEndpointSpec } from '../types/sutra.ts';

export const DEFAULT_BACKEND_URL = 'http://localhost:8000';

const defaultBackendBase =
  (import.meta.env?.VITE_BACKEND_API_URL as string | undefined)?.trim() || DEFAULT_BACKEND_URL;

export const API_ENV_BASE_URLS = {
  backend: (import.meta.env?.VITE_BACKEND_API_URL as string | undefined)?.trim()
    || (import.meta.env?.DEV ? 'http://localhost:8000' : ''),
  database: (import.meta.env?.VITE_DATABASE_API_URL as string | undefined)?.trim()
    || (import.meta.env?.DEV ? 'http://localhost:8000' : ''),
  aiml: (import.meta.env?.VITE_AIML_API_URL as string | undefined)?.trim()
    || (import.meta.env?.DEV ? 'http://localhost:8000' : ''),
  whatsappWebhook: (import.meta.env?.VITE_WHATSAPP_WEBHOOK_URL as string | undefined)?.trim()
    || (import.meta.env?.DEV ? 'http://localhost:8000' : ''),
} as const;

export const OPEN_ENDPOINTS: OpenEndpointSpec[] = [
  // Backend Team Endpoints
  {
    id: 'wa-member-webhook',
    team: 'Backend',
    method: 'POST',
    path: '/api/v1/whatsapp/member/inbound',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Ingest SHG Member WhatsApp craft photo, dialect audio note, and batch readiness messages.',
    samplePayload: {
      craftId: 'pochampally-ikat',
      senderPhone: '+919848011212',
      messageType: 'media_capture',
      text: 'Batch of 12 silk dupattas ready with ₹100 reference note',
    },
  },
  {
    id: 'wa-leader-decision',
    team: 'Backend',
    method: 'POST',
    path: '/api/v1/whatsapp/leader/decision',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Submit SHG Leader approval or counter-offer to lock or renegotiate bulk orders and trigger UPI Escrow.',
    samplePayload: {
      orderId: 'ORD-2026-004',
      decision: 'APPROVE',
      unitPrice: 3450,
      quantity: 30,
    },
  },
  {
    id: 'wa-dealer-message',
    team: 'Backend',
    method: 'POST',
    path: '/api/v1/whatsapp/dealer/negotiate',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Route B2B Dealer WhatsApp inquiries and bulk purchase offers to the negotiation orchestrator.',
    samplePayload: {
      craftId: 'pochampally-ikat',
      dealerPhone: '+919820477100',
      offerText: 'Need 20 dupattas in 14 days at wholesale rate',
    },
  },
  {
    id: 'ondc-order-intake',
    team: 'Backend',
    method: 'POST',
    path: '/api/v1/ondc/orders/intake',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Ingest incoming ONDC / eSaras retail or bulk orders into SakhiFlow (Engine 2 Allocation or Cluster Swarm + Auto-Stock Capacity Sync).',
    samplePayload: {
      itemId: 'SHG-BAG-001',
      quantity: 500,
      lockedUnitPrice: 79,
      triggerClusterSwarm: true,
    },
  },
  {
    id: 'ondc-auto-catalog',
    team: 'AI / ML',
    method: 'POST',
    path: '/api/v1/ondc/catalog/generate',
    envVar: 'VITE_AIML_API_URL',
    purpose: 'Generate Beckn-ready ONDC listing from Engine 3 Golden Sample photo, ₹10 note dimensions, and Engine 1 FairPrice floor.',
    samplePayload: {
      itemId: 'SHG-BAG-001',
      fairPriceFloorInr: 79,
      scaleReference: 'INR_10_NOTE',
    },
  },
  {
    id: 'sakhiflow-wa-webhook',
    team: 'Backend',
    method: 'POST',
    path: '/webhooks/whatsapp',
    envVar: 'VITE_WHATSAPP_WEBHOOK_URL',
    purpose: 'Receive inbound WhatsApp voice/chat events (buyer inquiries, member shortfalls, peer counter-offers, Sawaal Hai disputes).',
    samplePayload: {
      senderRole: 'member',
      memberId: 'sunita',
      eventType: 'SHORTFALL_VOICE',
      text: 'Delivered 15/40 bags, 10m unused cloth left.',
    },
  },
  {
    id: 'sakhiflow-ivr-dtmf',
    team: 'Backend',
    method: 'POST',
    path: '/webhooks/ivr-dtmf',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Handle ₹1,200 feature-phone DTMF keypad inputs (1=Approve, 2=Raise Dispute, 3=Play Earnings Readout).',
    samplePayload: {
      memberId: 'meena',
      digit: '1',
      orderId: 'ORD-2026-500',
    },
  },
  {
    id: 'sakhiflow-speakerphone-consent',
    team: 'Backend',
    method: 'POST',
    path: '/api/speakerphone/consent',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Record weekly SHG meeting verbal group quorum roll-call consent for shared-device members.',
    samplePayload: {
      orderId: 'ORD-2026-500',
      presentMemberIds: ['sunita', 'kavya', 'meena', 'priya', 'asha'],
    },
  },

  // Database Team Endpoints
  {
    id: 'db-catalog-read',
    team: 'Database',
    method: 'GET',
    path: '/api/v1/db/crafts',
    envVar: 'VITE_DATABASE_API_URL',
    purpose: 'Fetch GI-verified craft listings, SHG member registries, and pricing benchmarks.',
  },
  {
    id: 'db-shg-ledger',
    team: 'Database',
    method: 'GET',
    path: '/api/v1/db/shg/:clusterId/ledger',
    envVar: 'VITE_DATABASE_API_URL',
    purpose: 'Retrieve household payout splits, Maker QR IDs, and cluster weekly loom capacities.',
  },
  {
    id: 'db-order-persist',
    team: 'Database',
    method: 'PATCH',
    path: '/api/v1/db/orders/:orderId/escrow',
    envVar: 'VITE_DATABASE_API_URL',
    purpose: 'Persist signed Handmade Variance clauses, UPI Escrow release receipts, and IndiaPost pickup lot IDs.',
    samplePayload: {
      escrowStatus: 'ADVANCE_RELEASED',
      advanceAmountInr: 36225,
      makerQrCount: 5,
    },
  },

  // AI / ML Team Endpoints
  {
    id: 'aiml-vision-calibrate',
    team: 'AI / ML',
    method: 'POST',
    path: '/api/v1/aiml/vision/calibrate',
    envVar: 'VITE_BACKEND_API_URL',
    purpose: 'Upload an image for an original baseline, pixel-preserving OpenCV contrast normalization, or OpenCV GrabCut foreground isolation; save the source, result, and ledger event.',
    samplePayload: {
      craftId: 'pochampally-ikat',
      mode: 'opencv',
      file: '<multipart image file>',
    },
  },
  {
    id: 'aiml-price-oracle',
    team: 'AI / ML',
    method: 'POST',
    path: '/api/v1/aiml/pricing/oracle',
    envVar: 'VITE_AIML_API_URL',
    purpose: 'Compute Walk-Away Floor, Fair Wholesale, and Boutique Retail from bottom-up labor inputs + live market comps.',
    samplePayload: {
      craftId: 'pochampally-ikat',
      rawMaterialCost: 1150,
      masterDays: 3,
      dailyFairWage: 367,
      includeHiddenHouseholdLabor: true,
    },
  },
  {
    id: 'aiml-negotiator-eval',
    team: 'AI / ML',
    method: 'POST',
    path: '/api/v1/aiml/negotiator/evaluate',
    envVar: 'VITE_AIML_API_URL',
    purpose: 'Evaluate dealer offer against hard floor guardrails, mandatory advance escrow, and Agent 4 cluster swarm splitting.',
    samplePayload: {
      craftId: 'pochampally-ikat',
      offerText: 'Offer ₹1,600 for 30 units in 10 days, no advance',
      lockedFloor: 2900,
    },
  },
];

export function buildEndpointUrl(baseUrl: string, path: string): string | null {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  if (!cleanBase) return null;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

/**
 * Resolves an API URL using an explicit VITE_*_API_URL override when set,
 * or falls back directly to DEFAULT_BACKEND_URL (http://localhost:8000).
 */
export function resolveEndpointUrl(baseUrl: string, path: string): string {
  const explicit = buildEndpointUrl(baseUrl, path);
  if (explicit) return explicit;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${DEFAULT_BACKEND_URL}${cleanPath}`;
}
