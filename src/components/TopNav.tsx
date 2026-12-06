import React from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { useSutraSimulation } from '../context/SutraSimulationContext';
import { CraftId, ViewMode } from '../types/sutra';

const VIEW_TABS: { id: ViewMode; label: string }[] = [
  { id: 'studio', label: 'Split-Screen Studio' },
  { id: 'architecture', label: 'Architecture Explorer' },
  { id: 'research', label: 'Field Research & Impact' },
];

export const TopNav: React.FC = () => {
  const {
    crafts,
    activeCraftId,
    setActiveCraftId,
    activeCraft,
    viewMode,
    setViewMode,
    resetSimulation,
  } = useSutraSimulation();

  return (
    <div className="sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-white/10">
      {/* Strict 3-zone Top Bar */}
      <header className="max-w-[1600px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setViewMode('studio')}
          className="font-display text-xl font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F59E0B] transition-colors"
        >
          SUTRA
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary Studio Views">
          {VIEW_TABS.map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#E05A47]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action — Active Craft Selector Dropdown */}
        <div className="relative shrink-0">
          <label htmlFor="craft-selector" className="sr-only">
            Select Active Artisan Household
          </label>
          <select
            id="craft-selector"
            value={activeCraftId}
            onChange={(e) => setActiveCraftId(e.target.value as CraftId)}
            className="appearance-none bg-[#1E293B] hover:bg-[#26354B] text-[#F8FAFC] text-xs sm:text-sm font-medium pl-3.5 pr-9 py-2 rounded-lg border border-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer whitespace-nowrap"
          >
            {crafts.map((c) => (
              <option key={c.id} value={c.id} className="bg-[#111827] text-[#F8FAFC]">
                {c.shortName} · {c.clusterLocation.split(',')[0]}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[#94A3B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
      </header>

      {/* Mobile View Mode Bar */}
      <div className="flex md:hidden border-t border-white/10 px-4 py-1.5 gap-4 overflow-x-auto">
        {VIEW_TABS.map((tab) => {
          const active = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 ${
                active
                  ? 'text-[#F59E0B] border-b-2 border-[#F59E0B]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Subtle handloom weave divider + contextual craft provenance strip */}
      <div className="handloom-border-pattern w-full" aria-hidden="true" />
      <div className="bg-[#111827]/90 border-b border-white/8 px-4 lg:px-6 py-2">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[#F8FAFC] font-medium">
              Agentic AI Guild for Craft Disintermediation
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeCraft.giTag}</span>
            <span aria-hidden="true">·</span>
            <span>{activeCraft.clusterLocation}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#10B981] font-mono-tabular">
              0% Generative Hallucination
            </span>
          </div>

          <button
            type="button"
            onClick={resetSimulation}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Simulation</span>
          </button>
        </div>
      </div>
    </div>
  );
};
