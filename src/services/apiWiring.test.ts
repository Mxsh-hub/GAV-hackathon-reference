import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEndpointUrl, resolveEndpointUrl } from './endpoints.ts';
import { sutraApi } from './sutraApi.ts';
import { sakhiFlowApi } from './sakhiFlowApi.ts';
import type { CraftProfile, OrderProposal } from '../types/sutra.ts';

const SAMPLE_CRAFT: CraftProfile = {
  id: 'pochampally-ikat',
  craftName: 'Pochampally Telia Rumal Silk Dupatta',
  shortName: 'Pochampally Ikat',
  category: 'Handloom',
  giCode: 'GI-004-TG',
  giTag: 'GI-004-TG · Pochampally Ikat',
  originCity: 'Telangana',
  clusterLocation: 'Bhoodan Pochampally, Telangana',
  workshopImageUrl: '/workshop.jpg',
  makerProceedsShare: 94,
  unitLabel: 'dupatta',
  moq: 10,
  defaultOrderQty: 30,
  leadTimeDays: 14,
  conciseSummary: 'Double-ikat silk dupatta.',
  noteBox: { left: 69, top: 63, width: 19, height: 24, rotateDeg: 18 },
  sam2Polygon: 'polygon(8% 58%, 41% 38%, 80% 49%, 63% 85%, 24% 72%)',
  personas: {
    member: {
      name: 'Ramaiah Koli',
      roleLabel: 'SHG Member',
      phone: '+91 98480 11212',
      location: 'Pochampally',
      language: 'Telugu',
    },
    leader: {
      name: 'Padma Devi',
      roleLabel: 'SHG Leader',
      phone: '+91 98480 44009',
      location: 'Pochampally SHG',
      language: 'Telugu / English',
    },
    dealer: {
      name: 'Arjun Mehta',
      roleLabel: 'B2B Dealer',
      phone: '+91 98204 77100',
      location: 'Mumbai',
      language: 'English',
    },
  },
  voiceNote: {
    dialectScript: 'Telugu sample',
    englishTranslation: 'Pure mulberry silk.',
    speechLang: 'te-IN',
    durationLabel: '0:15',
  },
  vision: {
    scaleFactor: '14.4 px/mm',
    whiteBalanceShift: '-1,380K to D65',
    dimensions: '245 × 92 cm',
    craftMetric: '120 EPI × 110 PPI',
    provenanceTerms: [],
  },
  pricing: {
    localTraderOffer: 1750,
    rawMaterial: 1150,
    rawMaterialLabel: 'Mulberry Silk',
    hiddenHouseholdLabor: 650,
    hiddenHouseholdLabel: '18h Yarn Winding',
    defaultMasterDays: 3,
    defaultDailyWage: 367,
    walkAwayFloor: 2901,
    recommendedWholesale: 3450,
    recommendedRetail: 5400,
    marketComps: [],
  },
  swarm: {
    singleMemberWeeklyCapacity: 2,
    advanceRequiredPercent: 35,
    peers: [{ id: 'P1', name: 'Lakshmaniah V.', distance: '120m', weeklyCapacity: 2 }],
  },
};

const SAMPLE_PROPOSAL: OrderProposal = {
  unitPrice: 3450,
  quantity: 30,
  deadlineDays: 14,
  advancePercent: 35,
  advanceAmount: 36225,
  totalValue: 103500,
  clusterSplit: [],
  varianceAccepted: false,
  dealerNote: 'Initial',
};

test('resolveEndpointUrl defaults directly to http://localhost:8000 when VITE_*_API_URL is unset', () => {
  assert.equal(buildEndpointUrl('', '/api/orders'), null);
  assert.equal(resolveEndpointUrl('', '/api/orders'), 'http://localhost:8000/api/orders');
  assert.equal(resolveEndpointUrl('', 'webhooks/whatsapp'), 'http://localhost:8000/webhooks/whatsapp');
  assert.equal(
    resolveEndpointUrl('http://127.0.0.1:9000/', '/api/orders'),
    'http://127.0.0.1:9000/api/orders'
  );
});

