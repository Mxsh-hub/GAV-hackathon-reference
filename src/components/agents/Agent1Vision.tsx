import React from 'react';
import { BookOpenCheck, CheckCircle2, Ruler, ScanLine, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useSutraSimulation } from '../../context/SutraSimulationContext';
import { VisionStep } from '../../types/sutra';
import { CraftImageFrame } from '../CraftImageFrame';

const VISION_STEPS: { id: VisionStep; label: string; sub: string }[] = [
  { id: 'raw', label: '1. Raw Room Frame', sub: 'Warm Tungsten' },
  { id: 'opencv', label: '2. OpenCV Calibration', sub: '₹100 Scale Lock' },
  { id: 'sam2', label: '3. SAM-2 Isolation', sub: '0% Generative Edit' },
];

export const Agent1Vision: React.FC = () => {
  const { activeCraft, visionStep, setVisionStep, comparePosition, setComparePosition } =
    useSutraSimulation();

  const note = activeCraft.noteBox;
  const showOpenCvOverlay = visionStep === 'opencv' || (visionStep !== 'raw' && comparePosition >= 40);
  const showSam2Mask = visionStep === 'sam2';

  return (
    <div className="space-y-4">
      {/* 3-Step Selector */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B1120] rounded-lg border border-white/10">
        {VISION_STEPS.map((step) => {
          const active = visionStep === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setVisionStep(step.id)}
              className={`px-2 py-2 rounded-md text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1E293B] text-[#F8FAFC] border border-[#10B981]/50'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              <div className="text-xs font-semibold truncate">{step.label}</div>
              <div className="text-[10px] font-mono-tabular text-[#94A3B8] truncate">{step.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Interactive Calibration Viewport */}
      <div className="rounded-xl border border-white/10 bg-[#0B1120] overflow-hidden">
        <div className="relative aspect-[4/3] w-full overflow-hidden select-none">
          {/* Base Raw Layer (Always bottom layer) */}
          <CraftImageFrame
            src={activeCraft.imageUrl}
            alt={`${activeCraft.craftName} raw warm-lit workshop frame`}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ filter: 'brightness(0.88) contrast(0.95) sepia(0.28) saturate(0.92)' }}
          />

          {/* Calibrated / Isolated Top Layer clipped by comparePosition */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath: `inset(0 ${Math.max(0, 100 - comparePosition)}% 0 0)`,
            }}
          >
            {showSam2Mask ? (
              <div className="relative w-full h-full bg-[#161F30]">
                {/* Dimmed background clutter */}
                <CraftImageFrame
                  src={activeCraft.imageUrl}
                  alt="Masked workshop backdrop"
                  className="absolute inset-0 w-full h-full object-cover opacity-15 grayscale blur-[2px]"
                />
                {/* Crisp subtle studio grid */}
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                />
                {/* Pixel-locked SAM-2 foreground craft */}
                <CraftImageFrame
                  src={activeCraft.imageUrl}
                  alt={`${activeCraft.craftName} SAM-2 pixel-locked foreground`}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{
                    clipPath: activeCraft.sam2Polygon,
                    filter: 'brightness(1.04) contrast(1.06) saturate(1.06)',
                  }}
                />
                {/* SAM-2 Contour SVG outline */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <polygon
                    points={activeCraft.sam2Polygon
                      .replace('polygon(', '')
                      .replace(')', '')
                      .replace(/%/g, '')}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="0.6"
                    strokeDasharray="1.8 1.2"
                  />
                </svg>
              </div>
            ) : (
              <CraftImageFrame
                src={activeCraft.imageUrl}
                alt={`${activeCraft.craftName} D65 daylight color-calibrated frame`}
                className="w-full h-full object-cover"
                style={{
                  filter:
                    visionStep === 'raw'
                      ? 'brightness(0.88) contrast(0.95) sepia(0.28)'
                      : 'brightness(1.05) contrast(1.06) saturate(1.08)',
                }}
              />
            )}

            {/* OpenCV ₹100 Note Bounding Box */}
            {showOpenCvOverlay && !showSam2Mask && (
              <div
                className="absolute border-2 border-[#10B981] bg-[#10B981]/10 rounded-sm pointer-events-none shadow-[0_0_20px_rgba(16,185,129,0.35)]"
                style={{
                  left: `${note.left}%`,
                  top: `${note.top}%`,
                  width: `${note.width}%`,
                  height: `${note.height}%`,
                  transform: `rotate(${note.rotateDeg}deg)`,
                }}
              >
                <div className="absolute -top-5 left-0 bg-[#10B981] text-[#0B1120] text-[9px] font-mono-tabular font-bold px-1.5 py-0.5 rounded whitespace-nowrap">
                  ₹100 REF · 66×142mm
                </div>
              </div>
            )}
          </div>

          {/* Split Slider Divider Line */}
          <div
            className="absolute inset-y-0 w-0.5 bg-[#F59E0B] pointer-events-none"
            style={{ left: `${comparePosition}%` }}
          >
            <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#F59E0B] text-[#0B1120] flex items-center justify-center shadow">
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Corner Badges */}
          <div className="absolute top-2.5 left-2.5 bg-[#0B1120]/85 backdrop-blur px-2.5 py-1 rounded border border-white/15 text-[11px] font-mono-tabular text-[#F8FAFC]">
            Raw Frame
          </div>
          <div className="absolute top-2.5 right-2.5 bg-[#0B1120]/85 backdrop-blur px-2.5 py-1 rounded border border-[#10B981]/40 text-[11px] font-mono-tabular text-[#10B981]">
            {showSam2Mask ? 'SAM-2 Pixel-Locked' : 'D65 Calibrated'}
          </div>
        </div>

        {/* Comparison Slider Control */}
        <div className="px-3 py-2.5 bg-[#1E293B]/60 border-t border-white/10 flex items-center gap-3">
          <span className="text-[11px] font-mono-tabular text-[#94A3B8] whitespace-nowrap">
            Split Inspect
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={comparePosition}
            aria-label="Comparison slider between raw frame and calibrated output"
            onChange={(e) => setComparePosition(Number(e.target.value))}
            className="sutra-slider flex-1"
          />
          <span className="text-[11px] font-mono-tabular text-[#F59E0B] w-9 text-right">
            {comparePosition}%
          </span>
        </div>
      </div>

      {/* Guardrail & Telemetry Readout */}
      <div className="rounded-lg bg-[#064E3B]/30 border border-[#10B981]/40 px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#D1FAE5]">
          <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
          0.0% Generative Pixel Modification — 100% Authentic Craft Preserved
        </span>
        <span className="font-mono-tabular text-[11px] text-[#10B981] shrink-0">
          LOCKED
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="p-2.5 rounded-lg bg-[#0B1120] border border-white/8">
          <div className="text-[10px] text-[#94A3B8] flex items-center gap-1">
            <ScanLine className="w-3 h-3 text-[#10B981]" /> Scale Reference
          </div>
          <div className="mt-1 text-xs font-mono-tabular font-semibold text-[#F8FAFC]">
            {activeCraft.visionCalibration.scaleFactor}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#0B1120] border border-white/8">
          <div className="text-[10px] text-[#94A3B8]">White Balance Delta</div>
          <div className="mt-1 text-xs font-mono-tabular font-semibold text-[#F59E0B] truncate" title={activeCraft.visionCalibration.whiteBalanceShift}>
            {activeCraft.visionCalibration.whiteBalanceShift.split('(')[0].trim()}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-[#0B1120] border border-white/8 col-span-2 sm:col-span-1">
          <div className="text-[10px] text-[#94A3B8] flex items-center gap-1">
            <Ruler className="w-3 h-3 text-[#E05A47]" /> Dimensions
          </div>
          <div className="mt-1 text-xs font-mono-tabular font-semibold text-[#F8FAFC]">
            {activeCraft.visionCalibration.measuredDimensions.split('(')[0].trim()}
          </div>
        </div>
      </div>

      {/* Dialect-to-GI Provenance Extractor */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <BookOpenCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
            Bhashini Dialect → GI Registry Provenance Mapper
          </h3>
          <span className="text-[10px] font-mono-tabular text-[#10B981]">
            {activeCraft.visionCalibration.weaveCountDetected}
          </span>
        </div>

        <div className="space-y-2">
          {activeCraft.visionCalibration.provenanceTerms.map((term) => (
            <div
              key={term.dialectTerm}
              className="p-2 rounded-lg bg-[#1E293B]/60 border border-white/8 flex flex-col gap-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F8FAFC]">
                  “{term.dialectTerm}”{' '}
                  <span className="text-[#94A3B8] font-normal">({term.script})</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#10B981]">
                  <CheckCircle2 className="w-3 h-3" />
                  {term.giRecord}
                </span>
              </div>
              <p className="text-[11px] text-[#94A3B8]">{term.meaning}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
