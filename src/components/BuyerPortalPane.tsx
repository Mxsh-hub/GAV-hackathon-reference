import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Flame,
  Handshake,
  Headphones,
  Palette,
  Pause,
  Send,
  ShieldCheck,
  Square,
  UserCheck,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSutraSimulation } from '../context/SutraSimulationContext';
import { CraftImageFrame } from './CraftImageFrame';

export const BuyerPortalPane: React.FC = () => {
  const {
    activeCraft,
    isPlayingVoice,
    activeVoiceSource,
    togglePlayVoice,
    chatMessages,
    proposedTerms,
    negotiationState,
    sendBuyerMessage,
    sendTermsToArtisan,
    isVarianceModalOpen,
    setIsVarianceModalOpen,
    acceptHandmadeVariance,
  } = useSutraSimulation();

  const [inputValue, setInputValue] = useState('');
  const [varianceChecked, setVarianceChecked] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const isPlayingBuyerMaker = isPlayingVoice && activeVoiceSource === 'buyer-passport';
  const lowballSamplePrice =
    activeCraft.id === 'pochampally-ikat'
      ? 1600
      : activeCraft.id === 'moradabad-brass'
      ? 1950
      : 480;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatMessages.length]);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    sendBuyerMessage(inputValue);
    setInputValue('');
  };

  return (
    <section
      aria-label="B2B Boutique Buyer Portal and Shielded Negotiator"
      className="flex flex-col h-full bg-[#111827] border border-white/10 rounded-xl overflow-hidden relative"
    >
      {/* Pane Header */}
      <div className="px-4 py-3 border-b border-white/10 bg-[#1E293B]/60 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#E05A47]">Stage 5 · ONDC Syndicate Storefront</p>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
            B2B Buyer Portal &amp; Negotiator
          </h2>
        </div>
        <span className="text-[11px] font-mono-tabular text-[#10B981]">
          {activeCraft.makerProceedsShare}% Direct
        </span>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto sutra-scroll p-3.5 space-y-3.5">
        {/* Living Craft Passport Card */}
        <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden shrink-0">
          <div className="relative aspect-[16/10] bg-[#161F30] overflow-hidden">
            <CraftImageFrame
              src={activeCraft.imageUrl}
              alt={`${activeCraft.craftName} calibrated buyer preview`}
              className="w-full h-full object-cover"
              style={{ filter: 'brightness(1.05) contrast(1.06) saturate(1.08)' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-transparent to-black/30" />
            <div className="absolute top-2.5 left-2.5 bg-[#0B1120]/85 backdrop-blur px-2 py-0.5 rounded border border-[#10B981]/50 text-[10px] font-mono-tabular text-[#10B981]">
              {activeCraft.giTag.split('(')[0].trim()} · D65 True Color
            </div>
            <button
              type="button"
              onClick={() => togglePlayVoice('buyer-passport')}
              className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0B1120]/90 hover:bg-[#1E293B] border border-white/15 text-xs text-[#F8FAFC] cursor-pointer transition-colors"
            >
              <span className="inline-flex items-center gap-2 font-medium truncate">
                <Headphones className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span className="truncate">
                  {isPlayingBuyerMaker
                    ? 'Playing Maker Voice + Translation...'
                    : 'Hear the Maker (5s Original Voice + Translation)'}
                </span>
              </span>
              {isPlayingBuyerMaker ? (
                <Pause className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              ) : (
                <span className="text-[10px] font-mono-tabular text-[#F59E0B] shrink-0">
                  PLAY
                </span>
              )}
            </button>
          </div>

          <div className="p-3 space-y-2">
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC] leading-snug">
              {activeCraft.craftName}
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              {activeCraft.visionCalibration.measuredDimensions} ·{' '}
              {activeCraft.visionCalibration.weaveCountDetected}
            </p>

            {/* Maker Attribution Guarantee */}
            <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[#CBD5E1] font-medium truncate">
                  <UserCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                  {activeCraft.household.masterArtisan.name}
                </span>
                <p className="text-[10px] text-[#94A3B8] truncate">
                  {activeCraft.clusterLocation}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="block text-xs font-mono-tabular font-bold text-[#10B981]">
                  {activeCraft.makerProceedsShare}% Direct
                </span>
                <span className="block text-[10px] text-[#94A3B8]">to Household</span>
              </div>
            </div>
          </div>
        </div>

        {/* Judge Roleplay Zone: 3 Quick-Action Buyer Test Prompts */}
        <div className="space-y-1.5 shrink-0">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#F59E0B]">
              Judge Roleplay · One-Click Buyer Prompts
            </span>
            <span className="font-mono-tabular text-[#94A3B8]">Live AI Guardrail</span>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() =>
                sendBuyerMessage(
                  `Offer ₹${lowballSamplePrice.toLocaleString('en-IN')}/piece for ${activeCraft.defaultOrderQty} units needed in 10 days (No advance)`,
                  'lowball'
                )
              }
              className="w-full text-left px-2.5 py-2 rounded-lg bg-[#E05A47]/12 hover:bg-[#E05A47]/22 border border-[#E05A47]/40 text-[11px] text-[#FECACA] flex items-start gap-2 cursor-pointer transition-colors"
            >
              <Flame className="w-3.5 h-3.5 text-[#E05A47] shrink-0 mt-0.5" />
              <span>
                Test Predatory Lowball: Offer ₹{lowballSamplePrice.toLocaleString('en-IN')}/piece for{' '}
                {activeCraft.defaultOrderQty} units in 10 days (No advance)
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                sendBuyerMessage(
                  `Need ${activeCraft.id === 'channapatna-toys' ? 45 : 20} pieces in 14 days. What is your best wholesale rate?`,
                  'realistic'
                )
              }
              className="w-full text-left px-2.5 py-2 rounded-lg bg-[#10B981]/10 hover:bg-[#10B981]/20 border border-[#10B981]/40 text-[11px] text-[#D1FAE5] flex items-start gap-2 cursor-pointer transition-colors"
            >
              <Handshake className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
              <span>
                Test Realistic Boutique Inquiry: Need{' '}
                {activeCraft.id === 'channapatna-toys' ? 45 : 20} pieces in 14 days. Best wholesale rate?
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                sendBuyerMessage(
                  'Can we request custom natural dyes, and how are slight handmade weave or finish variations handled?',
                  'custom-dye'
                )
              }
              className="w-full text-left px-2.5 py-2 rounded-lg bg-[#1E293B] hover:bg-[#283548] border border-white/12 text-[11px] text-[#E2E8F0] flex items-start gap-2 cursor-pointer transition-colors"
            >
              <Palette className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>Ask About Custom Dye &amp; Slight Handmade Variations</span>
            </button>
          </div>
        </div>

        {/* Shielded B2B Negotiator Chat Stream */}
        <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3 space-y-2.5 flex-1 min-h-[210px]">
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#94A3B8] pb-1.5 border-b border-white/8">
            <span>SHIELDED B2B NEGOTIATOR</span>
            <span className="text-[#F59E0B]">{negotiationState}</span>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto sutra-scroll pr-1">
            {chatMessages.map((msg) => {
              const isBuyer = msg.sender === 'buyer';
              const isSystem = msg.sender === 'system';
              return (
                <div
                  key={msg.id}
                  className={`rounded-xl p-2.5 text-xs leading-relaxed ${
                    isBuyer
                      ? 'ml-6 bg-[#1E293B] border border-white/12 text-[#F8FAFC]'
                      : isSystem
                      ? 'bg-[#064E3B]/35 border border-[#10B981]/50 text-[#D1FAE5]'
                      : 'mr-4 bg-[#172033] border border-[#F59E0B]/35 text-[#F8FAFC]'
                  }`}
                >
                  {msg.tag && (
                    <div className="text-[10px] font-mono-tabular font-semibold text-[#F59E0B] mb-1">
                      {msg.tag}
                    </div>
                  )}
                  <p>{msg.text}</p>
                  {msg.canSendToArtisan && negotiationState !== 'CONTRACT_LOCKED' && (
                    <button
                      type="button"
                      onClick={sendTermsToArtisan}
                      className="mt-2.5 w-full py-1.5 px-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-bold cursor-pointer transition-colors"
                    >
                      Send Final Terms to Artisan for Approval
                    </button>
                  )}
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>
        </div>
      </div>

      {/* Chat Input + Primary Dispatch Action */}
      <div className="p-3 border-t border-white/10 bg-[#0B1120] space-y-2">
        <form onSubmit={handleCustomSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Type custom B2B offer (e.g. ₹3,500 for 25 units)..."
            className="flex-1 bg-[#1E293B] border border-white/15 rounded-lg px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          />
          <button
            type="submit"
            aria-label="Send buyer offer"
            className="p-2 rounded-lg bg-[#E05A47] hover:bg-[#c94b39] text-[#F8FAFC] cursor-pointer transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {negotiationState !== 'CONTRACT_LOCKED' && (
          <button
            type="button"
            onClick={sendTermsToArtisan}
            className="w-full py-2 px-3 rounded-lg bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/50 text-[#10B981] text-xs font-semibold cursor-pointer transition-colors"
          >
            Send Final Terms to Artisan for Approval (₹{proposedTerms.unitPrice.toLocaleString('en-IN')} ×{' '}
            {proposedTerms.quantity} pcs)
          </button>
        )}
      </div>

      {/* Handmade Variance Clause Acknowledgement Modal */}
      <AnimatePresence>
        {isVarianceModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="variance-modal-title"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="max-w-md w-full rounded-2xl bg-[#1E293B] border border-white/15 p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                  <h3 id="variance-modal-title" className="font-display text-lg font-semibold text-[#F8FAFC]">
                    Handmade Variance Clause
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVarianceModalOpen(false)}
                  aria-label="Close variance modal"
                  className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs leading-relaxed text-[#CBD5E1]">
                To protect rural artisans from arbitrary B2B rejections and post-delivery ghosting, SUTRA requires buyers to acknowledge authentic craft tolerances before locking an artisan’s loom capacity:
              </p>

              <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3 space-y-1.5 text-xs text-[#E2E8F0]">
                <div>• Natural dye &amp; mineral pigment batch variance: ±4%</div>
                <div>• Hand-loomed / hand-chiseled motif tension tolerance: ±3mm</div>
                <div>
                  • Non-refundable raw material escrow: {proposedTerms.advancePercent}% (₹
                  {proposedTerms.advanceAmount.toLocaleString('en-IN')})
                </div>
              </div>

              <button
                type="button"
                onClick={() => setVarianceChecked((v) => !v)}
                className="w-full flex items-start gap-2.5 text-left p-2.5 rounded-lg bg-[#0B1120]/60 hover:bg-[#0B1120] border border-white/10 cursor-pointer"
              >
                {varianceChecked ? (
                  <CheckSquare className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                )}
                <span className="text-xs text-[#F8FAFC]">
                  I acknowledge these natural {activeCraft.category.toLowerCase()} variations as authentic GI-certified proof and waive machine-uniformity return claims.
                </span>
              </button>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsVarianceModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!varianceChecked}
                  onClick={() => {
                    setVarianceChecked(false);
                    acceptHandmadeVariance();
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                    varianceChecked
                      ? 'bg-[#10B981] hover:bg-[#059669] text-[#0B1120] cursor-pointer'
                      : 'bg-white/10 text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  Accept &amp; Dispatch to Artisan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
