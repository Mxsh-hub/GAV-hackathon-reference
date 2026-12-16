import React, { useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Check,
  GitBranch,
  Lock,
  ScanEye,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useSutra } from '../context/SutraContext';
import { ONDC_BAG_IMAGE } from '../data/crafts';
import { AgentStage } from '../types/sutra';
import { HeroKineticStage } from './landing/HeroKineticStage';
import { InclusiveAccessShowcase } from './landing/InclusiveAccessShowcase';

const MARQUEE_ITEMS = [
  '30–40% Underpricing Eliminated',
  'Zero New Apps for SHG Members',
  '₹1,200 Keypad IVR Ready',
  'Day-2 First-2-Pieces QA Gate',
  '15 / 15 Collective Voice Quorum',
  '8% Waste + 6% Leader Fee Locked',
  'ONDC / eSaras 1-Click Seller Bridge',
  'Autonomous Mid-Order Rescue',
];

const PROBLEM_CARDS = [
  {
    num: '01',
    title: '30–40% Underpricing',
    body: 'Material waste, home power/LPG, labour hours, and the leader’s coordination effort are never calculated before quoting buyers.',
    statLabel: 'Typical Margin Leak',
    statValue: '₹27k vs ₹39.5k',
    barPercent: 68,
    accent: '#B91C1C',
  },
  {
    num: '02',
    title: 'Chaotic Verbal Splitting',
    body: 'Work is divided verbally and tracked in one notebook. If a woman falls behind due to family care, the group learns too late.',
    statLabel: 'Manual Coordination',
    statValue: '50+ Calls / Batch',
    barPercent: 84,
    accent: '#D97706',
  },
  {
    num: '03',
    title: 'Late Quality Rejections',
    body: 'Without early checkpoints, specifications drift across 15 homes. Defects surface only at final assembly, rejecting entire batches.',
    statLabel: 'Failure Window',
    statValue: 'Day-9 Full Rejection',
    barPercent: 90,
    accent: '#B91C1C',
  },
  {
    num: '04',
    title: 'Opaque Payouts Break Trust',
    body: 'Cash expenses and estimated payment splits fuel suspicion. Low-literacy members cannot verify earnings and drop out.',
    statLabel: 'Verification Gap',
    statValue: '0 Audio Records',
    barPercent: 78,
    accent: '#1E3A5F',
  },
];

interface EngineItem {
  id: string;
  num: string;
  title: string;
  shortTitle: string;
  description: string;
  exampleHeadline: string;
  exampleMetrics: { label: string; value: string }[];
  targetStage: AgentStage;
  icon: React.FC<{ className?: string }>;
}

