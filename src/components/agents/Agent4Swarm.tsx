import React from 'react';
import { Network, PackageCheck, QrCode } from 'lucide-react';
import { motion } from 'framer-motion';
import { useSutraSimulation } from '../../context/SutraSimulationContext';

export const Agent4Swarm: React.FC = () => {
  const { activeCraft, proposedTerms, sendBuyerMessage } = useSutraSimulation();

  const allocations = proposedTerms.clusterSplit;
  const totalQty = proposedTerms.quantity;
  const isSwarmActive = allocations.length > 1;

  // Compute radial node coordinates around hub (x=180, y=110) in 360x220 SVG
  const hubX = 180;
  const hubY = 115;
  const radius = 82;

  return (
    <div className="space-y-4">
      {/* Header Summary */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <Network className="w-3.5 h-3.5 text-[#10B981]" />
            Decentralized Micro-Co-op Cluster Map
          </h3>
          <p className="text-[11px] text-[#94A3B8] mt-0.5">
            {activeCraft.clusterLocation} · Single household limit: {activeCraft.capacityAndSwarm.singleLoomWeeklyCapacity} pcs/wk
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            sendBuyerMessage(
              `Need ${activeCraft.defaultOrderQty} units in 14 days. What is your wholesale cluster capacity?`,
              'realistic'
            )
          }
          className="px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] border border-white/15 text-xs font-medium text-[#F59E0B] cursor-pointer transition-colors"
        >
          Trigger {activeCraft.defaultOrderQty}-Unit Swarm Split
        </button>
      </div>

      {/* Interactive SVG Cluster Network Diagram */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 p-3">
        <svg
          viewBox="0 0 360 230"
          className="w-full h-56"
          role="img"
          aria-label="Village cluster swarm order splitting diagram"
        >
          {/* Subtle Concentric Cluster Rings */}
          <circle
            cx={hubX}
            cy={hubY}
            r={82}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeDasharray="4 4"
          />
          <circle
            cx={hubX}
            cy={hubY}
            r={44}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
          />

          {/* Connection Lines & Nodes */}
          {allocations.map((alloc, i) => {
            const angle =
              allocations.length === 1
                ? -Math.PI / 2
                : -Math.PI / 2 + (i * 2 * Math.PI) / allocations.length;
            const nx = hubX + Math.cos(angle) * radius;
            const ny = hubY + Math.sin(angle) * radius;
            const nodeColor = alloc.isPrimary ? '#F59E0B' : '#10B981';

            return (
              <g key={alloc.makerQrId}>
                <motion.line
                  x1={hubX}
                  y1={hubY}
                  x2={nx}
                  y2={ny}
                  stroke={nodeColor}
                  strokeWidth={1.8}
                  strokeDasharray="4 3"
                  initial={{ pathLength: 0, opacity: 0.4 }}
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{ duration: 0.6, delay: i * 0.08 }}
                />

                {/* Animated Packet Pulse along line */}
                <motion.circle
                  r={3}
                  fill="#F8FAFC"
                  animate={{
                    cx: [hubX, nx],
                    cy: [hubY, ny],
                    opacity: [0, 1, 0],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 2.2,
                    delay: i * 0.35,
                    ease: 'easeInOut',
                  }}
                />

                {/* Household Node */}
                <circle
                  cx={nx}
                  cy={ny}
                  r={18}
                  fill="#1E293B"
                  stroke={nodeColor}
                  strokeWidth={2}
                />
                <text
                  x={nx}
                  y={ny - 2}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {alloc.units}
                </text>
                <text
                  x={nx}
                  y={ny + 8}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize="7"
                  fontFamily="JetBrains Mono, monospace"
                >
                  PCS
                </text>

                {/* Label outside circle */}
                <text
                  x={nx}
                  y={ny + (ny > hubY ? 28 : -24)}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontWeight="600"
                >
                  {alloc.householdName.split(' ')[0]} ({alloc.distance})
                </text>
              </g>
            );
          })}

          {/* Central IndiaPost / ONDC Unified Logistics Hub */}
          <circle
            cx={hubX}
            cy={hubY}
            r={28}
            fill="#111827"
            stroke="#E05A47"
            strokeWidth={2.2}
          />
          <text
            x={hubX}
            y={hubY - 4}
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="9.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {totalQty} PCS
          </text>
          <text
            x={hubX}
            y={hubY + 8}
            textAnchor="middle"
            fill="#E05A47"
            fontSize="7.5"
            fontWeight="600"
          >
            1 PICKUP
          </text>
        </svg>
      </div>

      {/* Household Split & Maker QR Table */}
      <div className="rounded-xl bg-[#0B1120] border border-white/10 overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
            <PackageCheck className="w-3.5 h-3.5 text-[#10B981]" />
            {isSwarmActive
              ? `Swarm Split Across ${allocations.length} Verified Households`
              : 'Single Household Fulfillment'}
          </span>
          <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
            {proposedTerms.deadlineDays}d SLA
          </span>
        </div>

        <div className="divide-y divide-white/8">
          {allocations.map((alloc) => (
            <div
              key={alloc.makerQrId}
              className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-medium text-[#F8FAFC] truncate">
                  {alloc.householdName}
                </div>
                <div className="text-[11px] text-[#94A3B8] font-mono-tabular">
                  {alloc.distance} ·{' '}
                  <span className="inline-flex items-center gap-1 text-[#10B981]">
                    <QrCode className="w-3 h-3" /> {alloc.makerQrId}
                  </span>
                </div>
              </div>
              <div className="text-right font-mono-tabular shrink-0">
                <div className="font-semibold text-[#F59E0B]">
                  {alloc.units} {activeCraft.unitLabel}s
                </div>
                <div className="text-[10px] text-[#94A3B8]">
                  {Math.round((alloc.units / totalQty) * 100)}% lot share
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
