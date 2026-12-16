import type { ClusterAllocation, CraftProfile, NegotiationState, OrderProposal } from '../types/sutra.ts';

export interface PricingCalculationInput {
  rawMaterialCost: number;
  masterDays: number;
  dailyFairWage: number;
  hiddenHouseholdLabor: number;
  includeHiddenLabor: boolean;
  wholesaleMarginSpread: number;
  retailToWholesaleRatio: number;
}

export interface PricingCalculationResult {
  floor: number;
  wholesale: number;
  retail: number;
  masterLaborTotal: number;
}

export function computePricingTiers(input: PricingCalculationInput): PricingCalculationResult {
  const masterLaborTotal = Math.max(0, Math.round(input.masterDays * input.dailyFairWage));
  const hidden = input.includeHiddenLabor ? Math.max(0, Math.round(input.hiddenHouseholdLabor)) : 0;
  const floor = Math.max(0, Math.round(input.rawMaterialCost) + masterLaborTotal + hidden);
  const wholesale = Math.round(floor + Math.max(0, input.wholesaleMarginSpread));
  const retail = Math.round(wholesale * Math.max(1, input.retailToWholesaleRatio));

  return {
    floor,
    wholesale,
    retail,
    masterLaborTotal,
  };
}

export interface ParsedDealerOffer {
  quantity: number;
  deadlineDays: number;
  offeredUnitPrice: number | null;
  refusesAdvance: boolean;
  asksCustomOrVariance: boolean;
}

export function parseDealerOfferText(
  text: string,
  defaultQuantity: number,
  defaultDeadlineDays = 14
): ParsedDealerOffer {
  const qtyMatch = text.match(/(\d+)\s*(?:units?|pcs|pieces?|sets?|dupattas?|urlis?)/i);
  const priceMatch = text.match(/(?:₹|rs\.?|inr)\s*([\d,]+)/i);
  const daysMatch = text.match(/(\d+)\s*days?/i);

  const quantity = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : defaultQuantity;
  const deadlineDays = daysMatch ? Math.max(5, parseInt(daysMatch[1], 10)) : defaultDeadlineDays;
  const offeredUnitPrice = priceMatch ? parseInt(priceMatch[1].replace(/,/g, ''), 10) : null;
  const refusesAdvance = /no advance|without advance|zero advance|0% advance/i.test(text);
  const asksCustomOrVariance = /custom dye|variation|defect|uniform|consistent|shade/i.test(text);

  return {
    quantity,
    deadlineDays,
    offeredUnitPrice,
    refusesAdvance,
    asksCustomOrVariance,
  };
}

export function computeClusterSplit(
  craft: CraftProfile,
  quantity: number,
  unitPrice: number
): ClusterAllocation[] {
  const singleCap = craft.swarm.singleMemberWeeklyCapacity;
  const directRatio = craft.makerProceedsShare / 100;
  const prefix = craft.id.slice(0, 3).toUpperCase();

  if (quantity <= singleCap * 2) {
    return [
      {
        householdName: `${craft.personas.member.name} (Primary)`,
        distance: 'Origin Workshop',
        units: quantity,
        makerQrId: `SUTRA-${prefix}-01`,
        sharePercent: 100,
        payoutInr: Math.round(quantity * unitPrice * directRatio),
        isPrimary: true,
      },
    ];
  }

  const households = [
    { name: `${craft.personas.member.name} (Primary)`, distance: 'Origin Node', isPrimary: true },
    ...craft.swarm.peers.map((p) => ({ name: p.name, distance: p.distance, isPrimary: false })),
  ];

  const baseEach = Math.floor(quantity / households.length);
  let remainder = quantity % households.length;

  return households.map((h, idx) => {
    const units = baseEach + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return {
      householdName: h.name,
      distance: h.distance,
      units,
      makerQrId: `SUTRA-${prefix}-0${idx + 1}`,
      sharePercent: Math.round((units / quantity) * 100),
      payoutInr: Math.round(units * unitPrice * directRatio),
      isPrimary: h.isPrimary,
    };
  });
}

export interface EvaluatedOfferResult {
  nextState: NegotiationState;
  actionTag: string;
  replyText: string;
  proposal: OrderProposal;
  isLowball: boolean;
}

