import React from 'react';
import { ArrowUpRight, Compass, ShieldCheck } from 'lucide-react';
import { FIELD_RESEARCH_INSIGHTS } from '../data/crafts';
import { useSutraSimulation } from '../context/SutraSimulationContext';
import { FieldResearchItem } from '../types/sutra';

export const FieldResearchView: React.FC = () => {
  const { setViewMode, setPhonePersona, setPhoneChannel, setActiveAgentTab } =
    useSutraSimulation();

  const handleJumpToStudio = (item: FieldResearchItem) => {
    if (item.targetPaneAction.persona) {
      setPhonePersona(item.targetPaneAction.persona);
    }
    if (item.targetPaneAction.channel) {
      setPhoneChannel(item.targetPaneAction.channel);
    }
    if (item.targetPaneAction.agentTab) {
      setActiveAgentTab(item.targetPaneAction.agentTab);
    }
    if (item.id === 'fr-6') {
      setViewMode('architecture');
      return;
    }
    setViewMode('studio');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-[#10B981]">
            Ground-Reality Design Principles
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#F8FAFC] mt-1">
            Field Research &amp; Disintermediation Impact
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
            Every architectural guardrail in SUTRA stems directly from field observations across Telangana handloom clusters, Moradabad brass karkhanas, and Channapatna wood-turnery workshops.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode('studio')}
          className="px-4 py-2 rounded-lg bg-[#E05A47] hover:bg-[#c94b39] text-[#F8FAFC] text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
        >
          Return to Live Studio
        </button>
      </div>

      {/* 6 Field Research Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {FIELD_RESEARCH_INSIGHTS.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl bg-[#111827] border border-white/10 p-5 space-y-4 hover:border-white/25 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono-tabular">
                <span className="text-[#F59E0B] font-semibold">
                  Question {item.number}
                </span>
                <Compass className="w-4 h-4 text-[#64748B]" />
              </div>

              <h2 className="font-display text-base font-semibold text-[#F8FAFC] leading-snug">
                {item.question}
              </h2>

              <div className="space-y-2 pt-2 border-t border-white/8 text-xs leading-relaxed">
                <div>
                  <span className="font-semibold text-[#E05A47]">Field Reality: </span>
                  <span className="text-[#CBD5E1]">{item.fieldFinding}</span>
                </div>
                <div>
                  <span className="font-semibold text-[#10B981]">SUTRA Architecture: </span>
                  <span className="text-[#E2E8F0]">{item.designSolution}</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-[#10B981]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{item.metricProof}</span>
              </div>

              <button
                type="button"
                onClick={() => handleJumpToStudio(item)}
                className="w-full inline-flex items-center justify-between px-3 py-2 rounded-lg bg-[#1E293B] hover:bg-[#283548] border border-white/10 text-xs font-medium text-[#F8FAFC] cursor-pointer transition-colors"
              >
                <span>{item.targetPaneAction.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#F59E0B]" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
