import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, ScanEye, Upload, Wrench } from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { formatPaiseToInr } from '../../utils/sakhiflowLogic';
import { InlineAudioPill } from './InlineAudioPill';

export const Screen3Day2Qa: React.FC = () => {
  const {
    members,
    goldenSampleImageUrl,
    day2SampleImageUrl,
    selectedQaMemberId,
    setSelectedQaMemberId,
    reworkFixerId,
    setReworkFixerId,
    reworkSplit,
    loadDay2SamplePreset,
    uploadDay2SampleFile,
    approveMemberDay2Batch,
    requestMemberDay2Rework,
  } = useSakhiFlowPwa();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReworkOpen, setConfirmReworkOpen] = useState<boolean>(false);

  const selectedMember =
    members.find((m) => m.id === selectedQaMemberId) ?? members[1] ?? members[0];
  const pendingQueue = members.filter((m) => m.qaStatus === 'PENDING_DAY2');
  const queueToShow = pendingQueue.length > 0 ? pendingQueue : members.slice(0, 3);
  const fixerOptions = members.filter((m) => m.id !== selectedMember.id);
  const chosenFixer = members.find((m) => m.id === reworkFixerId) ?? fixerOptions[0];

  const similarityPassed = selectedMember.qaSimilarityScore >= 90;

  return (
    <div className="space-y-4">
      {/* 1. Pending QA Queue Strip */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#17191C]">
              Day-2 Golden Sample QA Gate
            </h2>
            <p className="text-[11px] text-[#5C6066]">
              Pehle 2 piece ki jaanch — bada nuksaan rokein
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] border border-[#FCD34D] text-[#B45309] font-mono-tabular text-[10px] font-bold">
            {pendingQueue.length} Pending QA
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {queueToShow.map((m) => {
            const active = m.id === selectedMember.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedQaMemberId(m.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                    : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#17191C] hover:border-[#1E3A5F]/40'
                }`}
              >
                {m.name} ·{' '}
                <span className="font-mono-tabular">
                  {m.qaStatus === 'APPROVED'
                    ? '✓'
                    : m.qaStatus === 'REWORK_ASSIGNED'
                    ? 'Rework'
                    : `${m.qaSimilarityScore}%`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sample Upload & Demo Preset Control */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadDay2SampleFile(file);
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] hover:bg-[#EFECE6] text-xs font-semibold text-[#17191C] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1E3A5F]" />
            <span>Upload Photo</span>
          </button>
          <button
            type="button"
            onClick={loadDay2SamplePreset}
            data-testid="pwa-load-day2-btn"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#EFECE6] hover:bg-[#E2DFD7] text-xs font-semibold text-[#1E3A5F] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Load Day-2 Sample Photo</span>
          </button>
        </div>
      </section>

      {/* 2. Side-by-Side Visual Comparison Card */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          {/* Left: Approved Golden Sample */}
          <div className="space-y-1.5">
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#F7F6F2] relative">
              <img
                src={goldenSampleImageUrl}
                alt="Approved Golden Sample reference cotton bag"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-sm bg-[#15803D] text-white text-[9px] font-bold">
                Golden Sample
              </span>
            </div>
            <div className="text-[10px] font-medium text-[#5C6066]">
              Target Spec · 14&quot;×16&quot; · Balanced D65
            </div>
          </div>

          {/* Right: Member Day-2 Sample */}
          <div className="space-y-1.5">
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#E2DFD7] bg-[#F7F6F2] relative">
              <img
                src={day2SampleImageUrl}
                alt="Member Day-2 tote bag beside ₹10 currency note scale"
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-sm bg-[#1E3A5F] text-white text-[9px] font-bold">
                {selectedMember.name} · Day 2
              </span>
            </div>
            <div className="text-[10px] font-medium text-[#0F4C5C]">
              ₹10 Note Scale + D65 Normalized
            </div>
          </div>
        </div>

        {/* Automated Vision Metrics Bar */}
        <div
          className={`rounded-lg border p-2.5 space-y-1.5 ${
            similarityPassed
              ? 'bg-[#DCFCE7] border-[#86EFAC]'
              : 'bg-[#FEF3C7] border-[#FCD34D]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-[#17191C]">
              <ScanEye className="w-4 h-4 text-[#1E3A5F]" />
              <span>DINOv2 Similarity Score</span>
            </span>
            <span
              data-testid="pwa-dinov2-score"
              className={`font-mono-tabular ${
                similarityPassed ? 'text-[#15803D]' : 'text-[#B45309]'
              }`}
            >
              {selectedMember.qaSimilarityScore}% vs 90% threshold
            </span>
          </div>
          <p className="text-[11px] font-medium text-[#17191C]">
            Defect Callout: <strong>{selectedMember.qaDefectNote}</strong>
          </p>
        </div>

        <InlineAudioPill
          id={`qa-voice-${selectedMember.id}`}
          spokenText={`${selectedMember.name} behen ke Day-2 bag mein handle stitch alignment 9 millimeter offset hai. Quality Didi chahen toh Meena behen ko 70-30 rework de sakti hain.`}
          transcript={`${selectedMember.name} के बैग में हैंडल की सिलाई 9mm तिरछी है। 70/30 नियम से मीना से सुधार करवा सकते हैं।`}
          duration="0:08"
        />
      </section>

      {/* 3. Quality Didi Verdict & 70/30 Rework Split Bar */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="text-xs font-bold text-[#17191C]">
          Quality Didi Verdict &amp; 70/30 Fair Rework Split
        </div>

        {/* Two Large Decision Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid="pwa-qa-approve-btn"
            onClick={() => {
              approveMemberDay2Batch(selectedMember.id);
              setConfirmReworkOpen(false);
            }}
            disabled={selectedMember.qaStatus === 'APPROVED'}
            className={`min-h-[46px] rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              selectedMember.qaStatus === 'APPROVED'
                ? 'bg-[#86EFAC] cursor-not-allowed'
                : 'bg-[#15803D] hover:bg-[#166534] cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Approve Batch</span>
          </button>
          <button
            type="button"
            data-testid="pwa-qa-rework-toggle-btn"
            onClick={() => setConfirmReworkOpen(true)}
            disabled={selectedMember.qaStatus === 'REWORK_ASSIGNED'}
            className={`min-h-[46px] rounded-xl text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              selectedMember.qaStatus === 'REWORK_ASSIGNED'
                ? 'bg-[#FCD34D] cursor-not-allowed'
                : 'bg-[#D97706] hover:bg-[#B45309] cursor-pointer'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Request Rework</span>
          </button>
        </div>

        {/* Rework Fixer Dropdown & Live 70/30 Split Preview */}
        {confirmReworkOpen && (
          <div className="rounded-lg bg-[#FFFBEB] border border-[#FCD34D] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="rework-fixer-select"
                className="text-[11px] font-semibold text-[#17191C]"
              >
                Assign Rework Fixer:
              </label>
              <select
                id="rework-fixer-select"
                value={reworkFixerId}
                onChange={(e) => setReworkFixerId(e.target.value)}
                className="rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#17191C]"
              >
                {fixerOptions.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (Spare +{f.spareDailyCapacity}/day)
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-lg bg-[#FFFFFF] border border-[#FDE68A] p-2.5 space-y-1.5 text-[11px]">
              <div className="font-semibold text-[#17191C]">
                Live 70/30 Piece-Rate Split ({reworkSplit.affectedQty} Day-2 Bags @{' '}
                {formatPaiseToInr(reworkSplit.totalPieceRatePaise)}/pc)
              </div>
              <div className="flex items-center justify-between gap-2 font-mono-tabular">
                <span className="text-[#5C6066] truncate">
                  70% Maker ({selectedMember.name})
                </span>
                <strong className="text-[#17191C] whitespace-nowrap shrink-0">
                  {formatPaiseToInr(reworkSplit.originalMakerUnitPaise, true)}/pc (
                  {formatPaiseToInr(reworkSplit.originalMakerTotalPaise, true)})
                </strong>
              </div>
              <div className="flex items-center justify-between gap-2 font-mono-tabular">
                <span className="text-[#B45309] truncate">
                  30% Fixer ({chosenFixer?.name})
                </span>
                <strong className="text-[#B45309] whitespace-nowrap shrink-0">
                  +{formatPaiseToInr(reworkSplit.reworkFixerUnitPaise, true)}/pc (+
                  {formatPaiseToInr(reworkSplit.reworkFixerTotalPaise, true)})
                </strong>
              </div>
            </div>

            <button
              type="button"
              data-testid="pwa-confirm-rework-btn"
              onClick={() => {
                requestMemberDay2Rework(selectedMember.id, chosenFixer?.id ?? 'meena');
                setConfirmReworkOpen(false);
              }}
              className="w-full min-h-[42px] rounded-lg bg-[#17191C] hover:bg-[#2E3138] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              Confirm 70/30 Rework Assignment to {chosenFixer?.name}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