test('sutraApi uses live backend response when fetch succeeds and falls back cleanly on network error', async () => {
  const originalFetch = globalThis.fetch;

  try {
    // 1. Live mocked response for negotiator
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          nextState: 'LOWBALL_BLOCKED',
          actionTag: 'Live AI Floor Guardrail',
          replyText: 'Live backend blocked lowball offer.',
          isLowball: true,
          proposal: { ...SAMPLE_PROPOSAL, unitPrice: 3450 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const liveEval = await sutraApi.evaluateDealerNegotiation({
      craft: SAMPLE_CRAFT,
      text: 'Offer ₹1,600 for 30 units',
      floor: 2901,
      wholesale: 3450,
      currentProposal: SAMPLE_PROPOSAL,
    });
    assert.equal(liveEval.mode, 'live');
    assert.equal(liveEval.actionTag, 'Live AI Floor Guardrail');

    // 2. Network error falls back to deterministic local logic
    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;

    const fallbackEval = await sutraApi.evaluateDealerNegotiation({
      craft: SAMPLE_CRAFT,
      text: 'Offer ₹1,600 for 30 units, no advance',
      floor: 2901,
      wholesale: 3450,
      currentProposal: SAMPLE_PROPOSAL,
    });
    assert.equal(fallbackEval.mode, 'open-local');
    assert.equal(fallbackEval.isLowball, true);
    assert.equal(fallbackEval.nextState, 'LOWBALL_BLOCKED');

    const fallbackPricing = await sutraApi.runPricingOracle({
      rawMaterialCost: 1150,
      masterDays: 3,
      dailyFairWage: 367,
      hiddenHouseholdLabor: 650,
      includeHiddenLabor: true,
      wholesaleMarginSpread: 550,
      retailToWholesaleRatio: 1.56,
    });
    assert.equal(fallbackPricing.mode, 'open-local');
    assert.equal(fallbackPricing.floor, 2901);

    await assert.rejects(
      sutraApi.createOndcOrderIntake({
        itemId: 'SHG-BAG-001',
        quantity: 500,
        lockedUnitPrice: 79,
        triggerClusterSwarm: true,
        committedUnits: 108,
      }),
      /VITE_BACKEND_API_URL is not configured/
    );

    // 3. Verify createOndcOrderIntake forwards committedUnits and maps live response fields
    const capturedBodies: Record<string, unknown>[] = [];
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      capturedBodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
      return new Response(
        JSON.stringify({
          order_id: 'ONDC-9001',
          item_id: 'SHG-BAG-001',
          quantity: 90,
          locked_unit_price_paise: 7900,
          total_inr: 7110,
          routing_mode: 'CLUSTER_SWARM',
          auto_paused: true,
          entry_hash: 'test-hash',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    const liveOndc = await sutraApi.createOndcOrderIntake({
      itemId: 'SHG-BAG-001',
      quantity: 90,
      lockedUnitPrice: 79,
      triggerClusterSwarm: true,
      committedUnits: 108,
    });
    assert.equal(liveOndc.mode, 'live');
    assert.equal(capturedBodies[0]?.committedUnits, 108);
    assert.equal(liveOndc.routingMode, 'CLUSTER_SWARM');
    assert.equal(liveOndc.orderId, 'ONDC-9001');
    assert.equal(liveOndc.lockedUnitPrice, 79);

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          orderId: 'ONDC-9002',
          itemId: 'SHG-BAG-001',
          quantity: 500,
          lockedUnitPrice: 79,
          totalInr: 39500,
          routingMode: 'SINGLE_SHG_ALLOCATION',
          autoPaused: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const legacyOndc = await sutraApi.createOndcOrderIntake({
      itemId: 'SHG-BAG-001',
      quantity: 500,
      lockedUnitPrice: 79,
      triggerClusterSwarm: true,
    });
    assert.equal(legacyOndc.mode, 'live');
    assert.equal(legacyOndc.orderId, 'ONDC-9002');
    assert.equal(legacyOndc.lockedUnitPrice, 79);
    assert.equal(legacyOndc.routingMode, 'DIRECT');
    assert.equal(legacyOndc.entryHash, undefined);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sakhiFlowApi handles live JSON responses and HTTP errors gracefully', async () => {
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          status: 'ok',
          database: 'connected',
          ollama_model: 'sakhiflow',
          ollama_reachable: false,
          openrouter_configured: false,
          gemini_configured: false,
          mock_mode: true,
          public_base_url: 'http://localhost:8000',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )) as typeof fetch;

    const health = await sakhiFlowApi.checkHealth();
    assert.equal(health.ok, true);
    if (health.ok) {
      assert.equal(health.data.database, 'connected');
      assert.equal(health.data.mock_mode, true);
    }

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Payout export is locked' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const lockedExport = await sakhiFlowApi.exportUpiCsv('demo-500-tote');
    assert.equal(lockedExport.ok, false);
    if (!lockedExport.ok) {
      assert.equal(lockedExport.status, 409);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
