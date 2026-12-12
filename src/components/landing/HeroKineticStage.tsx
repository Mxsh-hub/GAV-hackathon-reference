import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Check, Lock, Mic, RefreshCw, ShieldCheck, Unlock } from 'lucide-react';

interface HeroKineticStageProps {
  onOpenSandboxes: () => void;
}

const LIVE_SCENES = [
  {
    id: 'fairprice',
    step: '01 · FairPrice Shield',
    speaker: 'Leader Voice Quote Check',
    transcript: '“Buyer offered ₹27,000 for 500 cotton bags — should we accept?”',
    agentTitle: '32% Underpricing Caught',
    agentDetail:
      'Added minimum-wage labour, 8% cloth waste, LPG/power overhead & 6% Leader Fee.',
    metricLabel: 'Protected Counter-Offer',
    metricBefore: '₹27,000',
    metricValue: '₹39,500',
    metricDelta: '+₹12,500 saved',
    tone: '#0F4C5C',
  },
  {
    id: 'rescue',
    step: '02 · Autonomous Rescue',
    speaker: 'Sunita · Member Voice Note',
    transcript: '“Child has fever — I can only finish 15 of my 40 bags by Friday.”',
    agentTitle: 'Mid-Order Reallocation Ready',
    agentDetail:
      'Negotiated +15 bags with Kavya and +10 with Meena via WhatsApp voice + cloth swap.',
    metricLabel: '1-Tap Leader Approval',
    metricBefore: 'Day-9 Delay',
    metricValue: 'On Time',
    metricDelta: '25 bags rescued',
    tone: '#1E3A5F',
  },
  {
    id: 'quorum',
    step: '03 · Voice Quorum Lock',
    speaker: '15 Women · Audio Statements',
    transcript: '“Press 1 to approve your ₹2,480 payout · Press 2 to pause & ask.”',
    agentTitle: '15 / 15 Group Quorum Verified',
    agentDetail:
      'Cash kaccha cloth bill audited against BOM norms; UPI batch & LokOS voucher unlocked.',
    metricLabel: 'Payout Trust Status',
    metricBefore: 'LOCKED',
    metricValue: '15 / 15',
    metricDelta: 'UPI Unlocked',
    tone: '#15803D',
  },
];

const WAVE_BARS = [0.32, 0.78, 0.52, 0.96, 0.64, 0.88, 0.44, 0.92, 0.58, 0.84, 0.4, 0.72, 0.94, 0.5, 0.68, 0.38];

export const HeroKineticStage: React.FC<HeroKineticStageProps> = ({ onOpenSandboxes }) => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % LIVE_SCENES.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [paused]);

  const active = LIVE_SCENES[sceneIdx];

  return (
    <div
      className="relative rounded-2xl bg-[#111827] text-[#F8FAFC] border border-white/10 overflow-hidden p-5 sm:p-6 flex flex-col justify-between gap-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Subtle architectural animated light wash (transform/opacity only) */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-25 blur-3xl"
        animate={{
          scale: [1, 1.18, 1],
          x: [0, -18, 0],
          y: [0, 14, 0],
        }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-64 h-64 rounded-full opacity-20 blur-3xl"
        animate={{
          scale: [1.1, 0.95, 1.1],
          x: [0, 20, 0],
          y: [0, -12, 0],
        }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
      />

      {/* Top Interactive Scenario Selector */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="text-xs font-mono-tabular text-white/70">
          500-Bag SHG Order · 15 Women Live Flow
        </div>
        <div role="tablist" aria-label="Live workflow scenes" className="inline-flex items-center gap-1">
          {LIVE_SCENES.map((s, idx) => {
            const isSelected = idx === sceneIdx;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSceneIdx(idx)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-white text-[#111827]'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
              >
                0{idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Voice Input Bubble + Live Waveform */}
      <div className="relative z-10 space-y-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            {/* Incoming Regional Voice Note Card */}
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#FBBF24]">{active.step}</span>
                <span className="text-white/60">{active.speaker}</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4" />
                </div>
                <div className="flex-1 flex items-center gap-1 h-8" aria-hidden="true">
                  {WAVE_BARS.map((heightRatio, i) => (
                    <motion.span
                      key={i}
                      className="flex-1 rounded-full bg-[#5EEAD4]"
                      style={{ originY: 0.5, height: '100%' }}
                      animate={{
                        scaleY: [
                          heightRatio * 0.35,
                          heightRatio,
                          heightRatio * 0.45,
                          Math.min(1, heightRatio * 1.1),
                          heightRatio * 0.35,
                        ],
                      }}
                      transition={{
                        duration: 1.3 + (i % 4) * 0.22,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.05,
                      }}
                    />
                  ))}
                </div>
                <span className="text-[11px] font-mono-tabular text-white/60 shrink-0">0:14</span>
              </div>

              <p className="text-sm text-white/95 leading-relaxed">{active.transcript}</p>
            </div>

            {/* Animated Signal Connector SVG */}
            <div className="flex items-center justify-center py-0.5" aria-hidden="true">
              <svg viewBox="0 0 260 28" className="w-64 h-7 overflow-visible">
                <line
                  x1="12"
                  y1="14"
                  x2="248"
                  y2="14"
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <motion.circle
                  r="4"
                  cy="14"
                  fill="#FBBF24"
                  animate={{ cx: [18, 242] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.circle
                  r="3"
                  cy="14"
                  fill="#5EEAD4"
                  animate={{ cx: [18, 242] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
                />
              </svg>
            </div>

            {/* Agentic Engine Resolution Output */}
            <div className="rounded-xl bg-white/[0.08] border border-white/12 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    {active.id === 'quorum' ? (
                      <Unlock className="w-4 h-4 text-[#4ADE80] shrink-0" />
                    ) : active.id === 'rescue' ? (
                      <RefreshCw className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    ) : (
                      <ShieldCheck className="w-4 h-4 text-[#FBBF24] shrink-0" />
                    )}
                    <span>{active.agentTitle}</span>
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed">{active.agentDetail}</p>
                </div>
              </div>

              {/* High-impact Tabular Metric Strip */}
              <div className="pt-3 border-t border-white/10 flex items-end justify-between gap-3">
                <div>
                  <div className="text-[11px] text-white/60">{active.metricLabel}</div>
                  <div className="mt-0.5 flex items-baseline gap-2.5 font-mono-tabular">
                    <span className="text-xs text-white/45 line-through">{active.metricBefore}</span>
                    <span className="text-2xl font-bold text-white tracking-tight">
                      {active.metricValue}
                    </span>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-mono-tabular font-semibold text-[#4ADE80]">
                  <Check className="w-3.5 h-3.5" />
                  <span>{active.metricDelta}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Interactive Bar */}
      <div className="relative z-10 pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-white/65">
          <Lock className="w-3.5 h-3.5 text-[#FBBF24]" />
          <span>Payout locked until 100% voice quorum</span>
        </div>
        <button
          type="button"
          onClick={onOpenSandboxes}
          className="inline-flex items-center gap-1 font-medium text-[#5EEAD4] hover:text-white whitespace-nowrap cursor-pointer transition-colors"
        >
          <span>Try live</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
