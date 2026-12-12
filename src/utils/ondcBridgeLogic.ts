export interface FairPriceBreakdownInput {
  materialsInr: number;
  wastePercent: number;
  fairWageInr: number;
  shippingInr: number;
  leaderFeePercent: number;
}

export interface FairPriceBreakdownResult {
  materialsInr: number;
  wasteInr: number;
  fairWageInr: number;
  shippingInr: number;
  leaderFeeInr: number;
  trueFloorInr: number;
}

export function computeFairPriceFloor(
  input: FairPriceBreakdownInput
): FairPriceBreakdownResult {
  const materialsInr = Math.max(0, input.materialsInr);
  const wasteInr = Number(((materialsInr * Math.max(0, input.wastePercent)) / 100).toFixed(2));
  const fairWageInr = Math.max(0, input.fairWageInr);
  const shippingInr = Math.max(0, input.shippingInr);
  const subtotal = materialsInr + wasteInr + fairWageInr + shippingInr;
  const leaderFeeInr = Number(((subtotal * Math.max(0, input.leaderFeePercent)) / 100).toFixed(2));
  const trueFloorInr = Math.ceil(subtotal + leaderFeeInr);

  return {
    materialsInr,
    wasteInr,
    fairWageInr,
    shippingInr,
    leaderFeeInr,
    trueFloorInr,
  };
}

export function clampListingPriceToFloor(
  requestedPrice: number,
  trueFloorInr: number
): { lockedPrice: number; floorProtected: boolean } {
  if (requestedPrice < trueFloorInr) {
    return { lockedPrice: trueFloorInr, floorProtected: true };
  }
  return { lockedPrice: Math.round(requestedPrice), floorProtected: false };
}

export interface CapacityEvaluationInput {
  shgWomenCount: number;
  weeklyCapacityPerWoman: number;
  committedUnits: number;
  incomingOrderQty: number;
}

export interface CapacityEvaluationResult {
  singleShgCapacity: number;
  totalUnitsRequired: number;
  utilizationPercent: number;
  routingMode: 'SINGLE_SHG_ALLOCATION' | 'CLUSTER_SWARM';
  shgsRequired: number;
  womenEngaged: number;
  listingAutoPaused: boolean;
}

export function evaluateCapacityAndSwarm(
  input: CapacityEvaluationInput
): CapacityEvaluationResult {
  const singleShgCapacity = Math.max(1, input.shgWomenCount * input.weeklyCapacityPerWoman);
  const totalUnitsRequired = Math.max(0, input.committedUnits + input.incomingOrderQty);
  const rawPct = Math.round((totalUnitsRequired / singleShgCapacity) * 100);
  const utilizationPercent = Math.min(100, rawPct);
  const routingMode =
    totalUnitsRequired > singleShgCapacity ? 'CLUSTER_SWARM' : 'SINGLE_SHG_ALLOCATION';
  const shgsRequired = Math.max(1, Math.ceil(totalUnitsRequired / singleShgCapacity));
  const womenEngaged =
    routingMode === 'CLUSTER_SWARM'
      ? shgsRequired * input.shgWomenCount
      : Math.min(
          input.shgWomenCount,
          Math.max(1, Math.ceil(totalUnitsRequired / Math.max(1, input.weeklyCapacityPerWoman)))
        );
  const listingAutoPaused = rawPct >= 100;

  return {
    singleShgCapacity,
    totalUnitsRequired,
    utilizationPercent,
    routingMode,
    shgsRequired,
    womenEngaged,
    listingAutoPaused,
  };
}

export interface BecknItemInput {
  itemId: string;
  name: string;
  shortDesc: string;
  dimensionsCm: string;
  priceInr: number;
  floorInr: number;
  availableQty: number;
  shgName: string;
  cityCode: string;
  isPaused: boolean;
}

export function buildBecknCatalogJson(item: BecknItemInput) {
  const safePrice = Math.max(item.priceInr, item.floorInr);
  return {
    context: {
      domain: 'ONDC:RET16',
      country: 'IND',
      city: item.cityCode,
      action: 'on_search',
      core_version: '1.2.0',
      bpp_id: 'sakhiflow-ondc-bridge.sutra.org',
    },
    message: {
      catalog: {
        'bpp/providers': [
          {
            id: `SHG-${item.shgName.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 14)}`,
            descriptor: {
              name: item.shgName,
              short_desc: 'Verified Women SHG Producer Collective (eSaras / ONDC Ready)',
            },
            items: [
              {
                id: item.itemId,
                descriptor: {
                  name: item.name,
                  short_desc: item.shortDesc,
                },
                price: {
                  currency: 'INR',
                  value: String(safePrice),
                  fairprice_floor_locked: String(item.floorInr),
                },
                quantity: {
                  available: {
                    count: item.isPaused ? '0' : String(item.availableQty),
                  },
                  status: item.isPaused ? 'AUTO_PAUSED_AT_100_CAPACITY' : 'IN_STOCK',
                },
                tags: [
                  {
                    code: 'calibration',
                    list: [
                      { code: 'reference', value: 'INR_10_NOTE_SCALE' },
                      { code: 'dimensions_cm', value: item.dimensionsCm },
                      { code: 'engine3_golden_sample', value: 'ISOLATED_D65_COLOR_CORRECTED' },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  };
}

export const GOLDEN_SAMPLE_BAG_COST: FairPriceBreakdownInput = {
  materialsInr: 32,
  wastePercent: 8,
  fairWageInr: 28,
  shippingInr: 11.5,
  leaderFeePercent: 6,
};
