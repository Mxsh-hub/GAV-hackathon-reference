import React from 'react';
import { Eye, IndianRupee, Network, Shield, Terminal } from 'lucide-react';
import { useSutraSimulation } from '../context/SutraSimulationContext';
import { AgentTab } from '../types/sutra';
import { Agent1Vision } from './agents/Agent1Vision';
import { Agent2Pricing } from './agents/Agent2Pricing';
import { Agent3Negotiator } from './agents/Agent3Negotiator';
import { Agent4Swarm } from './agents/Agent4Swarm';

const AGENT_TABS: { id: AgentTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'vision', label: '1. Visual & GI', icon: Eye },
  { id: 'pricing', label: '2. Price Oracle', icon: IndianRupee },
  { id: 'negotiator', label: '3. Negotiator', icon: Shield },
  { id: 'swarm', label: '4. Cluster Swarm', icon: Network },
];

export const AgentBrainPane: React.FC = () => {
  const { activeAgentTab, setActiveAgentTab, telemetryLogs } = useSutraSimulation();

  return (
    <section
      aria-label="4-Agent Orchestration Brain"
      className="flex flex-col h-full bg-[#111827] border border-white/10 rounded-xl overflow-hidden"
    >
      {/* Pane Header & 4-Agent Sub-Tabs */}
      <div className="px-4 pt-3 pb-2.5 border-b border-white/10 bg-[#1E293B]/60">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <p className="text-xs font-medium text-[#10B981]">
              Stages 2 &amp; 3 · Multi-Agent Orchestration
            </p>
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              4-Agent Cognitive Brain &amp; Calibration Studio
            </h2>
          </div>
          <span className="text-[11px] font-mono-tabular text-[#94A3B8] whitespace-nowrap">
            4 Agents Active
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#0B1120] rounded-lg border border-white/10">
          {AGENT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeAgentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveAgentTab(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#E05A47] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Agent Workspace */}
      <div className="flex-1 p-4 overflow-y-auto sutra-scroll">
        {activeAgentTab === 'vision' && <Agent1Vision />}
        {activeAgentTab === 'pricing' && <Agent2Pricing />}
        {activeAgentTab === 'negotiator' && <Agent3Negotiator />}
        {activeAgentTab === 'swarm' && <Agent4Swarm />}
      </div>

      {/* Bottom Live Agent Telemetry & Guardrail Log */}
      <div className="border-t border-white/10 bg-[#0B1120] px-4 py-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular font-semibold text-[#CBD5E1]">
            <Terminal className="w-3.5 h-3.5 text-[#F59E0B]" />
            Agent Guardrail &amp; Audit Log
          </span>
          <span className="text-[10px] font-mono-tabular text-[#94A3B8]">
            {telemetryLogs.length} events
          </span>
        </div>

        <div className="max-h-24 overflow-y-auto sutra-scroll space-y-1 pr-1">
          {telemetryLogs.map((log) => {
            const badgeColor =
              log.status === 'verified'
                ? 'text-[#10B981]'
                : log.status === 'alert'
                ? 'text-[#E05A47]'
                : log.status === 'guardrail'
                ? 'text-[#F59E0B]'
                : 'text-[#38BDF8]';
            return (
              <div
                key={log.id}
                className="flex items-baseline gap-2 text-[11px] font-mono-tabular leading-snug"
              >
                <span className="text-[#64748B] shrink-0">{log.timestamp}</span>
                <span className={`font-semibold shrink-0 ${badgeColor}`}>
                  [{log.agent}]
                </span>
                <span className="text-[#CBD5E1]">{log.message}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
