import React, { useState } from 'react';
import {
  Check,
  CheckCheck,
  Edit3,
  IndianRupee,
  Mic,
  Pause,
  Phone,
  Play,
  QrCode,
  ShieldCheck,
  Smartphone,
  Truck,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useSutraSimulation } from '../context/SutraSimulationContext';
import { CraftImageFrame } from './CraftImageFrame';

const WAVEFORM_BARS = [35, 65, 90, 48, 76, 100, 58, 82, 44, 70, 95, 62, 40, 88, 52, 74, 46, 60];

const QRPatternSVG: React.FC<{ seed: string }> = ({ seed }) => {
  // Deterministic crisp QR-like vector matrix for shipping/maker labels
  const cells: { x: number; y: number }[] = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inFinder =
        (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
      if (inFinder || ((r * 13 + c * 7 + hash) % 3 === 0)) {
        cells.push({ x: c * 6, y: r * 6 });
      }
    }
  }
  return (
    <svg viewBox="0 0 66 66" className="w-16 h-16 bg-white p-1 rounded" aria-label={`QR code ${seed}`}>
      {cells.map((cell, idx) => (
        <rect key={idx} x={cell.x} y={cell.y} width={5} height={5} fill="#0B1120" />
      ))}
    </svg>
  );
};

export const ArtisanPhonePane: React.FC = () => {
  const {
    activeCraft,
    phonePersona,
    setPhonePersona,
    phoneChannel,
    setPhoneChannel,
    isPlayingVoice,
    activeVoiceSource,
    togglePlayVoice,
    computedFloor,
    computedWholesale,
    computedRetail,
    artisanDecision,
    proposedTerms,
    approveOrder,
    requestTermChange,
  } = useSutraSimulation();

  const [transcriptView, setTranscriptView] = useState<'dialect' | 'english'>('english');
  const [ivrPressedKey, setIvrPressedKey] = useState<string | null>(null);

  const isMaster = phonePersona === 'master';
  const isPlayingPhone = isPlayingVoice && activeVoiceSource === 'artisan-phone';
  const isPlayingPriceReadout = isPlayingVoice && activeVoiceSource === 'artisan-price';

  const handleIvrKey = (key: string) => {
    setIvrPressedKey(key);
    if (key === '1') {
      if (artisanDecision === 'pending') {
        approveOrder();
      } else {
        togglePlayVoice(
          'artisan-price',
          `SUTRA Voice: No active bulk proposal yet. Your fair wholesale floor is ${computedWholesale} rupees.`
        );
      }
    } else if (key === '2') {
      togglePlayVoice(
        'artisan-price',
        `SUTRA Price Oracle: Walk-away cost floor is ${computedFloor} rupees. Fair wholesale rate is ${computedWholesale} rupees. Boutique retail is ${computedRetail} rupees.`
      );
    } else if (key === '3') {
      if (artisanDecision === 'pending') {
        requestTermChange();
      } else {
        togglePlayVoice('artisan-phone');
      }
    }
  };

  return (
    <section
      aria-label="Artisan Household Zero-UI Simulator"
      className="flex flex-col h-full bg-[#111827] border border-white/10 rounded-xl overflow-hidden"
    >
      {/* Pane Header */}
      <div className="px-4 py-3 border-b border-white/10 bg-[#1E293B]/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#F59E0B]">Stages 1 &amp; 4 · Zero-UI Endpoint</p>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Artisan Household Phone
            </h2>
          </div>
          <span className="text-[11px] font-mono-tabular text-[#94A3B8]">
            {isMaster ? 'Decision Veto' : 'UPI & QR Ops'}
          </span>
        </div>

        {/* Dual-Number Household Switcher */}
        <div className="mt-2.5 grid grid-cols-2 gap-1 p-1 bg-[#0B1120] rounded-lg border border-white/10">
          <button
            type="button"
            onClick={() => setPhonePersona('master')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer truncate ${
              isMaster
                ? 'bg-[#E05A47] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
            title={`Master: ${activeCraft.household.masterArtisan.name}`}
          >
            Master · {activeCraft.household.masterArtisan.name.split(' ')[0]}
          </button>
          <button
            type="button"
            onClick={() => setPhonePersona('handler')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer truncate ${
              !isMaster
                ? 'bg-[#10B981] text-[#0B1120] font-semibold'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
            title={`Handler: ${activeCraft.household.digitalHandler.name}`}
          >
            Handler · {activeCraft.household.digitalHandler.name.split(' ')[0]}
          </button>
        </div>
      </div>

      {/* Realistic Phone Frame */}
      <div className="flex-1 p-3 overflow-y-auto sutra-scroll bg-[#0B1120]/70">
        <div className="mx-auto max-w-[360px] rounded-[24px] border-2 border-white/15 bg-[#0B141A] shadow-xl overflow-hidden">
          {/* Phone Notch / Status Bar */}
          <div className="px-4 py-1.5 bg-[#070D12] flex items-center justify-between text-[10px] font-mono-tabular text-[#94A3B8] border-b border-white/5">
            <span>Jio 4G · {isMaster ? '+91 98480 •••12' : '+91 98480 •••89'}</span>
            <span>{isMaster ? activeCraft.regionalLabels.languageName.split(' ')[0] : 'UPI Ready'}</span>
          </div>

          {isMaster ? (
            <>
              {/* Channel Switcher: WhatsApp vs Feature Phone IVR */}
              <div className="px-3 py-2 bg-[#111B21] border-b border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 flex items-center justify-center shrink-0">
                    <UserCheck className="w-3.5 h-3.5 text-[#10B981]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {activeCraft.household.masterArtisan.name}
                    </p>
                    <p className="text-[10px] text-[#94A3B8] truncate">
                      {activeCraft.household.masterArtisan.role}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 bg-[#0B141A] p-0.5 rounded-md border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPhoneChannel('whatsapp')}
                    className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                      phoneChannel === 'whatsapp'
                        ? 'bg-[#005C4B] text-[#F8FAFC]'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhoneChannel('ivr')}
                    className={`px-2 py-1 rounded text-[10px] font-medium cursor-pointer transition-colors ${
                      phoneChannel === 'ivr'
                        ? 'bg-[#F59E0B] text-[#0B1120] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    IVR Call
                  </button>
                </div>
              </div>

              {phoneChannel === 'whatsapp' ? (
                <div className="p-3 space-y-3 bg-[#0B141A]">
                  {/* Outgoing 15s Raw Craft Video Frame */}
                  <div className="ml-auto max-w-[90%] rounded-xl rounded-tr-sm bg-[#005C4B] p-2 border border-white/10">
                    <div className="relative rounded-lg overflow-hidden aspect-[4/3] bg-black">
                      <CraftImageFrame
                        src={activeCraft.imageUrl}
                        alt={`${activeCraft.craftName} raw capture with 100 rupee note`}
                        className="w-full h-full object-cover brightness-90 contrast-95 sepia-[.15]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
                      <div className="absolute top-2 left-2 bg-black/70 px-2 py-0.5 rounded text-[10px] font-mono-tabular text-[#F8FAFC]">
                        RAW VIDEO · 0:15
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-[#F8FAFC]">
                        <span>₹100 note placed for scale</span>
                        <span className="font-mono-tabular">720p</span>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-[#E2E8F0]/80 font-mono-tabular">
                      <span>Sent by Artisan</span>
                      <CheckCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
                    </div>
                  </div>

                  {/* Outgoing Regional Voice Note + Bhashini Transcript */}
                  <div className="ml-auto max-w-[92%] rounded-xl rounded-tr-sm bg-[#005C4B] p-2.5 border border-white/10">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => togglePlayVoice('artisan-phone')}
                        aria-label={isPlayingPhone ? 'Pause artisan voice note' : 'Play artisan voice note'}
                        className="w-9 h-9 rounded-full bg-[#F8FAFC] text-[#005C4B] flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
                      >
                        {isPlayingPhone ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>

                      {/* Animated Waveform */}
                      <div className="flex-1 flex items-center gap-[3px] h-7" aria-hidden="true">
                        {WAVEFORM_BARS.map((heightPct, idx) => (
                          <motion.span
                            key={idx}
                            className={`w-1 rounded-full ${
                              isPlayingPhone ? 'bg-[#F59E0B]' : 'bg-[#F8FAFC]/70'
                            }`}
                            animate={
                              isPlayingPhone
                                ? {
                                    height: [
                                      `${Math.max(20, heightPct * 0.4)}%`,
                                      `${heightPct}%`,
                                      `${Math.max(25, heightPct * 0.55)}%`,
                                    ],
                                  }
                                : { height: `${heightPct * 0.65}%` }
                            }
                            transition={
                              isPlayingPhone
                                ? {
                                    repeat: Infinity,
                                    duration: 0.55 + (idx % 4) * 0.12,
                                    ease: 'easeInOut',
                                  }
                                : { duration: 0.2 }
                            }
                          />
                        ))}
                      </div>
                      <Mic className="w-3.5 h-3.5 text-[#F8FAFC]/80 shrink-0" />
                    </div>

                    {/* Bhashini Live Transcript Toggle */}
                    <div className="mt-2 pt-2 border-t border-white/15">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-mono-tabular text-[#A7F3D0]">
                          Bhashini ASR · {activeCraft.household.masterArtisan.language}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setTranscriptView((v) => (v === 'english' ? 'dialect' : 'english'))
                          }
                          className="text-[10px] underline text-[#FDE68A] cursor-pointer"
                        >
                          {transcriptView === 'english' ? 'Show Dialect Script' : 'Show English'}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-[#F8FAFC]">
                        {transcriptView === 'english'
                          ? activeCraft.voiceTranscript.englishTranslation
                          : activeCraft.voiceTranscript.originalDialect}
                      </p>
                    </div>
                  </div>

                  {/* Incoming 3-Tier Price Card in Regional Language */}
                  <div className="mr-auto max-w-[94%] rounded-xl rounded-tl-sm bg-[#1F2C34] p-3 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#F59E0B]">
                        {activeCraft.regionalLabels.priceCardHeader}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          togglePlayVoice(
                            'artisan-price',
                            `SUTRA Price Card for ${activeCraft.household.masterArtisan.name}. Your cost floor is ${computedFloor} rupees. Fair wholesale rate is ${computedWholesale} rupees per ${activeCraft.unitLabel}.`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B141A] text-[10px] text-[#F8FAFC] hover:bg-[#10B981]/20 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3 text-[#10B981]" />
                        <span>{isPlayingPriceReadout ? 'Playing' : 'Listen'}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[#94A3B8] line-through">
                        <span>{activeCraft.regionalLabels.traderLabel}</span>
                        <span className="font-mono-tabular text-[#E05A47]">
                          ₹{activeCraft.pricingOracle.localTraderOffer.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#F8FAFC]">
                        <span className="text-[11px] text-[#CBD5E1]">
                          1. {activeCraft.regionalLabels.floorLabel}
                        </span>
                        <span className="font-mono-tabular font-semibold">
                          ₹{computedFloor.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#10B981] bg-[#10B981]/10 px-2 py-1 rounded">
                        <span className="text-[11px] font-medium">
                          2. {activeCraft.regionalLabels.wholesaleLabel}
                        </span>
                        <span className="font-mono-tabular font-bold">
                          ₹{computedWholesale.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#F59E0B]">
                        <span className="text-[11px]">
                          3. {activeCraft.regionalLabels.retailLabel}
                        </span>
                        <span className="font-mono-tabular font-semibold">
                          ₹{computedRetail.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* CRITICAL FEATURE: Human-in-the-Loop Approval Card */}
                  {artisanDecision === 'pending' && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mr-auto w-full rounded-xl bg-[#1F2C34] p-3 border-2 border-[#F59E0B] shadow-lg space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F59E0B]">
                          New Bulk Order Proposal via SUTRA
                        </span>
                        <span className="text-[10px] font-mono-tabular text-[#FDE68A]">
                          HITL LOCK
                        </span>
                      </div>
                      <p className="text-[11px] text-[#CBD5E1]">
                        {activeCraft.regionalLabels.approvalTitle}
                      </p>

                      <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-[#0B141A] text-xs font-mono-tabular">
                        <div>
                          <span className="block text-[10px] text-[#94A3B8]">Final Rate</span>
                          <span className="text-[#10B981] font-semibold">
                            ₹{proposedTerms.unitPrice.toLocaleString('en-IN')}/{activeCraft.unitLabel}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#94A3B8]">Quantity &amp; Cluster</span>
                          <span className="text-[#F8FAFC] font-semibold">
                            {proposedTerms.quantity} pcs · {proposedTerms.clusterSplit.length} homes
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#94A3B8]">Upfront Advance</span>
                          <span className="text-[#F59E0B] font-semibold">
                            ₹{proposedTerms.advanceAmount.toLocaleString('en-IN')} ({proposedTerms.advancePercent}%)
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#94A3B8]">Delivery Window</span>
                          <span className="text-[#F8FAFC] font-semibold">
                            {proposedTerms.deadlineDays} days
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={approveOrder}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#0B1120] text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => requestTermChange()}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-[#F59E0B]/50 text-[#F59E0B] text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Change Terms</span>
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {artisanDecision === 'approved' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="mr-auto w-full rounded-xl bg-[#064E3B]/50 p-3 border border-[#10B981] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-[#10B981]">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          Order Approved by {activeCraft.household.masterArtisan.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#D1FAE5]">
                        UPI Escrow advance (₹{proposedTerms.advanceAmount.toLocaleString('en-IN')}) and QR shipping labels dispatched to {activeCraft.household.digitalHandler.name}’s phone.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPhonePersona('handler')}
                        className="w-full py-1.5 rounded-lg bg-[#10B981] text-[#0B1120] text-xs font-bold cursor-pointer hover:bg-[#34D399] transition-colors"
                      >
                        Open Handler Phone ({activeCraft.household.digitalHandler.name.split(' ')[0]})
                      </button>
                    </motion.div>
                  )}

                  {artisanDecision === 'counter_requested' && (
                    <div className="mr-auto w-full rounded-xl bg-[#451A03]/50 p-2.5 border border-[#F59E0B]/60 text-xs text-[#FDE68A]">
                      Counter-proposal sent back to B2B Buyer: requested ₹{proposedTerms.unitPrice.toLocaleString('en-IN')}/{activeCraft.unitLabel}.
                    </div>
                  )}

                  {artisanDecision === 'none' && (
                    <div className="rounded-xl bg-[#111B21] p-2.5 border border-dashed border-white/15 text-[11px] text-[#94A3B8]">
                      Negotiate with the Shielded Agent in the Right Pane and click <strong className="text-[#F8FAFC]">Send Final Terms to Artisan</strong> to trigger the live approval prompt here.
                    </div>
                  )}
                </div>
              ) : (
                /* Nokia-style Feature Phone IVR Mode */
                <div className="p-4 bg-[#161E2E] space-y-3">
                  <div className="rounded-lg bg-[#9EB48F] text-[#111810] p-3 border-4 border-[#0B1120] font-mono-tabular space-y-2 shadow-inner">
                    <div className="flex items-center justify-between text-[10px] border-b border-[#111810]/20 pb-1">
                      <span className="inline-flex items-center gap-1 font-bold">
                        <Phone className="w-3 h-3" /> SUTRA IVR
                      </span>
                      <span>
                        {artisanDecision === 'pending'
                          ? 'INCOMING OFFER'
                          : artisanDecision === 'approved'
                          ? 'LOCKED'
                          : 'CONNECTED'}
                      </span>
                    </div>
                    <p className="text-xs font-bold leading-snug">
                      {artisanDecision === 'pending'
                        ? `NEW ORDER: ${proposedTerms.quantity} PCS @ Rs.${proposedTerms.unitPrice}. ADV: Rs.${proposedTerms.advanceAmount}.`
                        : artisanDecision === 'approved'
                        ? `APPROVED! Rs.${proposedTerms.advanceAmount} SENT TO ${activeCraft.household.digitalHandler.name.toUpperCase()}.`
                        : `FLOOR: Rs.${computedFloor} | FAIR: Rs.${computedWholesale}. PRESS 2 FOR AUDIO.`}
                    </p>
                    <div className="text-[10px] pt-1 border-t border-[#111810]/20 space-y-0.5">
                      <div>[1] Approve Order</div>
                      <div>[2] Hear 3-Tier Price</div>
                      <div>[3] Change Terms / Voice</div>
                    </div>
                  </div>

                  {/* Tactile Feature Phone Keypad */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { k: '1', sub: 'Approve' },
                      { k: '2', sub: 'Price' },
                      { k: '3', sub: 'Counter' },
                      { k: '4', sub: 'GHI' },
                      { k: '5', sub: 'JKL' },
                      { k: '6', sub: 'MNO' },
                    ].map((btn) => (
                      <button
                        key={btn.k}
                        type="button"
                        onClick={() => handleIvrKey(btn.k)}
                        className={`py-2 rounded-lg border text-center cursor-pointer transition-colors ${
                          ivrPressedKey === btn.k
                            ? 'bg-[#F59E0B] text-[#0B1120] border-[#F59E0B]'
                            : 'bg-[#0B1120] text-[#F8FAFC] border-white/15 hover:border-[#F59E0B]/60'
                        }`}
                      >
                        <div className="text-xs font-mono-tabular font-bold">{btn.k}</div>
                        <div className="text-[9px] text-[#94A3B8]">{btn.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* TOGGLE B: Household Digital Handler Phone */
            <div className="p-3 space-y-3 bg-[#0F172A]">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-white/10">
                <div className="w-8 h-8 rounded-full bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#10B981]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                    {activeCraft.household.digitalHandler.name} ({activeCraft.household.digitalHandler.relation})
                  </p>
                  <p className="text-[10px] text-[#94A3B8] truncate">
                    {activeCraft.household.digitalHandler.role}
                  </p>
                </div>
              </div>

              {artisanDecision === 'approved' ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {/* UPI Escrow Notification */}
                  <div className="rounded-xl bg-[#064E3B]/40 border border-[#10B981]/60 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#10B981]">
                      <span className="inline-flex items-center gap-1.5">
                        <IndianRupee className="w-3.5 h-3.5" />
                        UPI Escrow Advance Credited
                      </span>
                      <span className="font-mono-tabular">NPCI · INSTANT</span>
                    </div>
                    <p className="text-lg font-mono-tabular font-bold text-[#F8FAFC]">
                      +₹{proposedTerms.advanceAmount.toLocaleString('en-IN')}
                    </p>
                    <p className="text-[11px] text-[#D1FAE5]">
                      {proposedTerms.advancePercent}% working-capital advance unlocked for raw material purchase across {proposedTerms.clusterSplit.length} cluster household(s).
                    </p>
                  </div>

                  {/* Printable ONDC / IndiaPost QR Shipping Label */}
                  <div className="rounded-xl bg-[#1E293B] border border-white/15 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F8FAFC] inline-flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-[#F59E0B]" />
                        ONDC / IndiaPost Unified Pickup Label
                      </span>
                      <span className="font-mono-tabular text-[10px] text-[#94A3B8]">
                        LOT #{activeCraft.id.slice(0, 4).toUpperCase()}-2026
                      </span>
                    </div>
                    <div className="flex items-center gap-3 bg-[#0B1120] p-2.5 rounded-lg border border-white/10">
                      <QRPatternSVG seed={`${activeCraft.id}-${proposedTerms.quantity}-${proposedTerms.unitPrice}`} />
                      <div className="text-[11px] space-y-0.5 min-w-0">
                        <p className="font-semibold text-[#F8FAFC] truncate">
                          {activeCraft.clusterLocation.split(',')[0]} Cluster Hub
                        </p>
                        <p className="font-mono-tabular text-[#94A3B8]">
                          Qty: {proposedTerms.quantity} {activeCraft.unitLabel}s · {proposedTerms.deadlineDays}d SLA
                        </p>
                        <p className="font-mono-tabular text-[#10B981]">
                          {proposedTerms.clusterSplit.length} Maker QR Tags Attached
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Transparent Household Ledger */}
                  <div className="rounded-xl bg-[#1E293B] border border-white/10 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#F8FAFC]">
                      <span className="inline-flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 text-[#E05A47]" />
                        Cluster Household Payout Ledger
                      </span>
                      <span className="font-mono-tabular text-[#10B981]">
                        {activeCraft.makerProceedsShare}% Direct
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto sutra-scroll pr-1">
                      {proposedTerms.clusterSplit.map((alloc) => {
                        const grossHousehold = Math.round(
                          alloc.units * proposedTerms.unitPrice * (activeCraft.makerProceedsShare / 100)
                        );
                        return (
                          <div
                            key={alloc.makerQrId}
                            className="flex items-center justify-between text-[11px] py-1.5 border-b border-white/5 last:border-0"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-[#F8FAFC] font-medium truncate">
                                {alloc.householdName}
                              </p>
                              <p className="text-[10px] font-mono-tabular text-[#94A3B8]">
                                {alloc.makerQrId} · {alloc.units} pcs
                              </p>
                            </div>
                            <span className="font-mono-tabular font-semibold text-[#10B981] shrink-0">
                              ₹{grossHousehold.toLocaleString('en-IN')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="rounded-xl bg-[#1E293B]/60 border border-dashed border-white/15 p-4 text-center space-y-2.5">
                  <QrCode className="w-7 h-7 text-[#94A3B8] mx-auto" />
                  <p className="text-xs font-semibold text-[#F8FAFC]">
                    Waiting for Master Craftsperson Approval
                  </p>
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {activeCraft.household.digitalHandler.name} handles UPI Escrow reconciliation and IndiaPost QR labels only after {activeCraft.household.masterArtisan.name} approves the order terms.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPhonePersona('master')}
                    className="px-3 py-1.5 rounded-lg bg-[#E05A47] text-[#F8FAFC] text-xs font-medium cursor-pointer hover:bg-[#c94b39] transition-colors"
                  >
                    Switch to Master’s Phone
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