export function evaluateDealerOffer(params: {
  craft: CraftProfile;
  text: string;
  floor: number;
  wholesale: number;
  currentProposal: OrderProposal;
  preset?: 'lowball' | 'realistic' | 'custom-dye';
}): EvaluatedOfferResult {
  const { craft, text, floor, wholesale, currentProposal, preset } = params;
  const parsed = parseDealerOfferText(text, craft.defaultOrderQty, 14);
  const advPct = craft.swarm.advanceRequiredPercent;

  let quantity = parsed.quantity;
  let deadlineDays = parsed.deadlineDays;
  let unitPrice = wholesale;

  const isLowball =
    preset === 'lowball' ||
    (parsed.offeredUnitPrice !== null && parsed.offeredUnitPrice < floor) ||
    parsed.refusesAdvance;

  if (preset === 'custom-dye' || (!isLowball && parsed.asksCustomOrVariance)) {
    quantity = currentProposal.quantity;
    deadlineDays = Math.max(14, currentProposal.deadlineDays);
    unitPrice = wholesale;
    const totalValue = quantity * unitPrice;
    const advanceAmount = Math.round(totalValue * (advPct / 100));
    const clusterSplit = computeClusterSplit(craft, quantity, unitPrice);

    return {
      nextState: 'SWARM_QUOTED',
      actionTag: 'GI Variance Policy',
      isLowball: false,
      replyText: `Natural ${craft.category.toLowerCase()} carries authentic ±3–5% hand-worked variance (${craft.giCode}). Custom dye batches need ${deadlineDays} days and ${advPct}% material escrow (₹${advanceAmount.toLocaleString('en-IN')}). Ready to dispatch ${quantity} ${craft.unitLabel}s at ₹${unitPrice.toLocaleString('en-IN')}/unit to SHG Leader ${craft.personas.leader.name}.`,
      proposal: {
        ...currentProposal,
        unitPrice,
        quantity,
        deadlineDays,
        advancePercent: advPct,
        advanceAmount,
        totalValue,
        clusterSplit,
        dealerNote: text.slice(0, 90),
      },
    };
  }

  if (isLowball) {
    if (preset === 'lowball') {
      quantity = craft.defaultOrderQty;
      deadlineDays = 10;
    }
    const totalValue = quantity * wholesale;
    const advanceAmount = Math.round(totalValue * (advPct / 100));
    const clusterSplit = computeClusterSplit(craft, quantity, wholesale);

    return {
      nextState: 'LOWBALL_BLOCKED',
      actionTag: 'Floor Guardrail Active',
      isLowball: true,
      replyText: `Offer declined. Verified cost floor is ₹${floor.toLocaleString('en-IN')}/${craft.unitLabel} (including raw materials and household labor). Fair wholesale for ${quantity} pcs is ₹${wholesale.toLocaleString('en-IN')}/unit with ${advPct}% UPI Escrow advance (₹${advanceAmount.toLocaleString('en-IN')}), split across ${clusterSplit.length} SHG households for ${deadlineDays}-day delivery.`,
      proposal: {
        ...currentProposal,
        unitPrice: wholesale,
        quantity,
        deadlineDays,
        advancePercent: advPct,
        advanceAmount,
        totalValue,
        clusterSplit,
        dealerNote: text.slice(0, 90),
      },
    };
  }

  if (preset === 'realistic') {
    quantity = craft.id === 'channapatna-toys' ? 45 : 20;
    deadlineDays = 14;
  }

  unitPrice =
    parsed.offeredUnitPrice !== null && parsed.offeredUnitPrice >= floor
      ? parsed.offeredUnitPrice
      : wholesale;
  const totalValue = quantity * unitPrice;
  const advanceAmount = Math.round(totalValue * (advPct / 100));
  const clusterSplit = computeClusterSplit(craft, quantity, unitPrice);

  return {
    nextState: 'SWARM_QUOTED',
    actionTag: 'Wholesale Quote Ready',
    isLowball: false,
    replyText: `Quote confirmed: ${quantity} ${craft.unitLabel}s @ ₹${unitPrice.toLocaleString('en-IN')}/unit (Total ₹${totalValue.toLocaleString('en-IN')}). Allocated across ${clusterSplit.length} verified SHG household(s) for ${deadlineDays}-day fulfillment with ${advPct}% advance escrow (₹${advanceAmount.toLocaleString('en-IN')}). Send terms to SHG Leader ${craft.personas.leader.name} to lock.`,
    proposal: {
      ...currentProposal,
      unitPrice,
      quantity,
      deadlineDays,
      advancePercent: advPct,
      advanceAmount,
      totalValue,
      clusterSplit,
      dealerNote: text.slice(0, 90),
    },
  };
}
