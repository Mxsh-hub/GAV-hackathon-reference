export function formatPaiseToInr(paise: number, showDecimals = false): string {
  const absPaise = Math.abs(Math.round(paise));
  const rupees = absPaise / 100;
  const formatted = rupees.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return paise < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export interface ParsedInquiry {
  rawText: string;
  product: string;
  quantity: number;
  deadlineDays: number;
  buyerOfferTotalPaise: number;
  buyerOfferPerUnitPaise: number;
}

export const GOLDEN_LOWBALL_INQUIRY_TEXT =
  'Need 500 cotton tote bags in 10 days. Budget ₹27,000 total (₹54 per bag).';

export function parseInquiryText(rawText: string): ParsedInquiry {
  const clean = rawText.trim() || GOLDEN_LOWBALL_INQUIRY_TEXT;

  const qtyMatch = clean.match(/(\d{2,5})\s*(?:cotton\s*)?(?:tote\s*)?(?:bags?|pcs?|pieces?|units?)/i);
  const quantity = qtyMatch ? Math.max(10, Math.min(5000, Number(qtyMatch[1]))) : 500;

  const daysMatch = clean.match(/(\d{1,3})\s*(?:days?|din)/i);
  const deadlineDays = daysMatch ? Math.max(2, Math.min(90, Number(daysMatch[1]))) : 10;

  let buyerOfferTotalPaise = 2700000;
  const kMatch = clean.match(/(?:₹|rs\.?\s*|budget\s+|offer\s+)(\d+(?:\.\d+)?)\s*k\b/i);
  const totalLabeledMatch = clean.match(/(?:total|budget|offer)\s*(?:of|is|:)?\s*(?:₹|rs\.?\s*)?(\d[\d,]{2,7})(?!\s*(?:\/|\s*per\s*))/i);
  const totalMatch = clean.match(/(?:₹|rs\.?\s*)(\d[\d,]{2,7})(?!\s*(?:\/|\s*per\s*)(?:pc|bag|piece|unit))/i);
  const perPcMatch = clean.match(/(?:₹|rs\.?\s*|@\s*(?:₹|rs\.?\s*)?)(\d[\d,]*)\s*(?:\/|\s*per\s*)(?:pc|bag|piece|unit)/i);

  if (kMatch) {
    const num = Math.round(Number(kMatch[1]) * 1000);
    if (num > 0) buyerOfferTotalPaise = num * 100;
  } else if (totalMatch) {
    const rawNum = Number(totalMatch[1].replace(/,/g, ''));
    if (rawNum > 0) {
      if (rawNum < 500 && quantity >= 50) {
        buyerOfferTotalPaise = rawNum * 100 * quantity;
      } else {
        buyerOfferTotalPaise = rawNum * 100;
      }
    }
  } else if (perPcMatch) {
    const perUnit = Number(perPcMatch[1].replace(/,/g, ''));
    if (perUnit > 0) {
      buyerOfferTotalPaise = perUnit * 100 * quantity;
    }
  } else if (totalLabeledMatch) {
    const rawNum = Number(totalLabeledMatch[1].replace(/,/g, ''));
    if (rawNum > 0) {
      buyerOfferTotalPaise = rawNum < 500 && quantity >= 50 ? rawNum * 100 * quantity : rawNum * 100;
    }
  }

  const product = /dupatta|silk/i.test(clean)
    ? 'Cotton-Silk Utility Pack'
    : /brass|metal/i.test(clean)
    ? 'Crafted Metal Tray'
    : /toy|wood|lac/i.test(clean)
    ? 'Handcrafted Wooden Toy Set'
    : 'Cotton Tote Bag';

  return {
    rawText: clean,
    product,
    quantity,
    deadlineDays,
    buyerOfferTotalPaise,
    buyerOfferPerUnitPaise: Math.round(buyerOfferTotalPaise / quantity),
  };
}

export interface FairPriceBreakdown {
  quantity: number;
  baseLaborPerUnitPaise: number;
  rawMaterialWithWastePerUnitPaise: number;
  householdOverheadPerUnitPaise: number;
  workingCapitalPerUnitPaise: number;
  leaderFeePerUnitPaise: number;
  trueFloorPerUnitPaise: number;
  baseLaborTotalPaise: number;
  rawMaterialWithWasteTotalPaise: number;
  householdOverheadTotalPaise: number;
  workingCapitalTotalPaise: number;
  leaderFeeTotalPaise: number;
  trueFloorTotalPaise: number;
  buyerOfferTotalPaise: number;
  buyerOfferPerUnitPaise: number;
  deficitTotalPaise: number;
  deficitPerUnitPaise: number;
  impliedDailyWagePaise: number;
  trueFloorDailyWagePaise: number;
  mgnregaDailyFloorPaise: number;
  buyerWageStatus: 'Compliant' | 'Below Minimum Wage';
  floorWageStatus: 'Compliant' | 'Below Minimum Wage';
  counterOffers: {
    id: 'A' | 'B' | 'C';
    label: string;
    subtitle: string;
    quantity: number;
    unitPricePaise: number;
    totalPricePaise: number;
    specNote: string;
  }[];
}

// State MGNREGA minimum daily floor reference: ₹240/day; daily productivity ~8 bags/woman
const MGNREGA_DAILY_FLOOR_PAISE = 24000;
const BAGS_PER_DAY_NORM = 8;

export function computeFairPriceBreakdownPaise(inquiry: ParsedInquiry): FairPriceBreakdown {
  const { quantity, buyerOfferTotalPaise, buyerOfferPerUnitPaise } = inquiry;

  // Deterministic unit economics in integer paise summing cleanly to ₹79/pc (7900 paise)
  const baseLaborPerUnitPaise = 3400; // ₹34/pc (8 bags/day = ₹272/day >= ₹240 MGNREGA floor)
  const rawMaterialWithWastePerUnitPaise = 2400; // ₹22.22 cloth + 8% wastage buffer ≈ ₹24/pc
  const householdOverheadPerUnitPaise = 1150; // ₹11.50/pc home power, thread, needle maintenance
  const workingCapitalPerUnitPaise = 500; // ₹5.00/pc credit & transit buffer
  const subtotalBeforeFee =
    baseLaborPerUnitPaise +
    rawMaterialWithWastePerUnitPaise +
    householdOverheadPerUnitPaise +
    workingCapitalPerUnitPaise; // 7450 paise
  const leaderFeePerUnitPaise = 450; // ~6% Transparent Leader Coordination Fee -> total 7900 paise
  const trueFloorPerUnitPaise = subtotalBeforeFee + leaderFeePerUnitPaise; // 7900 paise (₹79/pc)

  const baseLaborTotalPaise = baseLaborPerUnitPaise * quantity;
  const rawMaterialWithWasteTotalPaise = rawMaterialWithWastePerUnitPaise * quantity;
  const householdOverheadTotalPaise = householdOverheadPerUnitPaise * quantity;
  const workingCapitalTotalPaise = workingCapitalPerUnitPaise * quantity;
  const leaderFeeTotalPaise = leaderFeePerUnitPaise * quantity;
  const trueFloorTotalPaise = trueFloorPerUnitPaise * quantity;

  const deficitTotalPaise = buyerOfferTotalPaise - trueFloorTotalPaise;
  const deficitPerUnitPaise = buyerOfferPerUnitPaise - trueFloorPerUnitPaise;

  const nonLaborCostPerUnitPaise = trueFloorPerUnitPaise - baseLaborPerUnitPaise; // 4500 paise
  const residualLaborPerUnitPaise = buyerOfferPerUnitPaise - nonLaborCostPerUnitPaise;
  const impliedDailyWagePaise = residualLaborPerUnitPaise * BAGS_PER_DAY_NORM;
  const trueFloorDailyWagePaise = baseLaborPerUnitPaise * BAGS_PER_DAY_NORM;

  const buyerWageStatus =
    impliedDailyWagePaise >= MGNREGA_DAILY_FLOOR_PAISE ? 'Compliant' : 'Below Minimum Wage';
  const floorWageStatus =
    trueFloorDailyWagePaise >= MGNREGA_DAILY_FLOOR_PAISE ? 'Compliant' : 'Below Minimum Wage';

  // Option B: Reduced qty preserving exact full member wage inside buyer's budget cap
  const exactBudgetQty = Math.floor(buyerOfferTotalPaise / trueFloorPerUnitPaise);
  const reducedQty =
    exactBudgetQty >= 20 ? Math.floor(exactBudgetQty / 10) * 10 : Math.max(1, exactBudgetQty);
  const reducedTotalPaise = reducedQty * trueFloorPerUnitPaise;

  return {
    quantity,
    baseLaborPerUnitPaise,
    rawMaterialWithWastePerUnitPaise,
    householdOverheadPerUnitPaise,
    workingCapitalPerUnitPaise,
    leaderFeePerUnitPaise,
    trueFloorPerUnitPaise,
    baseLaborTotalPaise,
    rawMaterialWithWasteTotalPaise,
    householdOverheadTotalPaise,
    workingCapitalTotalPaise,
    leaderFeeTotalPaise,
    trueFloorTotalPaise,
    buyerOfferTotalPaise,
    buyerOfferPerUnitPaise,
    deficitTotalPaise,
    deficitPerUnitPaise,
    impliedDailyWagePaise,
    trueFloorDailyWagePaise,
    mgnregaDailyFloorPaise: MGNREGA_DAILY_FLOOR_PAISE,
    buyerWageStatus,
    floorWageStatus,
    counterOffers: [
      {
        id: 'A',
        label: 'Option A · Full Spec at True Floor',
        subtitle: `Protects full ${quantity}-bag spec, 8% cloth waste, and legal minimum wages.`,
        quantity,
        unitPricePaise: trueFloorPerUnitPaise,
        totalPricePaise: trueFloorTotalPaise,
        specNote: 'Heavy 240 GSM organic cotton canvas · double-stitched handle',
      },
      {
        id: 'B',
        label: 'Option B · Reduced Quantity Within Budget',
        subtitle: `Stays within the buyer cap of ${formatPaiseToInr(buyerOfferTotalPaise)} with zero wage cuts for SHG members.`,
        quantity: reducedQty,
        unitPricePaise: trueFloorPerUnitPaise,
        totalPricePaise: reducedTotalPaise,
        specNote: 'Same 240 GSM Golden Sample quality · staggered batch delivery ready',
      },
      {
        id: 'C',
        label: 'Option C · Lighter GSM Simpler Spec',
        subtitle: 'Matches full volume at the buyer rate; disclose that this rate cuts or omits fair-wage protection.',
        quantity,
        unitPricePaise: buyerOfferPerUnitPaise,
        totalPricePaise: buyerOfferTotalPaise,
        specNote: '150 GSM unbleached cotton · single-fold hem · wage protection requires subsidy or extra advance',
      },
    ],
  };
}

export type RescueStage =
  | 'IDLE'
  | 'ACTIVE'
  | 'AWAITING_PEER_CONSENT'
  | 'READY_FOR_LEADER'
  | 'APPLIED';

export type MemberVoteStatus = 'APPROVED' | 'PENDING' | 'DISPUTE';

export interface ShgMemberState {
  id: string;
  name: string;
  upiId: string;
  phone: string;
  assignedBags: number;
  approvedBags: number;
  clothIssuedMeters: number;
  spareDailyCapacity: number;
  pieceRatePaise: number;
  reworkEarningsPaise: number;
  reworkDeductionPaise?: number;
  advancesPaise: number;
  groupReservePaise: number;
  qaStatus: 'PENDING_DAY2' | 'APPROVED' | 'REWORK_ASSIGNED';
  qaSimilarityScore: number;
  qaDefectNote: string;
  voteStatus: MemberVoteStatus;
  voteMethod: 'IVR_1' | 'SPEAKERPHONE' | 'WHATSAPP' | 'PENDING';
}

export function createInitialShgMembers(): ShgMemberState[] {
  return [
    {
      id: 'sunita',
      name: 'Sunita',
      upiId: 'sunita.devi@oksbi',
      phone: '+91 98290 11021',
      assignedBags: 40,
      approvedBags: 15,
      clothIssuedMeters: 16.0,
      spareDailyCapacity: 0,
      pieceRatePaise: 3400,
      reworkEarningsPaise: 0,
      advancesPaise: 25000, // ₹250
      groupReservePaise: 3000, // ₹30
      qaStatus: 'APPROVED',
      qaSimilarityScore: 94,
      qaDefectNote: 'Golden Sample stitch & gusset tension verified',
      voteStatus: 'APPROVED',
      voteMethod: 'WHATSAPP',
    },
    {
      id: 'kavya',
      name: 'Kavya',
      upiId: 'kavya.kumari@okhdfcbank',
      phone: '+91 98290 11022',
      assignedBags: 110,
      approvedBags: 52,
      clothIssuedMeters: 44.0,
      spareDailyCapacity: 8,
      pieceRatePaise: 3400,
      reworkEarningsPaise: 4080, // ₹40.80 from Day-2 rework assists
      advancesPaise: 50000, // ₹500
      groupReservePaise: 8000, // ₹80
      qaStatus: 'PENDING_DAY2',
      qaSimilarityScore: 78,
      qaDefectNote: 'Handle stitch alignment offset by 9mm vs ₹10 note calibration',
      voteStatus: 'APPROVED',
      voteMethod: 'IVR_1',
    },
    {
      id: 'meena',
      name: 'Meena',
      upiId: 'meena.shg@okicici',
      phone: '+91 98290 11023',
      assignedBags: 110,
      approvedBags: 54,
      clothIssuedMeters: 44.0,
      spareDailyCapacity: 10,
      pieceRatePaise: 3400,
      reworkEarningsPaise: 0,
      advancesPaise: 40000, // ₹400
      groupReservePaise: 8000, // ₹80
      qaStatus: 'APPROVED',
      qaSimilarityScore: 93,
      qaDefectNote: 'Balanced tension & clean overlock seam',
      voteStatus: 'PENDING',
      voteMethod: 'PENDING',
    },
    {
      id: 'priya',
      name: 'Priya',
      upiId: 'priya.tailor@ybl',
      phone: '+91 98290 11024',
      assignedBags: 120,
      approvedBags: 62,
      clothIssuedMeters: 48.0,
      spareDailyCapacity: 4,
      pieceRatePaise: 3400,
      reworkEarningsPaise: 0,
      advancesPaise: 60000, // ₹600
      groupReservePaise: 9000, // ₹90
      qaStatus: 'APPROVED',
      qaSimilarityScore: 95,
      qaDefectNote: 'Matches Golden Sample silhouette & colour tone',
      voteStatus: 'APPROVED',
      voteMethod: 'IVR_1',
    },
    {
      id: 'asha',
      name: 'Asha',
      upiId: 'asha.weaves@paytm',
      phone: '+91 98290 11025',
      assignedBags: 120,
      approvedBags: 57,
      clothIssuedMeters: 48.0,
      spareDailyCapacity: 3,
      pieceRatePaise: 3400,
      reworkEarningsPaise: 0,
      advancesPaise: 50000, // ₹500
      groupReservePaise: 9000, // ₹90
      qaStatus: 'PENDING_DAY2',
      qaSimilarityScore: 84,
      qaDefectNote: 'Bottom fold hem slightly uneven on sample #2',
      voteStatus: 'PENDING',
      voteMethod: 'PENDING',
    },
  ];
}

export interface RescuePlanProposal {
  sourceMemberId: string;
  sourceMemberName: string;
  peerMemberIds: [string, string];
  peerMemberNames: [string, string];
  deliverableBags: number;
  originalAssignedBags: number;
  deficitBags: number;
  unusedClothMeters: number;
  reason: string;
  unassignedDeficit: number;
  kavyaExtraBags: number;
  meenaOverflowBags: number;
  meenaBaseExtraBags: number;
  handoffToKavyaMeters: number;
  handoffToMeenaMeters: number;
  beforeAfterPayouts: {
    memberName: string;
    beforeBags: number;
    afterBags: number;
    beforePaise: number;
    afterPaise: number;
  }[];
}

export function buildGoldenRescuePlan(
  members: ShgMemberState[],
  deliverableBags = 15,
  unusedClothMeters = 10,
  reason = 'Family hospital visit — unable to stitch remaining 25 bags in time',
  sourceMemberId = 'sunita'
): RescuePlanProposal {
  const source = members.find((m) => m.id === sourceMemberId) ?? members[0];
  if (!source) {
    throw new Error('At least one SHG member is required');
  }
  const kavyaDemoPeer = members.find((m) => m.id === 'kavya');
  const meenaDemoPeer = members.find((m) => m.id === 'meena');
  const peers = members
    .filter((m) => m.id !== source.id)
    .sort((a, b) => b.spareDailyCapacity - a.spareDailyCapacity);
  const firstPeer =
    source.id === 'sunita' && kavyaDemoPeer
      ? kavyaDemoPeer
      : peers[0];
  const secondPeer =
    source.id === 'sunita' && meenaDemoPeer
      ? meenaDemoPeer
      : peers.find((m) => m.id !== firstPeer?.id) ?? peers[1];

  const safeDeliverable = Math.max(0, Math.min(source.assignedBags, deliverableBags));
  const deficitBags = Math.max(0, source.assignedBags - safeDeliverable);
  const kavyaExtraBags = Math.min(
    8,
    deficitBags,
    Math.max(0, firstPeer?.spareDailyCapacity ?? 0)
  );
  const remainingAfterFirst = Math.max(0, deficitBags - kavyaExtraBags);
  const secondCapacity = Math.max(0, secondPeer?.spareDailyCapacity ?? 0);
  let meenaOverflowBags = Math.min(7, remainingAfterFirst, secondCapacity);
  let meenaBaseExtraBags = Math.min(
    Math.max(0, remainingAfterFirst - meenaOverflowBags),
    Math.max(0, secondCapacity - meenaOverflowBags)
  );
  if (source.id === 'sunita') {
    meenaOverflowBags = Math.min(7, remainingAfterFirst);
    meenaBaseExtraBags = Math.max(0, remainingAfterFirst - meenaOverflowBags);
  }
  const meenaTotalExtra = meenaOverflowBags + meenaBaseExtraBags;

  // Scale physical cloth handoff to match unusedClothMeters cleanly
  let handoffToKavyaMeters = Number((kavyaExtraBags * 0.4).toFixed(1));
  let handoffToMeenaMeters = Number((meenaTotalExtra * 0.4).toFixed(1));
  const totalExtraBags = kavyaExtraBags + meenaTotalExtra;
  if (totalExtraBags > 0 && unusedClothMeters >= 0) {
    const rawSum = handoffToKavyaMeters + handoffToMeenaMeters;
    if (Math.abs(rawSum - unusedClothMeters) > 0.05) {
      handoffToKavyaMeters = Number(((unusedClothMeters * kavyaExtraBags) / totalExtraBags).toFixed(1));
      handoffToMeenaMeters = Number((unusedClothMeters - handoffToKavyaMeters).toFixed(1));
    }
  }

  return {
    sourceMemberId: source.id,
    sourceMemberName: source.name,
    peerMemberIds: [firstPeer?.id ?? '', secondPeer?.id ?? ''],
    peerMemberNames: [firstPeer?.name ?? 'Peer 1', secondPeer?.name ?? 'Peer 2'],
    deliverableBags: safeDeliverable,
    originalAssignedBags: source.assignedBags,
    deficitBags,
    unusedClothMeters,
    reason,
    unassignedDeficit: Math.max(0, deficitBags - kavyaExtraBags - meenaTotalExtra),
    kavyaExtraBags,
    meenaOverflowBags,
    meenaBaseExtraBags,
    handoffToKavyaMeters,
    handoffToMeenaMeters,
    beforeAfterPayouts: [
      {
        memberName: source.name,
        beforeBags: source.assignedBags,
        afterBags: safeDeliverable,
        beforePaise: source.assignedBags * source.pieceRatePaise,
        afterPaise: safeDeliverable * source.pieceRatePaise,
      },
      {
        memberName: firstPeer?.name ?? 'Peer 1',
        beforeBags: firstPeer?.assignedBags ?? 0,
        afterBags: (firstPeer?.assignedBags ?? 0) + kavyaExtraBags,
        beforePaise: (firstPeer?.assignedBags ?? 0) * (firstPeer?.pieceRatePaise ?? 0),
        afterPaise: ((firstPeer?.assignedBags ?? 0) + kavyaExtraBags) * (firstPeer?.pieceRatePaise ?? 0),
      },
      {
        memberName: secondPeer?.name ?? 'Peer 2',
        beforeBags: secondPeer?.assignedBags ?? 0,
        afterBags: (secondPeer?.assignedBags ?? 0) + meenaTotalExtra,
        beforePaise: (secondPeer?.assignedBags ?? 0) * (secondPeer?.pieceRatePaise ?? 0),
        afterPaise: ((secondPeer?.assignedBags ?? 0) + meenaTotalExtra) * (secondPeer?.pieceRatePaise ?? 0),
      },
    ],
  };
}

export interface ReworkSplitResult {
  totalPieceRatePaise: number;
  affectedQty: number;
  originalMakerUnitPaise: number;
  reworkFixerUnitPaise: number;
  originalMakerTotalPaise: number;
  reworkFixerTotalPaise: number;
}

export function computeReworkSplitPaise(
  unitRatePaise = 3400,
  affectedQty = 2
): ReworkSplitResult {
  const originalMakerUnitPaise = Math.round(unitRatePaise * 0.7);
  const reworkFixerUnitPaise = unitRatePaise - originalMakerUnitPaise;
  return {
    totalPieceRatePaise: unitRatePaise,
    affectedQty,
    originalMakerUnitPaise,
    reworkFixerUnitPaise,
    originalMakerTotalPaise: originalMakerUnitPaise * affectedQty,
    reworkFixerTotalPaise: reworkFixerUnitPaise * affectedQty,
  };
}

export interface BomAuditResult {
  vendor: string;
  item: string;
  billedPaise: number;
  expectedNormPaise: number;
  variancePaise: number;
  variancePercent: number;
  status: 'WITHIN_NORM' | 'VARIANCE_REVIEW';
}

export function evaluateBomVariance(
  billedPaise: number,
  expectedNormPaise = 1100000,
  vendor = 'Rajesh Fabrics Wholesale',
  item = 'Unbleached Cotton Canvas (200m + trims)'
): BomAuditResult {
  const variancePaise = billedPaise - expectedNormPaise;
  const variancePercent = Math.round((variancePaise / expectedNormPaise) * 100);
  return {
    vendor,
    item,
    billedPaise,
    expectedNormPaise,
    variancePaise,
    variancePercent,
    status: variancePercent > 15 ? 'VARIANCE_REVIEW' : 'WITHIN_NORM',
  };
}

// Pure synchronous SHA-256 implementation for deterministic append-only hash-chaining across browser & Node
export function sha256HexSync(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return H.map((v) => v.toString(16).padStart(8, '0')).join('');
}

export type LedgerEntryType = 'INFLOW' | 'MATERIAL_EXPENSE' | 'ADVANCE' | 'ADJUSTMENT';

export interface LedgerEntry {
  id: string;
  timestamp: string;
  type: LedgerEntryType;
  title: string;
  amountPaise: number;
  parentId?: string;
  voiceNoteTranscript?: string;
  voiceDuration?: string;
  varianceTag?: string;
  prevHash: string;
  entryHash: string;
}

export function computeLedgerEntryHash(
  entry: Omit<LedgerEntry, 'entryHash'>
): string {
  const canonical = [
    entry.id,
    entry.timestamp,
    entry.type,
    entry.title,
    String(entry.amountPaise),
    entry.parentId ?? '',
    entry.voiceNoteTranscript ?? '',
    entry.prevHash,
  ].join('|');
  return sha256HexSync(canonical);
}

export function appendChainedLedgerEntry(
  existing: LedgerEntry[],
  input: Omit<LedgerEntry, 'prevHash' | 'entryHash'>
): LedgerEntry[] {
  const prevHash =
    existing.length > 0 ? existing[existing.length - 1].entryHash : '0'.repeat(64);
  const fullWithoutHash: Omit<LedgerEntry, 'entryHash'> = {
    ...input,
    prevHash,
  };
  const entryHash = computeLedgerEntryHash(fullWithoutHash);
  return [...existing, { ...fullWithoutHash, entryHash }];
}

export function verifyLedgerChain(entries: LedgerEntry[]): boolean {
  let expectedPrev = '0'.repeat(64);
  for (const entry of entries) {
    if (entry.prevHash !== expectedPrev) return false;
    const expectedHash = computeLedgerEntryHash({
      id: entry.id,
      timestamp: entry.timestamp,
      type: entry.type,
      title: entry.title,
      amountPaise: entry.amountPaise,
      parentId: entry.parentId,
      voiceNoteTranscript: entry.voiceNoteTranscript,
      voiceDuration: entry.voiceDuration,
      varianceTag: entry.varianceTag,
      prevHash: entry.prevHash,
    });
    if (entry.entryHash !== expectedHash) return false;
    expectedPrev = entry.entryHash;
  }
  return true;
}

export interface MemberPayoutRow {
  memberId: string;
  memberName: string;
  upiId: string;
  approvedBags: number;
  approvedEarningsPaise: number;
  reworkEarningsPaise: number;
  advancesPaise: number;
  groupReservePaise: number;
  leaderFeePaise: number;
  netPayablePaise: number;
}

export function computeMemberPayoutTable(members: ShgMemberState[]): MemberPayoutRow[] {
  return members.map((m) => {
    const rawApprovedEarnings = m.approvedBags * m.pieceRatePaise;
    const deduction = Math.min(rawApprovedEarnings, m.reworkDeductionPaise ?? 0);
    const approvedEarningsPaise = rawApprovedEarnings - deduction;
    const grossPaise = approvedEarningsPaise + m.reworkEarningsPaise;
    const leaderFeePaise = Math.round(grossPaise * 0.06);
    const netPayablePaise = Math.max(
      0,
      approvedEarningsPaise +
        m.reworkEarningsPaise -
        m.advancesPaise -
        m.groupReservePaise -
        leaderFeePaise
    );
    return {
      memberId: m.id,
      memberName: m.name,
      upiId: m.upiId,
      approvedBags: m.approvedBags,
      approvedEarningsPaise,
      reworkEarningsPaise: m.reworkEarningsPaise,
      advancesPaise: m.advancesPaise,
      groupReservePaise: m.groupReservePaise,
      leaderFeePaise,
      netPayablePaise,
    };
  });
}

export type QuorumLockStatus = 'LOCKED' | 'PAUSED_DISPUTE' | 'UNLOCKED';

export function deriveQuorumStatus(members: ShgMemberState[]): {
  status: QuorumLockStatus;
  approvedCount: number;
  disputeCount: number;
  totalCount: number;
} {
  const approvedCount = members.filter((m) => m.voteStatus === 'APPROVED').length;
  const disputeCount = members.filter((m) => m.voteStatus === 'DISPUTE').length;
  const totalCount = members.length;

  let status: QuorumLockStatus = 'LOCKED';
  if (disputeCount > 0) {
    status = 'PAUSED_DISPUTE';
  } else if (approvedCount === totalCount && totalCount > 0) {
    status = 'UNLOCKED';
  }
  return { status, approvedCount, disputeCount, totalCount };
}

export function buildUpiDisbursementCsv(rows: MemberPayoutRow[], orderId: string): string {
  const header = [
    'Order ID',
    'Member Name',
    'UPI ID',
    'Approved Pieces',
    'Gross Earnings (INR)',
    'Rework Earnings (INR)',
    'Advances Deducted (INR)',
    'Group Reserve (INR)',
    'Leader Fee 6% (INR)',
    'Net Payable (INR)',
  ].join(',');

  const lines = rows.map((r) =>
    [
      orderId,
      r.memberName,
      r.upiId,
      r.approvedBags,
      (r.approvedEarningsPaise / 100).toFixed(2),
      (r.reworkEarningsPaise / 100).toFixed(2),
      (r.advancesPaise / 100).toFixed(2),
      (r.groupReservePaise / 100).toFixed(2),
      (r.leaderFeePaise / 100).toFixed(2),
      (r.netPayablePaise / 100).toFixed(2),
    ].join(',')
  );

  return [header, ...lines].join('\n');
}

export interface LokOsVoucher {
  voucherId: string;
  nrlmShgCode: string;
  shgName: string;
  meetingNumber: string;
  orderId: string;
  quorumVotes: string;
  grossInflowInr: string;
  totalMemberNetPayoutInr: string;
  groupReserveAddedInr: string;
  leaderFeeInr: string;
  ledgerRootHash: string;
  generatedAt: string;
}

export function buildLokOsVoucher(params: {
  orderId: string;
  shgName: string;
  rows: MemberPayoutRow[];
  ledgerEntries: LedgerEntry[];
  approvedCount: number;
  totalCount: number;
}): LokOsVoucher {
  const netSumPaise = params.rows.reduce((s, r) => s + r.netPayablePaise, 0);
  const reserveSumPaise = params.rows.reduce((s, r) => s + r.groupReservePaise, 0);
  const feeSumPaise = params.rows.reduce((s, r) => s + r.leaderFeePaise, 0);
  const inflowPaise = params.ledgerEntries
    .filter((l) => l.type === 'INFLOW')
    .reduce((s, l) => s + l.amountPaise, 0);
  const rootHash =
    params.ledgerEntries.length > 0
      ? params.ledgerEntries[params.ledgerEntries.length - 1].entryHash
      : '0'.repeat(64);

  return {
    voucherId: `LOKOS-${params.orderId}-V1`,
    nrlmShgCode: 'RJ-JPR-SHG-0419',
    shgName: params.shgName,
    meetingNumber: 'Weekly Meeting #42',
    orderId: params.orderId,
    quorumVotes: `${params.approvedCount}/${params.totalCount} Verbal & IVR Quorum`,
    grossInflowInr: formatPaiseToInr(inflowPaise, true),
    totalMemberNetPayoutInr: formatPaiseToInr(netSumPaise, true),
    groupReserveAddedInr: formatPaiseToInr(reserveSumPaise, true),
    leaderFeeInr: formatPaiseToInr(feeSumPaise, true),
    ledgerRootHash: rootHash,
    generatedAt: new Date().toISOString().slice(0, 10),
  };
}
