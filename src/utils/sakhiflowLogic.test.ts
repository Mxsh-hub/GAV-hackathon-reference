import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendChainedLedgerEntry,
  buildGoldenRescuePlan,
  buildLokOsVoucher,
  buildUpiDisbursementCsv,
  computeFairPriceBreakdownPaise,
  computeMemberPayoutTable,
  computeReworkSplitPaise,
  createInitialShgMembers,
  deriveQuorumStatus,
  evaluateBomVariance,
  formatPaiseToInr,
  GOLDEN_LOWBALL_INQUIRY_TEXT,
  parseInquiryText,
  verifyLedgerChain,
} from './sakhiflowLogic.ts';
import type { LedgerEntry } from './sakhiflowLogic.ts';

test('Screen 1: Golden lowball inquiry computes ₹39,500 floor vs ₹27,000 offer (-₹12,500 / -₹25/pc)', () => {
  const parsed = parseInquiryText(GOLDEN_LOWBALL_INQUIRY_TEXT);
  assert.equal(parsed.quantity, 500);
  assert.equal(parsed.deadlineDays, 10);
  assert.equal(parsed.buyerOfferTotalPaise, 2700000);
  assert.equal(parsed.buyerOfferPerUnitPaise, 5400);

  const breakdown = computeFairPriceBreakdownPaise(parsed);
  assert.equal(breakdown.trueFloorPerUnitPaise, 7900);
  assert.equal(breakdown.trueFloorTotalPaise, 3950000);
  assert.equal(breakdown.deficitTotalPaise, -1250000);
  assert.equal(breakdown.deficitPerUnitPaise, -2500);
  assert.equal(breakdown.buyerWageStatus, 'Below Minimum Wage');
  assert.equal(breakdown.floorWageStatus, 'Compliant');
  assert.equal(formatPaiseToInr(breakdown.trueFloorTotalPaise), '₹39,500');

  const optB = breakdown.counterOffers.find((c) => c.id === 'B')!;
  assert.equal(optB.quantity, 340);
  assert.equal(optB.totalPricePaise, 2686000); // ₹26,860 within ₹27,000 cap
});

test('Screen 2: 5 SHG members total 500 bags and Golden Rescue redistributes 25 deficit cleanly (8 to Kavya, 17 to Meena)', () => {
  const members = createInitialShgMembers();
  assert.equal(members.length, 5);
  const totalAssigned = members.reduce((s, m) => s + m.assignedBags, 0);
  assert.equal(totalAssigned, 500);

  const plan = buildGoldenRescuePlan(members, 15, 10, 'Family emergency');
  assert.equal(plan.deficitBags, 25);
  assert.equal(plan.kavyaExtraBags, 8);
  assert.equal(plan.meenaOverflowBags, 7);
  assert.equal(plan.meenaBaseExtraBags, 10);
  assert.equal(plan.handoffToKavyaMeters, 3.2);
  assert.equal(plan.handoffToMeenaMeters, 6.8);
  assert.equal(plan.handoffToKavyaMeters + plan.handoffToMeenaMeters, 10);
});

test('Screen 2: rescue report for a non-Sunita member uses that source and real peer IDs', () => {
  const members = createInitialShgMembers();
  const plan = buildGoldenRescuePlan(members, 100, 4, 'Member family emergency', 'priya');
  assert.equal(plan.sourceMemberId, 'priya');
  assert.equal(plan.sourceMemberName, 'Priya');
  assert.equal(plan.deficitBags, 20);
  assert.equal(plan.peerMemberIds[0], 'meena');
  assert.equal(plan.peerMemberIds[1], 'kavya');
});

test('Screen 3: 70/30 Day-2 rework piece-rate split is exact in integer paise', () => {
  const split = computeReworkSplitPaise(3400, 2);
  assert.equal(split.originalMakerUnitPaise, 2380);
  assert.equal(split.reworkFixerUnitPaise, 1020);
  assert.equal(split.originalMakerUnitPaise + split.reworkFixerUnitPaise, 3400);
});

test('Screen 4: BOM variance flags ₹19,500 vs ₹11,000 as +77% VARIANCE_REVIEW & SHA-256 chain verifies', () => {
  const audit = evaluateBomVariance(1950000, 1100000);
  assert.equal(audit.variancePercent, 77);
  assert.equal(audit.status, 'VARIANCE_REVIEW');

  let chain: LedgerEntry[] = [];
  chain = appendChainedLedgerEntry(chain, {
    id: 'L-1',
    timestamp: 'Day 1 · 10:00',
    type: 'INFLOW',
    title: 'Buyer 50% Escrow Advance',
    amountPaise: 1975000,
  });
  chain = appendChainedLedgerEntry(chain, {
    id: 'L-2',
    timestamp: 'Day 2 · 14:20',
    type: 'MATERIAL_EXPENSE',
    title: 'Rajesh Fabrics Cash Memo',
    amountPaise: -1950000,
    varianceTag: 'VARIANCE_REVIEW (+77%)',
    voiceNoteTranscript: 'Market scarcity spike on 240 GSM organic cotton.',
  });

  assert.equal(verifyLedgerChain(chain), true);

  // Tamper check must fail verification
  const tampered = [...chain];
  tampered[0] = { ...tampered[0], amountPaise: 100 };
  assert.equal(verifyLedgerChain(tampered), false);

  const members = createInitialShgMembers();
  assert.equal(deriveQuorumStatus(members).status, 'LOCKED');

  const rows = computeMemberPayoutTable(members);
  const csv = buildUpiDisbursementCsv(rows, 'ORD-500-TOTE');
  assert.match(csv, /Sunita,sunita\.devi@oksbi/);

  const unlockedMembers = members.map((m) => ({ ...m, voteStatus: 'APPROVED' as const }));
  assert.equal(deriveQuorumStatus(unlockedMembers).status, 'UNLOCKED');

  const voucher = buildLokOsVoucher({
    orderId: 'ORD-500-TOTE',
    shgName: 'Ujala Mahila SHG',
    rows,
    ledgerEntries: chain,
    approvedCount: 5,
    totalCount: 5,
  });
  assert.equal(voucher.ledgerRootHash, chain[1].entryHash);
});
