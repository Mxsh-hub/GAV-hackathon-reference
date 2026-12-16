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
  memberCapacities?: { id: string; name: string; weeklyCapacity: number; available: boolean }[];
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
  const availableMembers = input.memberCapacities
    ? input.memberCapacities.filter((member) => member.available)
    : [];
  const memberCapacity = availableMembers.reduce(
    (sum, member) => sum + Math.max(0, Number(member.weeklyCapacity)),
    0
  );
  const womenCount = input.memberCapacities
    ? availableMembers.length
    : Math.max(0, input.shgWomenCount);
  const singleShgCapacity = input.memberCapacities
    ? memberCapacity
    : Math.max(1, womenCount * input.weeklyCapacityPerWoman);
  const totalUnitsRequired = Math.max(0, input.committedUnits + input.incomingOrderQty);
  const rawPct = Math.round((totalUnitsRequired / singleShgCapacity) * 100);
  const utilizationPercent = Math.min(100, rawPct);
  const routingMode =
    totalUnitsRequired > singleShgCapacity ? 'CLUSTER_SWARM' : 'SINGLE_SHG_ALLOCATION';
  const shgsRequired = Math.max(1, Math.ceil(totalUnitsRequired / singleShgCapacity));
  const womenEngaged =
    routingMode === 'CLUSTER_SWARM'
      ? shgsRequired * Math.max(1, womenCount)
      : Math.min(
          Math.max(1, womenCount),
          input.memberCapacities
            ? availableMembers.filter((member) => {
                return member.weeklyCapacity > 0;
              }).length
            : Math.max(1, Math.ceil(totalUnitsRequired / Math.max(1, input.weeklyCapacityPerWoman)))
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
  catalogItems?: SellableCatalogItem[];
}

export interface SellableCatalogItem {
  id: string;
  name: string;
  shortDesc: string;
  dimensionsCm: string;
  priceInr: number;
  floorInr: number;
  availableQty: number;
  active: boolean;
}

export function buildBecknCatalogJson(item: BecknItemInput) {
  const safePrice = Math.max(item.priceInr, item.floorInr);
  const catalogItems = (item.catalogItems ?? [{
    id: item.itemId,
    name: item.name,
    shortDesc: item.shortDesc,
    dimensionsCm: item.dimensionsCm,
    priceInr: safePrice,
    floorInr: item.floorInr,
    availableQty: item.availableQty,
    active: true,
  }]).filter((catalogItem) => catalogItem.active);
  const becknItems = catalogItems.map((catalogItem) => ({
    id: catalogItem.id,
    descriptor: {
      name: catalogItem.name,
      short_desc: catalogItem.shortDesc,
    },
    price: {
      currency: 'INR',
      value: String(Math.max(catalogItem.priceInr, catalogItem.floorInr)),
      fairprice_floor_locked: String(catalogItem.floorInr),
    },
    quantity: {
      available: {
        count: item.isPaused ? '0' : String(Math.max(0, catalogItem.availableQty)),
      },
      status: item.isPaused ? 'AUTO_PAUSED_AT_100_CAPACITY' : 'IN_STOCK',
    },
  }));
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
            items: becknItems.map((becknItem) => {
              const catalogItem = catalogItems.find((candidate) => candidate.id === becknItem.id);
              return {
                ...becknItem,
                tags: [
                  {
                    code: 'calibration',
                    list: [
                      { code: 'reference', value: 'INR_10_NOTE_SCALE' },
                      { code: 'dimensions_cm', value: catalogItem?.dimensionsCm ?? item.dimensionsCm },
                      { code: 'engine3_golden_sample', value: 'ISOLATED_D65_COLOR_CORRECTED' },
                    ],
                  },
                ],
              };
            }),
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
