import React, { useState } from 'react';
import { CheckSquare, ShieldCheck, Square, X } from 'lucide-react';
import { useSutra } from '../context/SutraContext';

export const VarianceModal: React.FC = () => {
  const {
    activeCraft,
    proposal,
    isVarianceModalOpen,
    setIsVarianceModalOpen,
    confirmVarianceAndDispatch,
  } = useSutra();

  const [checked, setChecked] = useState(false);

  if (!isVarianceModalOpen) return null;

  const handleClose = () => {
    setChecked(false);
    setIsVarianceModalOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="variance-title"
      className="fixed inset-0 z-50 bg-[#17191C]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#15803D] shrink-0" />
            <h3 id="variance-title" className="font-display text-lg font-semibold text-[#17191C]">
              Handmade Variance Clause
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close variance dialog"
            className="p-1 rounded-md text-[#5C6066] hover:text-[#17191C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#5C6066] leading-relaxed">
          Confirm authentic handcraft tolerances before dispatching this bulk lot to SHG Leader{' '}
          <span className="font-medium text-[#17191C]">{activeCraft.personas.leader.name}</span>:
        </p>

        <ul className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-3.5 space-y-1.5 text-xs text-[#17191C]">
          <li>Natural dye &amp; finish batch variance: ±4%</li>
          <li>Hand-worked motif alignment tolerance: ±3 mm</li>
          <li className="font-mono-tabular">
            Material advance escrow: {proposal.advancePercent}% (₹
            {proposal.advanceAmount.toLocaleString('en-IN')})
          </li>
        </ul>

        <button
          type="button"
          onClick={() => setChecked((v) => !v)}
          className="w-full flex items-start gap-2.5 p-3 rounded-lg border border-[#E2DFD7] hover:bg-[#F7F6F2] text-left cursor-pointer transition-colors"
        >
          {checked ? (
            <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
          ) : (
            <Square className="w-4 h-4 text-[#5C6066] shrink-0 mt-0.5" />
          )}
          <span className="text-xs text-[#17191C] leading-relaxed">
            I accept natural {activeCraft.category.toLowerCase()} variations as authentic {activeCraft.giCode} craft proof.
          </span>
        </button>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#5C6066] hover:text-[#17191C] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!checked}
            onClick={() => {
              setChecked(false);
              confirmVarianceAndDispatch();
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              checked
                ? 'bg-[#1E3A5F] hover:bg-[#152B47] text-white cursor-pointer'
                : 'bg-[#EFECE6] text-[#9A9FA6] cursor-not-allowed'
            }`}
          >
            Confirm &amp; Send to SHG Leader
          </button>
        </div>
      </div>
    </div>
  );
};
