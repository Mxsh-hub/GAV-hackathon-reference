import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  LayoutDashboard,
  MessageCircle,
  PhoneCall,
  Volume2,
  AlertCircle,
} from 'lucide-react';

type AccessTierId = 'whatsapp' | 'ivr' | 'speakerphone' | 'leader-pwa';

interface AccessTier {
  id: AccessTierId;
  code: string;
  title: string;
  device: string;
  summary: string;
  proof: string;
}

const ACCESS_TIERS: AccessTier[] = [
  {
    id: 'whatsapp',
    code: 'Tier 1',
    title: 'WhatsApp Voice Notes',
    device: 'Personal or shared smartphone',
    summary:
      'Members send and receive warm regional voice notes in Hindi, Kannada, Telugu, or Tamil — zero dashboards, zero typing.',
    proof: 'Zero app installs · Native voice waveforms',
  },
  {
    id: 'ivr',
    code: 'Tier 2',
    title: 'Missed-Call / Keypad IVR',
    device: '₹1,200 basic feature phone',
    summary:
      'Women on basic keypad phones give a free missed call anytime to hear exact earnings and press 1 to approve payout or 2 to pause.',
    proof: 'Works on 2G feature phones · ₹0 data cost',
  },
  {
    id: 'speakerphone',
    code: 'Tier 3',
    title: 'Meeting Speakerphone Mode',
    device: 'Zero personal phone required',
    summary:
      'For women with zero phone access, the Leader plays personalized 30-second audio slips aloud in weekly SHG meetings and logs spoken consent.',
    proof: '100% group inclusion · Immutable voice log',
  },
  {
    id: 'leader-pwa',
    code: 'Leader Hub',
    title: '1 Lightweight Leader PWA',
    device: 'One smartphone for the entire SHG',
    summary:
      'Only the Leader / Udyog Sakhi uses a simple 4-screen voice-enabled web app — cutting 50+ coordination calls down to 1-tap approvals.',
    proof: '50+ calls → 1-tap approvals',
  },
];