const AGENTIC_ENGINES: EngineItem[] = [
  {
    id: 'engine-1',
    num: '01',
    title: 'Conversational Costing & Negotiation Agent',
    shortTitle: 'FairPrice & Negotiation',
    description:
      'Interviews the SHG Leader by voice to expose minimum-wage labour, 8% material waste, household overheads, and the 6% Leader Fee — then auto-drafts a protected buyer counter-offer.',
    exampleHeadline: 'Catches 32% underpriced ₹27,000 offer → counters at ₹39,500',
    exampleMetrics: [
      { label: 'True Floor / Bag', value: '₹79' },
      { label: 'Waste + Overheads', value: '8% + LPG/Power' },
      { label: 'Leader Fee', value: '6% Locked' },
    ],
    targetStage: 'pricing',
    icon: Calculator,
  },
  {
    id: 'engine-2',
    num: '02',
    title: 'Autonomous Allocation & Mid-Order Rescue',
    shortTitle: 'Allocation & Rescue',
    description:
      'Pings all 15 members via regional voice; detects mid-order caregiving delays early; autonomously negotiates bag and cloth handoffs with peers and sends a 1-tap approval plan to the Leader.',
    exampleHeadline: 'Sunita reports 15/40 bags → Agent assigns +15 (Kavya) & +10 (Meena)',
    exampleMetrics: [
      { label: 'Delay Detection', value: 'Day 4 Auto-Check' },
      { label: 'Peer Reallocation', value: '25 Bags Rescued' },
      { label: 'Leader Effort', value: '1-Tap Approval' },
    ],
    targetStage: 'swarm',
    icon: GitBranch,
  },
  {
    id: 'engine-3',
    num: '03',
    title: '‘First-2-Pieces’ Golden Sample QA Gate',
    shortTitle: 'Day-2 Golden Sample QA',
    description:
      'Stops Day-9 batch rejections by checking every woman’s first 2 units on Day 2 against a ₹10-note calibrated, color-corrected Golden Sample photo + fair 70/30 rework split rules.',
    exampleHeadline: 'Day-2 photo isolated & color-normalized → feeds 1-click ONDC cataloging',
    exampleMetrics: [
      { label: 'Inspection Gate', value: 'Day 2 (First 2 pcs)' },
      { label: 'Scale Calibration', value: '₹10 / ₹100 Note' },
      { label: 'Fair Rework Rule', value: '70 / 30 Split' },
    ],
    targetStage: 'vision',
    icon: ScanEye,
  },
  {
    id: 'engine-4',
    num: '04',
    title: 'BOM Unit-Economics Auditor & Voice Quorum',
    shortTitle: 'BOM Audit & Quorum',
    description:
      'Audits cash/kaccha bills against BOM cost norms with zero GST invoice friction, attaches voice explanations immutably, and locks UPI payouts until group voice quorum approves.',
    exampleHeadline: 'Catches +77% cash cloth bill spike → unlocks UPI only at 15/15 quorum',
    exampleMetrics: [
      { label: 'Receipt Format', value: 'Cash / Kaccha Slip' },
      { label: 'Hard Payout Lock', value: '15 / 15 Quorum' },
      { label: 'Bank Export', value: 'UPI + LokOS Ready' },
    ],
    targetStage: 'negotiator',
    icon: ShieldCheck,
  },
];

const HERO_LINES = ['One-Phone Leader.', 'Zero-App Members.'];

