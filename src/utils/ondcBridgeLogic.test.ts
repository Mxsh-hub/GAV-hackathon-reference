import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBecknCatalogJson,
  clampListingPriceToFloor,
  computeFairPriceFloor,
  evaluateCapacityAndSwarm,
  GOLDEN_SAMPLE_BAG_COST,
} from './ondcBridgeLogic.ts';

test('computeFairPriceFloor computes ₹79 True Floor Price including 8% waste and 6% Leader Fee', () => {
  const result = computeFairPriceFloor(GOLDEN_SAMPLE_BAG_COST);
  assert.equal(result.wasteInr, 2.56);
  assert.equal(result.leaderFeeInr, 4.44);
  assert.equal(result.trueFloorInr, 79);
});

test('clampListingPriceToFloor prevents below-floor loss listings', () => {
  const below = clampListingPriceToFloor(65, 79);
  assert.equal(below.lockedPrice, 79);
  assert.equal(below.floorProtected, true);

  const above = clampListingPriceToFloor(95, 79);
  assert.equal(above.lockedPrice, 95);
  assert.equal(above.floorProtected, false);
});

test('evaluateCapacityAndSwarm triggers Cluster Swarm and auto-pauses ONDC at 100% workload on 500-bag order', () => {
  const single = evaluateCapacityAndSwarm({
    shgWomenCount: 15,
    weeklyCapacityPerWoman: 12,
    committedUnits: 108,
    incomingOrderQty: 40,
  });
  assert.equal(single.routingMode, 'SINGLE_SHG_ALLOCATION');
  assert.equal(single.listingAutoPaused, false);

  const swarm = evaluateCapacityAndSwarm({
    shgWomenCount: 15,
    weeklyCapacityPerWoman: 12,
    committedUnits: 108,
    incomingOrderQty: 500,
  });
  assert.equal(swarm.routingMode, 'CLUSTER_SWARM');
  assert.equal(swarm.shgsRequired, 4);
  assert.equal(swarm.utilizationPercent, 100);
  assert.equal(swarm.listingAutoPaused, true);
});

test('member-level availability and capacities drive single-SHG capacity', () => {
  const result = evaluateCapacityAndSwarm({
    shgWomenCount: 5,
    weeklyCapacityPerWoman: 12,
    committedUnits: 20,
    incomingOrderQty: 35,
    memberCapacities: [
      { id: 'm1', name: 'Member 1', weeklyCapacity: 10, available: true },
      { id: 'm2', name: 'Member 2', weeklyCapacity: 8, available: true },
      { id: 'm3', name: 'Member 3', weeklyCapacity: 12, available: false },
    ],
  });
  assert.equal(result.singleShgCapacity, 18);
  assert.equal(result.totalUnitsRequired, 55);
  assert.equal(result.routingMode, 'CLUSTER_SWARM');
  assert.equal(result.womenEngaged, 8);
});

test('buildBecknCatalogJson enforces FairPrice floor and reflects auto-paused stock state', () => {
  const payload = buildBecknCatalogJson({
    itemId: 'SHG-BAG-001',
    name: 'Handwoven SHG Cotton-Jute Tote Bag',
    shortDesc: 'Eco-friendly handwoven cotton-jute bag.',
    dimensionsCm: '36 × 28 × 12 cm',
    priceInr: 70,
    floorInr: 79,
    availableQty: 72,
    shgName: 'SakhiFlow Pochampally SHG',
    cityCode: 'std:040',
    isPaused: true,
  });

  const item = payload.message.catalog['bpp/providers'][0].items[0];
  assert.equal(item.price.value, '79');
  assert.equal(item.quantity.available.count, '0');
  assert.equal(item.quantity.status, 'AUTO_PAUSED_AT_100_CAPACITY');
});
