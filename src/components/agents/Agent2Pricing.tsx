import React from 'react';
import { Calculator, ExternalLink, Scale, Users } from 'lucide-react';
import { useSutraSimulation } from '../../context/SutraSimulationContext';

export const Agent2Pricing: React.FC = () => {
  const {
    activeCraft,
    rawMaterialCost,
    setRawMaterialCost,
    masterDays,
    setMasterDays,
    dailyFairWage,
    setDailyFairWage,
    includeHiddenLabor,
    setIncludeHiddenLabor,
    computedFloor,
    computedWholesale,
    computedRetail,
    addTelemetry,
  } = useSutraSimulation();

  const traderOffer = activeCraft.pricingOracle.localTraderOffer;
  const hiddenAmount = activeCraft.pricingOracle.costBreakdown.hiddenHouseholdLabor;
  const masterLaborTotal = masterDays * dailyFairWage;
  const upliftPct = Math.round(((computedWholesale - traderOffer) / traderOffer) * 100);
  const maxBar = Math.max(computedRetail, ...activeCraft.pricingOracle.marketComps.map((c) => c.price));

  const rawMin = Math.round(activeCraft.pricingOracle.costBreakdown.rawMaterial * 0.5);
  const rawMax = Math.round(activeCraft.pricingOracle.costBreakdown.rawMaterial * 2);

  return (
    <div className="space-y-4">
      {/* Bottom-Up True Cost Calculator */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#F59E0B]" />
            Bottom-Up True Cost Calculator
          </h3>
          <span className="text-[11px] font-mono-tabular text-[#10B981]">
            Floor: ₹{computedFloor.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Raw Material Slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#CBD5E1] truncate pr-2">
              {activeCraft.pricingOracle.costBreakdown.rawMaterialLabel}
            </span>
            <span className="font-mono-tabular font-semibold text-[#F8FAFC] shrink-0">
              ₹{rawMaterialCost.toLocaleString('en-IN')}
            </span>
          </div>
          <input
            type="range"
            min={rawMin}
            max={rawMax}
            step={20}
            value={rawMaterialCost}
            aria-label="Raw material cost"
            onChange={(e) => setRawMaterialCost(Number(e.target.value))}
            className="sutra-slider w-full"
          />
        </div>

        {/* Master Artisan Days & Daily Wage */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Master Days</span>
              <span className="font-mono-tabular font-semibold text-[#F8FAFC]">
                {masterDays}d
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={masterDays}
              aria-label="Master artisan days"
              onChange={(e) => setMasterDays(Number(e.target.value))}
              className="sutra-slider w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Daily Fair Wage</span>
              <span className="font-mono-tabular font-semibold text-[#F8FAFC]">
                ₹{dailyFairWage}
              </span>
            </div>
            <input
              type="range"
              min={200}
              max={900}
              step={10}
              value={dailyFairWage}
              aria-label="Daily fair wage"
              onChange={(e) => setDailyFairWage(Number(e.target.value))}
              className="sutra-slider w-full"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#94A3B8] pt-1 border-t border-white/8">
          <span>{activeCraft.pricingOracle.costBreakdown.masterLoomLabel}</span>
          <span className="font-mono-tabular text-[#F8FAFC]">
            ₹{masterLaborTotal.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Crucial Feature: Hidden Household Labor Toggle */}
        <div
          className={`p-2.5 rounded-lg border transition-colors ${
            includeHiddenLabor
              ? 'bg-[#F59E0B]/10 border-[#F59E0B]/50'
              : 'bg-[#E05A47]/10 border-[#E05A47]/50'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]">
                <Users className="w-3.5 h-3.5 text-[#F59E0B]" />
                Include Hidden Household Labor (+₹{hiddenAmount})
              </div>
              <p className="text-[11px] text-[#CBD5E1]">
                {activeCraft.pricingOracle.costBreakdown.hiddenHouseholdLabel}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeHiddenLabor}
              onClick={() => {
                const next = !includeHiddenLabor;
                setIncludeHiddenLabor(next);
                addTelemetry(
                  'Oracle',
                  next
                    ? `Added hidden family labor (+₹${hiddenAmount}) into Walk-Away Floor.`
                    : `Warning: Hidden family labor excluded — floor dropped by ₹${hiddenAmount}.`,
                  next ? 'verified' : 'alert'
                );
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                includeHiddenLabor ? 'bg-[#10B981]' : 'bg-[#334155]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  includeHiddenLabor ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 3-Tier Price Card vs Exploitative Offer */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#10B981]" />
            Generated 3-Tier Price Card
          </h3>
          <span className="text-[11px] font-mono-tabular text-[#10B981]">
            +{upliftPct}% vs Local Trader
          </span>
        </div>

        <div className="space-y-2">
          {[
            {
              label: "Trader's Exploitative Offer",
              val: traderOffer,
              color: '#E05A47',
              strike: true,
            },
            {
              label: '1. Walk-Away Cost Floor (Locked)',
              val: computedFloor,
              color: '#94A3B8',
              strike: false,
            },
            {
              label: '2. Fair B2B Wholesale Rate',
              val: computedWholesale,
              color: '#10B981',
              strike: false,
            },
            {
              label: '3. Boutique Retail Benchmark',
              val: computedRetail,
              color: '#F59E0B',
              strike: false,
            },
          ].map((row) => {
            const widthPct = Math.min(100, Math.max(8, Math.round((row.val / maxBar) * 100)));
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={row.strike ? 'line-through text-[#94A3B8]' : 'text-[#F8FAFC]'}>
                    {row.label}
                  </span>
                  <span
                    className={`font-mono-tabular font-semibold ${
                      row.strike ? 'line-through text-[#E05A47]' : ''
                    }`}
                    style={!row.strike ? { color: row.color } : undefined}
                  >
                    ₹{row.val.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${widthPct}%`, backgroundColor: row.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top-Down Live Market Scraper Table */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#F8FAFC]">
            Top-Down Live Market Comps ({activeCraft.giTag.split(' ')[0]})
          </h3>
          <span className="text-[10px] font-mono-tabular text-[#94A3B8]">
            ONDC · D2C · Emporiums
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[10px] text-[#94A3B8]">
                <th className="py-2 px-3 font-medium">Platform</th>
                <th className="py-2 px-3 font-medium">Comparable GI Listing</th>
                <th className="py-2 px-3 font-medium text-right">Listed Price</th>
              </tr>
            </thead>
            <tbody>
              {activeCraft.pricingOracle.marketComps.map((comp) => (
                <tr
                  key={comp.platform}
                  className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]"
                >
                  <td className="py-2 px-3 font-medium text-[#F59E0B] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      {comp.platform}
                      <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                    </span>
                  </td>
                  <td className="py-2 px-3 text-[#CBD5E1]">{comp.title}</td>
                  <td className="py-2 px-3 text-right font-mono-tabular font-semibold text-[#F8FAFC] whitespace-nowrap">
                    ₹{comp.price.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