export const LandingPage: React.FC = () => {
  const { setPage, setActiveAgentStage } = useSutra();
  const [activeEngineId, setActiveEngineId] = useState<string>('engine-1');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const activeEngine =
    AGENTIC_ENGINES.find((e) => e.id === activeEngineId) ?? AGENTIC_ENGINES[0];

  const openOrchestrationStage = (stage: AgentStage) => {
    setActiveAgentStage(stage);
    setPage('orchestration');
  };

  return (
    <div className="relative flex-1 bg-[#F7F6F2] text-[#17191C] overflow-x-clip">
      {/* Scroll-Linked Progress Hairline (GPU transform only) */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX, transformOrigin: '0% 50%' }}
        className="fixed top-14 left-0 right-0 h-[3px] bg-[#1E3A5F] z-40 pointer-events-none"
      />

      {/* SECTION 1: MONUMENTAL KINETIC HERO */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left 7 Cols: Giant Masked Kinetic Typography & Primary CTA */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs sm:text-sm font-medium text-[#0F4C5C] flex flex-wrap items-center gap-2"
            >
              <span>SakhiFlow</span>
              <span aria-hidden="true">·</span>
              <span>Voice-First Agentic AI for Women’s SHGs</span>
              <span aria-hidden="true">·</span>
              <span>Team binary bandits</span>
            </motion.div>

            <h1 className="font-display font-bold tracking-tight text-[#17191C] leading-[0.98] text-[clamp(2.75rem,6.2vw,5.25rem)]">
              {HERO_LINES.map((line, i) => (
                <span key={line} className="block overflow-hidden pb-1">
                  <motion.span
                    className={`block ${i === 1 ? 'text-[#1E3A5F]' : ''}`}
                    initial={{ y: '105%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.08 + i * 0.14,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-[#5C6066] max-w-2xl leading-relaxed"
            >
              When a 15-woman home-based SHG wins a bulk order for garments, food, or crafts,
              chaos destroys margin and trust. SakhiFlow turns regional voice notes, ₹1,200 keypad
              phones, and one Leader web hub into FairPrice protection, autonomous rescues, and
              voice-approved payouts.
            </motion.p>

            {/* Primary & Secondary Actions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setPage('pwa')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#1E3A5F] hover:bg-[#152B47] text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open Leader PWA</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                onClick={() => setPage('sandboxes')}
                className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>WhatsApp Sandboxes</span>
              </button>

              <button
                type="button"
                onClick={() => setPage('orchestration')}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EFECE6] border border-[#E2DFD7] text-[#17191C] text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>4 AI Engines</span>
              </button>

              <button
                type="button"
                onClick={() => setPage('storefront')}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-[#1E3A5F] hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>ONDC Bridge</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </motion.div>

            {/* Concrete Proof Metrics Adjacent to Claim */}
            <motion.dl
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.56, ease: [0.16, 1, 0.3, 1] }}
              className="pt-5 border-t border-[#E2DFD7] grid grid-cols-3 gap-4 sm:gap-8 max-w-xl"
            >
              <div>
                <dt className="text-xs text-[#5C6066]">Member App Installs</dt>
                <dd className="mt-0.5 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#17191C]">
                  0
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C6066]">Underpricing Recovered</dt>
                <dd className="mt-0.5 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#15803D]">
                  +30–40%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C6066]">Payout Quorum Rule</dt>
                <dd className="mt-0.5 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#1E3A5F]">
                  15 / 15
                </dd>
              </div>
            </motion.dl>
          </div>

          {/* Right 5 Cols: Continuously Animated Interactive Live Flow Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <HeroKineticStage onOpenSandboxes={() => setPage('sandboxes')} />
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: CONTINUOUS KINETIC MARQUEE BAND */}
      <div
        aria-label="Core platform capabilities"
        className="w-full bg-[#111827] text-white py-4 border-y border-white/10 overflow-hidden"
      >
        <div className="animate-sutra-marquee items-center gap-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center gap-10 shrink-0 text-sm sm:text-base font-display font-medium tracking-tight text-white/90"
            >
              <span>{item}</span>
              <span aria-hidden="true" className="text-[#FBBF24] font-mono-tabular">
                /
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: THE PROBLEM — WHY BULK ORDERS BREAK SHGs (SLIDE 1) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl space-y-3"
        >
          <div className="text-xs sm:text-sm font-mono-tabular font-medium text-[#B91C1C]">
            01 · The Problem
          </div>
          <h2 className="font-display font-bold tracking-tight text-[#17191C] leading-[1.04] text-[clamp(2.15rem,4.5vw,3.65rem)]">
            Why bulk orders break women’s SHGs.
          </h2>
          <p className="text-base sm:text-lg text-[#5C6066] leading-relaxed">
            A 15-woman home-based SHG wins a bulk order for garments, food, or crafts — then four
            predictable breakdowns destroy margin and group trust.
          </p>
        </motion.div>

        {/* 2x2 Animated Failure-Mode Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PROBLEM_CARDS.map((card, idx) => (
            <motion.article
              key={card.num}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.5,
                delay: idx * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -5 }}
              className="rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:border-[#1E3A5F]/40"
            >
              <div className="flex items-start gap-5">
                <div className="w-14 h-14 rounded-full bg-[#0F4C5C] text-white font-display text-xl font-bold flex items-center justify-center shrink-0">
                  {card.num}
                </div>
                <div className="space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#17191C] tracking-tight">
                    {card.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C6066] leading-relaxed">{card.body}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E2DFD7] space-y-2">
                <div className="flex items-center justify-between text-xs font-mono-tabular">
                  <span className="font-sans text-[#5C6066]">{card.statLabel}</span>
                  <span className="font-semibold text-[#17191C]">{card.statValue}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#EFECE6] overflow-hidden">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.8, delay: 0.15 + idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    style={{
                      width: `${card.barPercent}%`,
                      backgroundColor: card.accent,
                      transformOrigin: '0% 50%',
                    }}
                    className="h-full rounded-full"
                  />
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Full-Width High-Contrast Hard Design Boundary Manifesto (from Slide 1) */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-2xl bg-[#111827] text-white p-7 sm:p-10 border border-[#D97706]/50 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#D97706] via-[#FBBF24] to-[#0F766E]"
          />
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-4xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular font-semibold text-[#FBBF24]">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>Hard Design Boundary · Problem Brief</span>
              </div>
              <p className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-snug text-white">
                Every member — even with zero literacy or no personal smartphone — must SEE &amp;
                HEAR her own record, and the GROUP MUST APPROVE EVERY PAYOUT.
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-2 text-xs font-mono-tabular text-white/80">
                <Lock className="w-4 h-4 text-[#4ADE80]" />
                <span>Hard Payout Quorum Enforced</span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 4: OUR UNIQUE APPROACH — 3-TIER INCLUSIVE ACCESS (SLIDE 2 LEFT) */}
      <section className="bg-[#EFECE6]/75 border-y border-[#E2DFD7]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col lg:flex-row lg:items-end justify-between gap-5"
          >
            <div className="max-w-3xl space-y-3">
              <div className="text-xs sm:text-sm font-mono-tabular font-medium text-[#0F4C5C]">
                02 · Unique Inclusive Approach
              </div>
              <h2 className="font-display font-bold tracking-tight text-[#17191C] leading-[1.04] text-[clamp(2.15rem,4.5vw,3.65rem)]">
                3-Tier Inclusive Access. Zero new apps for members.
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[#5C6066] max-w-md leading-relaxed">
              Only one person — the SHG Leader / Udyog Sakhi — uses a web app. Click each tier to
              test how every woman in the village stays in the loop.
            </p>
          </motion.div>

          <InclusiveAccessShowcase />
        </div>
      </section>

      {/* SECTION 5: 4 CORE AGENTIC AI ENGINES + ONDC BRIDGE SPOTLIGHT (SLIDE 2 RIGHT) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl space-y-3"
        >
          <div className="text-xs sm:text-sm font-mono-tabular font-medium text-[#1E3A5F]">
            03 · 4 Core Agentic AI Engines (Not Just a Chatbot)
          </div>
          <h2 className="font-display font-bold tracking-tight text-[#17191C] leading-[1.04] text-[clamp(2.15rem,4.5vw,3.65rem)]">
            Deterministic tools, voice negotiation, and real financial guardrails.
          </h2>
        </motion.div>

        {/* Interactive 4-Engine Selector + Animated Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            role="tablist"
            aria-label="4 Core Agentic AI Engines"
            className="lg:col-span-5 flex flex-col gap-2.5"
          >
            {AGENTIC_ENGINES.map((engine) => {
              const Icon = engine.icon;
              const isSelected = engine.id === activeEngineId;
              return (
                <button
                  key={engine.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveEngineId(engine.id)}
                  className={`relative text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                      : 'bg-[#FFFFFF] border-[#E2DFD7] text-[#17191C] hover:border-[#1E3A5F]/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-white/15 text-white' : 'bg-[#F7F6F2] text-[#1E3A5F]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div
                        className={`text-xs font-mono-tabular ${
                          isSelected ? 'text-[#FBBF24]' : 'text-[#5C6066]'
                        }`}
                      >
                        Engine {engine.num}
                      </div>
                      <div className="font-display text-base sm:text-lg font-semibold leading-snug">
                        {engine.shortTitle}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Animated Selected Engine Detail Panel */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeEngine.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="space-y-2.5">
                  <div className="text-xs font-mono-tabular font-semibold text-[#1E3A5F]">
                    Core Engine {activeEngine.num}
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17191C]">
                    {activeEngine.title}
                  </h3>
                  <p className="text-base text-[#5C6066] leading-relaxed">
                    {activeEngine.description}
                  </p>
                </div>

                {/* Live 500-Bag Story Highlight */}
                <div className="rounded-xl bg-[#F7F6F2] border border-[#E2DFD7] p-5 space-y-4">
                  <div className="flex items-start gap-2.5 text-sm font-semibold text-[#17191C]">
                    <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{activeEngine.exampleHeadline}</span>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#E2DFD7]">
                    {activeEngine.exampleMetrics.map((m) => (
                      <div key={m.label}>
                        <dt className="text-xs text-[#5C6066]">{m.label}</dt>
                        <dd className="mt-0.5 font-mono-tabular text-base font-semibold text-[#17191C]">
                          {m.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="pt-4 border-t border-[#E2DFD7] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#5C6066]">
                Inspect this live stage inside Multi-Agent Orchestration
              </span>
              <button
                type="button"
                onClick={() => openOrchestrationStage(activeEngine.targetStage)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open Engine {activeEngine.num} Live</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Asymmetric ONDC Seller Bridge Spotlight */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-5 bg-[#EFECE6] min-h-[260px]">
            <img
              src={ONDC_BAG_IMAGE}
              alt="Isolated Golden Sample handwoven SHG cotton-jute tote bag calibrated for ONDC"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-mono-tabular font-medium text-[#15803D]">
                04 · ONDC / eSaras Seller Bridge
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17191C]">
                1-Click Auto-Cataloging, FairPrice Lock &amp; Capacity Sync.
              </h3>
              <p className="text-sm sm:text-base text-[#5C6066] leading-relaxed">
                Reuses Engine 3’s background-removed, color-corrected Golden Sample photo and ₹10
                note dimensions to publish valid Beckn JSON listings locked at ₹79 True Floor —
                auto-pausing stock at 100% workload and routing 500-bag bulk orders straight into
                Cluster Swarm.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#E2DFD7]">
              <div className="flex items-center gap-6 font-mono-tabular">
                <div>
                  <div className="font-sans text-xs text-[#5C6066]">Locked Floor</div>
                  <div className="text-lg font-bold text-[#17191C]">₹79 / bag</div>
                </div>
                <div>
                  <div className="font-sans text-xs text-[#5C6066]">Bulk Trigger</div>
                  <div className="text-lg font-bold text-[#1E3A5F]">500 Bags → 4 SHGs</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPage('storefront')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open ONDC Seller Bridge</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 6: BIG CLOSING CALL TO ACTION + QUIET FOOTER */}
      <section className="bg-[#111827] text-white">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-4xl space-y-6"
          >
            <div className="text-xs font-mono-tabular text-[#5EEAD4]">
              Live Interactive Workspace
            </div>
            <h2 className="font-display font-bold tracking-tight leading-[1.02] text-[clamp(2.25rem,5vw,4.25rem)]">
              Test all 3 synchronized WhatsApp sandboxes right now.
            </h2>
            <p className="text-base sm:text-lg text-white/75 max-w-2xl leading-relaxed">
              Send a member craft lot, negotiate as a B2B dealer, approve or counter as the SHG
              Leader, or fire a 500-bag ONDC bulk order directly into the live cluster pipeline.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setPage('pwa')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#111827] text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open SakhiFlow Leader PWA</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <button
                type="button"
                onClick={() => setPage('sandboxes')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>WhatsApp Sandboxes</span>
              </button>
              <button
                type="button"
                onClick={() => setPage('orchestration')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Multi-Agent Orchestration</span>
              </button>
              <button
                type="button"
                onClick={() => setPage('storefront')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>ONDC Seller Bridge</span>
              </button>
            </div>
          </motion.div>

          {/* Quiet Footer */}
          <footer className="mt-16 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-semibold text-white text-sm">SakhiFlow</span>
              <span aria-hidden="true">·</span>
              <span>Team binary bandits</span>
              <span aria-hidden="true">·</span>
              <span>Voice-First Agentic AI Coordinator for Women’s SHGs</span>
            </div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setPage('pwa')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Leader PWA
              </button>
              <button
                type="button"
                onClick={() => setPage('sandboxes')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Sandboxes
              </button>
              <button
                type="button"
                onClick={() => setPage('orchestration')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                Orchestration
              </button>
              <button
                type="button"
                onClick={() => setPage('storefront')}
                className="hover:text-white cursor-pointer transition-colors"
              >
                ONDC Bridge
              </button>
            </div>
          </footer>
        </div>
      </section>
    </div>
  );
};