export const InclusiveAccessShowcase: React.FC = () => {
  const [activeTier, setActiveTier] = useState<AccessTierId>('whatsapp');
  const [ivrResponse, setIvrResponse] = useState<'idle' | 'approved' | 'paused'>('idle');
  const [speakerPlaying, setSpeakerPlaying] = useState(true);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left: Interactive 4-Tier Selector with Spring Shared Layout Indicator */}
      <div
        role="tablist"
        aria-label="3-Tier Inclusive Access channels"
        className="lg:col-span-6 flex flex-col gap-2.5"
      >
        {ACCESS_TIERS.map((tier) => {
          const isSelected = activeTier === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTier(tier.id)}
              className={`relative text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#1E3A5F] bg-[#FFFFFF]'
                  : 'border-[#E2DFD7] bg-[#FFFFFF]/65 hover:bg-[#FFFFFF]'
              }`}
            >
              {isSelected && (
                <motion.div
                  layoutId="accessTierHighlight"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl ring-2 ring-[#1E3A5F]/20 pointer-events-none"
                />
              )}

              <div className="relative z-10 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                  <span className={isSelected ? 'font-semibold text-[#1E3A5F]' : 'text-[#5C6066]'}>
                    {tier.code} · {tier.device}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#17191C]">{tier.title}</h3>
                <p className="text-sm text-[#5C6066] leading-relaxed">{tier.summary}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right: Animated Live Device / Interaction Stage */}
      <div className="lg:col-span-6 rounded-2xl bg-[#111827] text-white border border-white/10 p-6 sm:p-8 flex flex-col justify-between min-h-[420px] relative overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTier === 'whatsapp' && (
            <motion.div
              key="whatsapp"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#075E54] flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Tier 1 · WhatsApp Voice Interface</div>
                    <div className="text-xs text-white/60">Regional STT/TTS · Zero Typing</div>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular text-[#5EEAD4]">Hindi · Kannada · Telugu</span>
              </div>

              <div className="space-y-3">
                <motion.div
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 }}
                  className="max-w-[85%] rounded-xl rounded-tl-xs bg-white/10 p-4 space-y-2"
                >
                  <div className="text-[11px] font-mono-tabular text-[#FBBF24]">
                    SakhiFlow Voice Note · 0:22
                  </div>
                  <p className="text-sm text-white/95">
                    “Namaste Kavya didi! Sunita can only stitch 15 bags. Can you take +15 extra bags
                    for ₹1,185 extra payout?”
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.22 }}
                  className="ml-auto max-w-[82%] rounded-xl rounded-tr-xs bg-[#075E54] p-4 space-y-2"
                >
                  <div className="text-[11px] font-mono-tabular text-white/75">
                    Kavya · 1-Tap Interactive Button
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                    <span>Yes, Take +15 Bags</span>
                  </div>
                </motion.div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                <span>Members never install a new app</span>
                <span className="font-mono-tabular text-white">100% voice-native</span>
              </div>
            </motion.div>
          )}

          {activeTier === 'ivr' && (
            <motion.div
              key="ivr"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#1E3A5F] flex items-center justify-center">
                    <PhoneCall className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Tier 2 · ₹1,200 Keypad IVR Callback</div>
                    <div className="text-xs text-white/60">Try pressing 1 or 2 below</div>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular text-[#FBBF24]">2G Ready</span>
              </div>

              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-5 space-y-4">
                <p className="text-sm text-white/90 leading-relaxed">
                  “Lakshmi didi, you completed <strong className="text-white">32 cotton bags</strong>{' '}
                  at ₹79 floor. Your verified share is{' '}
                  <strong className="font-mono-tabular text-[#4ADE80]">₹2,340</strong>. Press 1 to
                  approve payout, or press 2 to pause and ask a question.”
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIvrResponse('approved')}
                    className={`py-3 px-4 rounded-xl font-mono-tabular text-sm font-semibold cursor-pointer transition-colors border ${
                      ivrResponse === 'approved'
                        ? 'bg-[#15803D] border-[#4ADE80] text-white'
                        : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                    }`}
                  >
                    Press 1 · Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setIvrResponse('paused')}
                    className={`py-3 px-4 rounded-xl font-mono-tabular text-sm font-semibold cursor-pointer transition-colors border ${
                      ivrResponse === 'paused'
                        ? 'bg-[#B91C1C] border-[#FCA5A5] text-white'
                        : 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                    }`}
                  >
                    Press 2 · Question
                  </button>
                </div>

                {ivrResponse !== 'idle' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                      ivrResponse === 'approved'
                        ? 'bg-[#15803D]/25 text-[#86EFAC]'
                        : 'bg-[#B91C1C]/25 text-[#FCA5A5]'
                    }`}
                  >
                    {ivrResponse === 'approved' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>DTMF “1” logged — Quorum updated to 15/15. UPI batch unlocked.</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>
                          DTMF “2” logged — Group payout immediately PAUSED and voice question recorded.
                        </span>
                      </>
                    )}
                  </motion.div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                <span>Missed call triggers instant free callback</span>
                <span className="font-mono-tabular text-white">Zero internet needed</span>
              </div>
            </motion.div>
          )}

          {activeTier === 'speakerphone' && (
            <motion.div
              key="speakerphone"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#D97706] flex items-center justify-center">
                    <Volume2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Tier 3 · Weekly Meeting Speakerphone</div>
                    <div className="text-xs text-white/60">Zero-Phone Member Inclusion</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSpeakerPlaying((v) => !v)}
                  className="px-3 py-1 rounded-md bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer"
                >
                  {speakerPlaying ? 'Pause Demo' : 'Play Demo'}
                </button>
              </div>

              {/* Animated Acoustic Ripple Rings */}
              <div className="flex flex-col items-center justify-center py-6 gap-5">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  {[0, 1, 2].map((ring) => (
                    <motion.span
                      key={ring}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border border-[#FBBF24]/45"
                      animate={
                        speakerPlaying
                          ? { scale: [0.75, 1.55], opacity: [0.75, 0] }
                          : { scale: 1, opacity: 0.25 }
                      }
                      transition={{
                        duration: 2.2,
                        repeat: Infinity,
                        delay: ring * 0.72,
                        ease: 'easeOut',
                      }}
                    />
                  ))}
                  <div className="relative z-10 w-16 h-16 rounded-full bg-[#D97706] flex items-center justify-center shadow-lg">
                    <Volume2 className="w-7 h-7 text-white" />
                  </div>
                </div>
                <p className="text-center text-sm text-white/90 max-w-md leading-relaxed">
                  Leader plays each zero-phone member’s personalized 30-second earnings slip aloud
                  at the weekly SHG meeting and logs her spoken consent directly to the ledger.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                <span>No woman left invisible due to phone ownership</span>
                <span className="font-mono-tabular text-[#4ADE80]">Spoken Consent Logged</span>
              </div>
            </motion.div>
          )}

          {activeTier === 'leader-pwa' && (
            <motion.div
              key="leader-pwa"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 flex flex-col justify-between gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#0F4C5C] flex items-center justify-center">
                    <LayoutDashboard className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">Leader Hub · 4-Screen Offline PWA</div>
                    <div className="text-xs text-white/60">One Udyog Sakhi controls the full batch</div>
                  </div>
                </div>
                <span className="text-xs font-mono-tabular text-[#5EEAD4]">50+ Calls → 1 Tap</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { num: '01', title: 'New Order & FairPrice', stat: '₹79 Floor Locked' },
                  { num: '02', title: 'Live Batch & Rescue', stat: '15 Homes Tracked' },
                  { num: '03', title: 'BOM Kaccha Ledger', stat: 'Auto-Audited' },
                  { num: '04', title: 'Voice Quorum & UPI', stat: 'LokOS Export' },
                ].map((scr, idx) => (
                  <motion.div
                    key={scr.num}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.07 }}
                    className="p-4 rounded-xl bg-white/[0.06] border border-white/10 space-y-1.5"
                  >
                    <div className="text-[11px] font-mono-tabular text-[#FBBF24]">{scr.num}</div>
                    <div className="text-sm font-semibold text-white">{scr.title}</div>
                    <div className="text-xs font-mono-tabular text-white/65">{scr.stat}</div>
                  </motion.div>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-white/65">
                <span>6% Leader Coordination Fee built into every quote</span>
                <span className="font-mono-tabular text-white">Offline-First</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
