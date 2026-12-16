import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { formatPaiseToInr } from '../../utils/sakhiflowLogic';
import { InlineAudioPill } from './InlineAudioPill';

export const Screen1QuoteGuard: React.FC = () => {
  const {
    inquiryText,
    setInquiryText,
    parsedInquiry,
    fairPriceBreakdown,
    selectedOfferId,
    setSelectedOfferId,
    bilingualQuotePreview,
    orderLocked,
    loadLowballPreset,
    copyQuoteToClipboard,
    sendWhatsAppQuote,
    confirmOrderAndAllocate,
  } = useSakhiFlowPwa();

  const isUnderpriced = fairPriceBreakdown.deficitTotalPaise < 0;

  return (
    <div className="space-y-4">
      {/* 1. Multi-Format Inquiry Input Card */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#17191C]">
              Order Intake &amp; FairPrice Guard
            </h2>
            <p className="text-[11px] text-[#5C6066]">
              Kharedar ka daam aur sahi laagat turant jaanchein
            </p>
          </div>
          <button
            type="button"
            onClick={loadLowballPreset}
            data-testid="pwa-load-lowball-btn"
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#EFECE6] hover:bg-[#E2DFD7] text-[#1E3A5F] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            Load Lowball Inquiry
          </button>
        </div>

        <label htmlFor="sakhiflow-inquiry-input" className="sr-only">
          Buyer Inquiry Text or Voice Transcript
        </label>
        <textarea
          id="sakhiflow-inquiry-input"
          rows={2}
          value={inquiryText}
          onChange={(e) => setInquiryText(e.target.value)}
          placeholder="Paste WhatsApp message or speak inquiry…"
          className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2 text-xs text-[#17191C] focus:outline-2 focus:outline-[#1E3A5F]"
        />

        {/* Extracted Entity Chips */}
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] px-2.5 py-1.5">
            <div className="text-[10px] text-[#5C6066]">Product</div>
            <div className="font-semibold text-[#17191C] truncate">{parsedInquiry.product}</div>
          </div>
          <div className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] px-2.5 py-1.5">
            <div className="text-[10px] text-[#5C6066]">Quantity &amp; Deadline</div>
            <div className="font-mono-tabular font-semibold text-[#17191C]">
              {parsedInquiry.quantity} pcs · {parsedInquiry.deadlineDays} Days
            </div>
          </div>
          <div className="col-span-2 rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-[#5C6066]">Buyer Offer</span>
            <span className="font-mono-tabular font-bold text-[#17191C]">
              {formatPaiseToInr(parsedInquiry.buyerOfferTotalPaise)} (
              {formatPaiseToInr(parsedInquiry.buyerOfferPerUnitPaise)}/pc)
            </span>
          </div>
        </div>
      </section>

      {/* 2. Underpricing Alert & True Floor Breakdown Card */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden">
        {isUnderpriced ? (
          <div
            role="alert"
            data-testid="pwa-deficit-banner"
            className="bg-[#B91C1C] text-white px-3.5 py-2.5 flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-xs font-bold font-mono-tabular">
                {formatPaiseToInr(fairPriceBreakdown.deficitTotalPaise)} Total Loss (
                {formatPaiseToInr(fairPriceBreakdown.deficitPerUnitPaise)}/pc below True Floor)
              </div>
              <p className="text-[11px] text-white/90">
                Warning: Buyer rate cuts artisan wages &amp; material wastage buffer.
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-[#15803D] text-white px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Offer meets protected SHG True Floor.</span>
          </div>
        )}

        <div className="p-3.5 space-y-3">
          {/* State / MGNREGA Fair Wage Floor Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DFD7]">
            <span className="text-[11px] font-medium text-[#5C6066]">
              State / MGNREGA Wage Check (₹240/day)
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  fairPriceBreakdown.buyerWageStatus === 'Compliant'
                    ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#15803D]'
                    : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
                }`}
              >
                Buyer: {fairPriceBreakdown.buyerWageStatus}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D]">
                Floor: {fairPriceBreakdown.floorWageStatus}
              </span>
            </div>
          </div>

          {/* Deterministic Itemized Paise Breakdown */}
          <dl className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5C6066]">Base Labor Wage (₹272/day eq.)</dt>
              <dd className="font-mono-tabular font-medium text-[#17191C] whitespace-nowrap shrink-0">
                {formatPaiseToInr(fairPriceBreakdown.baseLaborTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.baseLaborPerUnitPaise)}/pc)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5C6066]">Raw Material + 8% Wastage Buffer</dt>
              <dd className="font-mono-tabular font-medium text-[#17191C] whitespace-nowrap shrink-0">
                {formatPaiseToInr(fairPriceBreakdown.rawMaterialWithWasteTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.rawMaterialWithWastePerUnitPaise)}/pc)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5C6066]">Household / Utility Overhead</dt>
              <dd className="font-mono-tabular font-medium text-[#17191C] whitespace-nowrap shrink-0">
                {formatPaiseToInr(fairPriceBreakdown.householdOverheadTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.householdOverheadPerUnitPaise, true)}/pc)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5C6066]">Working Capital Cost</dt>
              <dd className="font-mono-tabular font-medium text-[#17191C] whitespace-nowrap shrink-0">
                {formatPaiseToInr(fairPriceBreakdown.workingCapitalTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.workingCapitalPerUnitPaise)}/pc)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#5C6066]">6% Transparent Leader Fee</dt>
              <dd className="font-mono-tabular font-medium text-[#1E3A5F] whitespace-nowrap shrink-0">
                {formatPaiseToInr(fairPriceBreakdown.leaderFeeTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.leaderFeePerUnitPaise, true)}/pc)
              </dd>
            </div>
            <div className="pt-2 mt-1 border-t border-[#E2DFD7] flex items-center justify-between gap-2">
              <dt className="font-bold text-[#17191C]">True Floor Total</dt>
              <dd
                data-testid="pwa-true-floor-total"
                className="font-mono-tabular text-sm font-bold text-[#15803D] whitespace-nowrap shrink-0"
              >
                {formatPaiseToInr(fairPriceBreakdown.trueFloorTotalPaise)} (
                {formatPaiseToInr(fairPriceBreakdown.trueFloorPerUnitPaise)}/pc)
              </dd>
            </div>
          </dl>

          <InlineAudioPill
            id="quote-guard-ai-note"
            spokenText="Savadhan Didi. Buyer ka 27,000 rupaye ka offer true floor 39,500 se 12,500 rupaye kam hai. Sahi rate 79 rupaye per bag hai."
            transcript="दीदी, ₹27,000 में प्रति बैग ₹25 घाटा होगा। 8% कपड़ा वेस्टेज और 6% लीडर शुल्क जोड़कर सही न्यूनतम दाम ₹79/बैग (₹39,500) है।"
            duration="0:10"
            tone={isUnderpriced ? 'warn' : 'default'}
          />
        </div>
      </section>

      {/* 3. 3 Value-Engineered Counter-Offer Cards */}
      <section className="rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#17191C]">
          <Sparkles className="w-3.5 h-3.5 text-[#1E3A5F]" />
          <span>3 Value-Engineered Counter-Offers</span>
        </div>

        <div className="space-y-2">
          {fairPriceBreakdown.counterOffers.map((opt) => {
            const active = selectedOfferId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedOfferId(opt.id)}
                className={`w-full text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E3A5F]/6 border-[#1E3A5F]'
                    : 'bg-[#F7F6F2] border-[#E2DFD7] hover:border-[#1E3A5F]/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#17191C]">{opt.label}</div>
                    <p className="text-[11px] text-[#5C6066] mt-0.5">{opt.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0 font-mono-tabular">
                    <div className="text-xs font-bold text-[#1E3A5F]">
                      {formatPaiseToInr(opt.totalPricePaise)}
                    </div>
                    <div className="text-[10px] text-[#5C6066]">
                      {opt.quantity} @ {formatPaiseToInr(opt.unitPricePaise)}/pc
                    </div>
                  </div>
                </div>
                <div className="mt-1.5 text-[10px] text-[#0F4C5C] font-medium">{opt.specNote}</div>
              </button>
            );
          })}
        </div>

        {/* Bilingual Message Preview + 1-Tap Copy & WhatsApp Actions */}
        <div className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C6066]">
            WhatsApp Counter-Offer Preview
          </div>
          <p className="text-[11px] text-[#17191C] leading-snug">{bilingualQuotePreview}</p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={copyQuoteToClipboard}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:bg-[#EFECE6] text-xs font-semibold text-[#17191C] cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Quote</span>
            </button>
            <button
              type="button"
              onClick={sendWhatsAppQuote}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#075E54] hover:bg-[#054A42] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send WhatsApp Quote</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Order Lock Trigger */}
      <button
        type="button"
        onClick={confirmOrderAndAllocate}
        data-testid="pwa-confirm-allocate-btn"
        className="w-full min-h-[48px] rounded-xl bg-[#1E3A5F] hover:bg-[#152B47] text-white px-4 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
      >
        {orderLocked ? <Check className="w-4 h-4 text-[#4ADE80]" /> : null}
        <span>
          {orderLocked
            ? 'Order Locked · View Live 5-Member Board'
            : 'Confirm Order & Auto-Allocate'}
        </span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
