import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeClusterSplit,
  computePricingTiers,
  evaluateDealerOffer,
  parseDealerOfferText,
} from './sutraLogic.ts';
import { buildEndpointUrl } from '../services/endpoints.ts';
import type { CraftProfile, OrderProposal } from '../types/sutra.ts';

const MOCK_CRAFT: CraftProfile = {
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
  conciseSummary: 'Handwoven double-ikat mulberry silk with natural castor-oil alizarin dyes.',
  noteBox: { left: 69, top: 63, width: 19, height: 24, rotateDeg: 18 },
  sam2Polygon: 'polygon(8% 58%, 41% 38%, 80% 49%, 63% 85%, 24% 72%)',
  personas: {
    member: {
      name: 'Ramaiah Koli',
      roleLabel: 'SHG Member · Weaver',
      phone: '+91 98480 11212',
      location: 'Pochampally',
      language: 'Telugu',
    },
    leader: {
      name: 'Padma Devi',
      roleLabel: 'SHG Leader · President',
      phone: '+91 98480 44009',
      location: 'Pochampally SHG',
      language: 'Telugu / English',
    },
    dealer: {
      name: 'Arjun Mehta',
      roleLabel: 'B2B Dealer · LoomCraft Retail',
      phone: '+91 98204 77100',
      location: 'Mumbai',
      language: 'English / Hindi',
    },
  },
  voiceNote: {
    dialectScript: 'Telugu sample',
    englishTranslation: 'Pure mulberry silk woven on pit loom.',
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
    rawMaterialLabel: 'Mulberry Silk + Natural Dyes',
    hiddenHouseholdLabor: 650,
    hiddenHouseholdLabel: '18h Yarn Winding & Tie-Dye',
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
    peers: [
      { id: 'P1', name: 'Lakshmaniah V.', distance: '120m', weeklyCapacity: 2 },
      { id: 'P2', name: 'Suresh Looms', distance: '250m', weeklyCapacity: 3 },
      { id: 'P3', name: 'Narsimha Handlooms', distance: '400m', weeklyCapacity: 2 },
      { id: 'P4', name: 'Malleshwaram Co.', distance: '600m', weeklyCapacity: 3 },
    ],
  },
};

test('computePricingTiers includes and excludes hidden household labor accurately', () => {
  const withHidden = computePricingTiers({
    rawMaterialCost: 1150,
    masterDays: 3,
    dailyFairWage: 367,
    hiddenHouseholdLabor: 650,
    includeHiddenLabor: true,
    wholesaleMarginSpread: 550,
    retailToWholesaleRatio: 1.56,
  });

  const withoutHidden = computePricingTiers({
    rawMaterialCost: 1150,
    masterDays: 3,
    dailyFairWage: 367,
    hiddenHouseholdLabor: 650,
    includeHiddenLabor: false,
    wholesaleMarginSpread: 550,
    retailToWholesaleRatio: 1.56,
  });

  assert.equal(withHidden.floor, 2901);
  assert.equal(withoutHidden.floor, 2251);
  assert.equal(withHidden.floor - withoutHidden.floor, 650);
  assert.equal(withHidden.wholesale, 3451);
});

test('parseDealerOfferText extracts price, quantity, deadline, and advance flags', () => {
  const parsed = parseDealerOfferText(
    'Offer ₹1,600 for 30 pieces needed in 10 days (no advance)',
    20
  );
  assert.equal(parsed.offeredUnitPrice, 1600);
  assert.equal(parsed.quantity, 30);
  assert.equal(parsed.deadlineDays, 10);
  assert.equal(parsed.refusesAdvance, true);
});

test('computeClusterSplit keeps small orders at 1 household and splits bulk orders cleanly', () => {
  const small = computeClusterSplit(MOCK_CRAFT, 4, 3450);
  assert.equal(small.length, 1);
  assert.equal(small[0].units, 4);

  const bulk = computeClusterSplit(MOCK_CRAFT, 30, 3450);
  assert.equal(bulk.length, 5);
  const sum = bulk.reduce((acc, row) => acc + row.units, 0);
  assert.equal(sum, 30);
});

test('evaluateDealerOffer blocks lowball below floor and accepts valid wholesale quote', () => {
  const baseProposal: OrderProposal = {
    unitPrice: 3450,
    quantity: 30,
    deadlineDays: 14,
    advancePercent: 35,
    advanceAmount: 36225,
    totalValue: 103500,
    clusterSplit: computeClusterSplit(MOCK_CRAFT, 30, 3450),
    varianceAccepted: false,
    dealerNote: 'Initial',
  };

  const blocked = evaluateDealerOffer({
    craft: MOCK_CRAFT,
    text: 'Offer ₹1,600 for 30 units in 10 days, no advance',
    floor: 2901,
    wholesale: 3450,
    currentProposal: baseProposal,
  });
  assert.equal(blocked.isLowball, true);
  assert.equal(blocked.nextState, 'LOWBALL_BLOCKED');
  assert.equal(blocked.proposal.unitPrice, 3450);

  const accepted = evaluateDealerOffer({
    craft: MOCK_CRAFT,
    text: 'Need 20 units at ₹3,500 in 14 days',
    floor: 2901,
    wholesale: 3450,
    currentProposal: baseProposal,
  });
  assert.equal(accepted.isLowball, false);
  assert.equal(accepted.nextState, 'SWARM_QUOTED');
  assert.equal(accepted.proposal.unitPrice, 3500);
  assert.equal(accepted.proposal.quantity, 20);
});

test('buildEndpointUrl handles empty open config and normalizes live URLs', () => {
  assert.equal(buildEndpointUrl('', '/api/v1/db/crafts'), null);
  assert.equal(
    buildEndpointUrl('https://api.sutra.example.com/', '/api/v1/db/crafts'),
    'https://api.sutra.example.com/api/v1/db/crafts'
  );
});
