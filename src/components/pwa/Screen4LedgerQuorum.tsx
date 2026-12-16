import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Info,
  Lock,
  Mic,
  Plus,
  Receipt,
  ShieldCheck,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { formatPaiseToInr } from '../../utils/sakhiflowLogic';
import { InlineAudioPill } from './InlineAudioPill';

export const Screen4LedgerQuorum: React.FC = () => {
  const {
    members,
    bomBillImageUrl,
    bomAudit,
    leaderVoiceAttached,
    leaderVoiceTranscript,
    setLeaderVoiceTranscript,
    ledgerEntries,
    isLedgerChainValid,
    payoutRows,
    quorumState,
    activeDispute,
    lokOsModalOpen,
    setLokOsModalOpen,
    lokOsVoucher,
    loadClothBillPreset,
    uploadBomBillFile,
    attachLeaderVarianceVoice,
    addLinkedAdjustment,
    resolveDisputeAndRerequest,
    downloadUpiBatchCsv,
    downloadLedgerCsv,
    downloadLedgerJson,
  } = useSakhiFlowPwa();

  const billInputRef = useRef<HTMLInputElement | null>(null);
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjParentId, setAdjParentId] = useState(ledgerEntries[0]?.id ?? 'TXN-001');
  const [adjAmount, setAdjAmount] = useState<number>(-450);
  const [adjReason, setAdjReason] = useState('Local auto-rickshaw cloth pickup');
  const [adjVoice, setAdjVoice] = useState(
    'Paid ₹450 cash to auto-rickshaw for hauling 200m cotton rolls from mandi.'
  );

  const isUnlocked = quorumState.status === 'UNLOCKED';

  return (
    <div className="space-y-4">
      {/* 1. Kaccha Receipt Scanner & BOM Variance Auditor */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#17191C]">
              BOM Auditor, Ledger &amp; Quorum
            </h2>
            <p className="text-[11px] text-[#5C6066]">
              Kaccha bill jaanch, hash-chained khata aur 5/5 voice manzoori
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-[#F7F6F2] border border-[#E2DFD7] font-mono-tabular text-[10px] font-semibold text-[#15803D]">
            {isLedgerChainValid ? 'SHA-256 Chain OK' : 'Chain Alert'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            ref={billInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadBomBillFile(f);
            }}
          />
          <button
            type="button"
            onClick={() => billInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] hover:bg-[#EFECE6] text-xs font-semibold text-[#17191C] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1E3A5F]" />
            <span>Upload Bill</span>
          </button>
          <button
            type="button"
            data-testid="pwa-load-cloth-bill-btn"
            onClick={loadClothBillPreset}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#EFECE6] hover:bg-[#E2DFD7] text-xs font-semibold text-[#1E3A5F] cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Load ₹19,500 Cloth Bill</span>
          </button>
        </div>

        {bomAudit && (
          <div className="space-y-3 pt-1">
            {bomBillImageUrl && (
              <div className="rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#F7F6F2] max-h-40">
                <img
                  src={bomBillImageUrl}
                  alt="Scanned kaccha cloth cash memo bill totaling ₹19,500"
                  className="w-full h-40 object-cover object-top"
                />
              </div>
            )}

            {/* Extracted Line-Item Comparison Table */}
            <div className="rounded-lg border border-[#E2DFD7] overflow-hidden text-[11px]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F7F6F2] text-[#5C6066]">
                  <tr>
                    <th className="px-2.5 py-1.5 font-medium">Vendor / Item</th>
                    <th className="px-2.5 py-1.5 font-medium text-right">Billed</th>
                    <th className="px-2.5 py-1.5 font-medium text-right">BOM Norm</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-[#E2DFD7]">
                    <td className="px-2.5 py-2">
                      <div className="font-semibold text-[#17191C]">{bomAudit.vendor}</div>
                      <div className="text-[10px] text-[#5C6066]">{bomAudit.item}</div>
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono-tabular font-bold text-[#B45309]">
                      {formatPaiseToInr(bomAudit.billedPaise)}
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono-tabular font-semibold text-[#17191C]">
                      {formatPaiseToInr(bomAudit.expectedNormPaise)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Non-Accusatory VARIANCE_REVIEW (+77% Spike) Banner */}
            <div
              data-testid="pwa-variance-review-banner"
              className="rounded-lg bg-[#FFFBEB] border border-[#FCD34D] p-2.5 flex items-start gap-2"
            >
              <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="text-[11px] text-[#78350F] space-y-0.5">
                <div className="font-mono-tabular font-bold">
                  VARIANCE_REVIEW (+{bomAudit.variancePercent}% Above BOM Norm)
                </div>
                <p className="leading-snug">
                  Market prices shift often — please attach a 10-second Leader voice note
                  explaining the +{formatPaiseToInr(bomAudit.variancePaise)} difference for member
                  clarity.
                </p>
              </div>
            </div>

            {/* 10-Second Leader Voice Explanation Recorder/Player */}
            <div className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5 space-y-2">
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-[#5C6066]">
                10-Second Leader Voice Explanation
              </label>
              <textarea
                rows={2}
                value={leaderVoiceTranscript}
                onChange={(e) => setLeaderVoiceTranscript(e.target.value)}
                className="w-full rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px]"
              />
              {!leaderVoiceAttached ? (
                <button
                  type="button"
                  data-testid="pwa-attach-voice-btn"
                  onClick={() => attachLeaderVarianceVoice()}
                  className="w-full min-h-[40px] rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Record &amp; Bind 10s Voice Explanation to Ledger</span>
                </button>
              ) : (
                <InlineAudioPill
                  id="leader-variance-note"
                  spokenText={leaderVoiceTranscript}
                  transcript={leaderVoiceTranscript}
                  duration="0:10"
                />
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. Append-Only Hash-Chained Ledger Feed */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[#17191C]">
              Append-Only Hash-Chained Ledger
            </h3>
            <p className="text-[10px] text-[#5C6066]">
              Zero edit or delete actions — immutable SHA-256 linked rows
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAdjParentId(ledgerEntries[ledgerEntries.length - 1]?.id ?? 'TXN-001');
              setAdjOpen((v) => !v);
            }}
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#EFECE6] hover:bg-[#E2DFD7] text-[#1E3A5F] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Linked Adjustment</span>
          </button>
        </div>

        {adjOpen && (
          <div className="rounded-lg bg-[#F7F6F2] border border-[#1E3A5F]/35 p-2.5 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#5C6066] mb-0.5">Parent Row</label>
                <select
                  value={adjParentId}
                  onChange={(e) => setAdjParentId(e.target.value)}
                  className="w-full rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-1.5 text-[11px] font-mono-tabular"
                >
                  {ledgerEntries.map((entry) => (
                    <option key={entry.id} value={entry.id}>
                      {entry.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] text-[#5C6066] mb-0.5">Amount (₹)</label>
                <input
                  type="number"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(Number(e.target.value))}
                  className="w-full rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-1.5 text-[11px] font-mono-tabular"
                />
              </div>
            </div>
            <input
              type="text"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Adjustment title"
              className="w-full rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-1.5 text-[11px]"
            />
            <input
              type="text"
              value={adjVoice}
              onChange={(e) => setAdjVoice(e.target.value)}
              placeholder="Required voice note explanation"
              className="w-full rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2 py-1.5 text-[11px]"
            />
            <button
              type="button"
              onClick={() => {
                addLinkedAdjustment({
                  parentId: adjParentId,
                  amountRupees: adjAmount,
                  reason: adjReason,
                  voiceTranscript: adjVoice,
                });
                setAdjOpen(false);
              }}
              className="w-full min-h-[38px] rounded-lg bg-[#1E3A5F] text-white text-xs font-semibold cursor-pointer"
            >
              Append Linked Row + Voice Hash
            </button>
          </div>
        )}

        <div className="space-y-2">
          {ledgerEntries.map((entry) => (
            <div
              key={entry.id}
              data-testid={`pwa-ledger-row-${entry.id}`}
              className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-tabular text-[#5C6066]">
                    <span className="font-bold text-[#17191C]">{entry.id}</span>
                    <span>·</span>
                    <span>{entry.type}</span>
                    {entry.parentId && (
                      <span className="px-1.5 py-0.5 rounded-sm bg-[#FFFFFF] border border-[#E2DFD7]">
                        ↳ {entry.parentId}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-[#17191C] mt-0.5">{entry.title}</div>
                </div>
                <span
                  className={`font-mono-tabular text-xs font-bold shrink-0 ${
                    entry.amountPaise >= 0 ? 'text-[#15803D]' : 'text-[#17191C]'
                  }`}
                >
                  {entry.amountPaise >= 0 ? '+' : ''}
                  {formatPaiseToInr(entry.amountPaise)}
                </span>
              </div>

              {entry.voiceNoteTranscript && (
                <InlineAudioPill
                  id={`ledger-voice-${entry.id}`}
                  spokenText={entry.voiceNoteTranscript}
                  transcript={entry.voiceNoteTranscript}
                  duration={entry.voiceDuration ?? '0:08'}
                />
              )}

              <div className="flex items-center justify-between gap-2 pt-1 text-[10px] font-mono-tabular text-[#5C6066]">
                <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  hash: {entry.entryHash.slice(0, 12)}…
                </span>
                <span>prev: {entry.prevHash.slice(0, 8)}…</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ledger Export Actions */}
      <section className="grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="pwa-download-ledger-csv-btn"
          onClick={downloadLedgerCsv}
          className="min-h-[44px] rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] hover:bg-[#EFECE6] text-xs font-bold text-[#17191C] inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#1E3A5F]" />
          <span>Ledger CSV</span>
        </button>
        <button
          type="button"
          data-testid="pwa-download-ledger-json-btn"
          onClick={downloadLedgerJson}
          className="min-h-[44px] rounded-xl bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>Ledger JSON</span>
        </button>
      </section>

      {/* 3. Per-Member Itemized Payout Breakdown Table */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-2.5">
        <div className="text-xs font-bold text-[#17191C]">
          Per-Member Itemized Payout Breakdown
        </div>
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="border-b border-[#E2DFD7] text-[#5C6066]">
                <th className="py-1.5 pr-2 font-medium">Member</th>
                <th className="py-1.5 px-1.5 font-medium text-right">Appr.</th>
                <th className="py-1.5 px-1.5 font-medium text-right">Rework</th>
                <th className="py-1.5 px-1.5 font-medium text-right">Adv+Res</th>
                <th className="py-1.5 px-1.5 font-medium text-right">6% Fee</th>
                <th className="py-1.5 pl-1.5 font-medium text-right">Net ₹</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DFD7] font-mono-tabular">
              {payoutRows.map((row) => (
                <tr key={row.memberId}>
                  <td className="py-2 pr-2 font-sans font-semibold text-[#17191C]">
                    {row.memberName}
                  </td>
                  <td className="py-2 px-1.5 text-right">
                    {formatPaiseToInr(row.approvedEarningsPaise)}
                  </td>
                  <td className="py-2 px-1.5 text-right text-[#B45309]">
                    +{formatPaiseToInr(row.reworkEarningsPaise)}
                  </td>
                  <td className="py-2 px-1.5 text-right text-[#5C6066]">
                    -{formatPaiseToInr(row.advancesPaise + row.groupReservePaise)}
                  </td>
                  <td className="py-2 px-1.5 text-right text-[#5C6066]">
                    -{formatPaiseToInr(row.leaderFeePaise)}
                  </td>
                  <td className="py-2 pl-1.5 text-right font-bold text-[#15803D]">
                    {formatPaiseToInr(row.netPayablePaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Collective Voice Quorum Lock & Dispute Freeze */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden">
        <div
          data-testid="pwa-quorum-banner"
          className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-white ${
            quorumState.status === 'PAUSED_DISPUTE'
              ? 'bg-[#B91C1C]'
              : quorumState.status === 'UNLOCKED'
              ? 'bg-[#15803D]'
              : 'bg-[#1E3A5F]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {quorumState.status === 'UNLOCKED' ? (
              <Unlock className="w-4 h-4" />
            ) : quorumState.status === 'PAUSED_DISPUTE' ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span className="font-mono-tabular">
              {quorumState.status === 'UNLOCKED'
                ? `UNLOCKED (${quorumState.approvedCount}/${quorumState.totalCount} Quorum)`
                : quorumState.status === 'PAUSED_DISPUTE'
                ? `PAUSED_DISPUTE (${quorumState.disputeCount} Sawaal Raised)`
                : `LOCKED (${quorumState.approvedCount}/${quorumState.totalCount} Votes)`}
            </span>
          </span>
          <span className="text-[10px] font-normal opacity-90">Hard Payout Lock</span>
        </div>

        <div className="p-3.5 space-y-3">
          {/* Per-Member Vote Badges */}
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => {
              const badgeStyle =
                m.voteStatus === 'APPROVED'
                  ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                  : m.voteStatus === 'DISPUTE'
                  ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                  : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#5C6066]';
              const icon =
                m.voteStatus === 'APPROVED' ? '✓' : m.voteStatus === 'DISPUTE' ? '⚠️' : '⏳';
              return (
                <span
                  key={m.id}
                  data-testid={`pwa-vote-badge-${m.id}`}
                  className={`px-2 py-1 rounded-md border text-[11px] font-semibold ${badgeStyle}`}
                >
                  {m.name}:{' '}
                  {m.voteStatus === 'APPROVED'
                    ? 'Approved'
                    : m.voteStatus === 'DISPUTE'
                    ? 'Sawaal Hai'
                    : 'Pending'}{' '}
                  {icon}
                </span>
              );
            })}
          </div>

          {/* Active Dispute Card (when paused) */}
          {activeDispute && (
            <div
              data-testid="pwa-active-dispute-card"
              className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#B91C1C]">
                <span>Active Dispute · {activeDispute.memberName}</span>
                <span className="font-mono-tabular">{activeDispute.contestedAmountInr}</span>
              </div>

              <InlineAudioPill
                id={`dispute-audio-${activeDispute.memberId}`}
                spokenText={activeDispute.hindiAudioText}
                transcript={activeDispute.hindiAudioText}
                duration={activeDispute.duration}
                tone="warn"
              />

              <button
                type="button"
                data-testid="pwa-resolve-dispute-btn"
                onClick={resolveDisputeAndRerequest}
                className="w-full min-h-[42px] rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Resolve &amp; Re-request Quorum
              </button>
            </div>
          )}

          {/* 5. Gated Payout Export Buttons */}
          <div className="grid grid-cols-1 gap-2 pt-1">
            <button
              type="button"
              data-testid="pwa-download-upi-csv-btn"
              disabled={!isUnlocked}
              onClick={downloadUpiBatchCsv}
              className={`w-full min-h-[46px] rounded-xl px-3.5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                isUnlocked
                  ? 'bg-[#15803D] hover:bg-[#166534] text-white cursor-pointer'
                  : 'bg-[#EFECE6] text-[#5C6066] cursor-not-allowed'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Download UPI Disbursement Batch CSV</span>
            </button>

            <button
              type="button"
              data-testid="pwa-lokos-voucher-btn"
              disabled={!isUnlocked}
              onClick={() => setLokOsModalOpen(true)}
              className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                isUnlocked
                  ? 'bg-[#FFFFFF] border-[#1E3A5F] text-[#1E3A5F] hover:bg-[#F7F6F2] cursor-pointer'
                  : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#5C6066] cursor-not-allowed'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Download LokOS Order Profit Voucher</span>
            </button>
          </div>
        </div>
      </section>

      {/* LokOS Voucher Preview Modal */}
      {lokOsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lokos-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#15803D]" />
                <div>
                  <h3 id="lokos-modal-title" className="font-display text-base font-bold text-[#17191C]">
                    NRLM LokOS Order Profit Voucher
                  </h3>
                  <p className="font-mono-tabular text-[11px] text-[#5C6066]">
                    {lokOsVoucher.voucherId} · {lokOsVoucher.nrlmShgCode}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLokOsModalOpen(false)}
                aria-label="Close LokOS preview"
                className="p-1 rounded-md text-[#5C6066] hover:bg-[#EFECE6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="rounded-xl bg-[#F7F6F2] border border-[#E2DFD7] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#5C6066]">SHG &amp; Meeting</dt>
                <dd className="font-semibold text-[#17191C]">
                  {lokOsVoucher.shgName} ({lokOsVoucher.meetingNumber})
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6066]">Quorum Approval</dt>
                <dd className="font-mono-tabular font-bold text-[#15803D]">
                  {lokOsVoucher.quorumVotes}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6066]">Total Member Net Payout</dt>
                <dd className="font-mono-tabular font-bold text-[#17191C]">
                  {lokOsVoucher.totalMemberNetPayoutInr}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5C6066]">Group Reserve + 6% Leader Fee</dt>
                <dd className="font-mono-tabular font-semibold text-[#1E3A5F]">
                  {lokOsVoucher.groupReserveAddedInr} + {lokOsVoucher.leaderFeeInr}
                </dd>
              </div>
              <div className="pt-2 border-t border-[#E2DFD7]">
                <dt className="text-[10px] text-[#5C6066]">Immutable SHA-256 Ledger Root Hash</dt>
                <dd className="font-mono-tabular text-[10px] text-[#17191C] break-all mt-0.5">
                  {lokOsVoucher.ledgerRootHash}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => {
                const jsonBlob = new Blob([JSON.stringify(lokOsVoucher, null, 2)], {
                  type: 'application/json',
                });
                const url = URL.createObjectURL(jsonBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${lokOsVoucher.voucherId}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                setLokOsModalOpen(false);
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-bold cursor-pointer"
            >
              Download LokOS Voucher JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
