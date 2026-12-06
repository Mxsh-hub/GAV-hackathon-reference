import React, { useState } from 'react';
import { SutraSimulationProvider, useSutraSimulation } from './context/SutraSimulationContext';
import { TopNav } from './components/TopNav';
import { ArtisanPhonePane } from './components/ArtisanPhonePane';
import { AgentBrainPane } from './components/AgentBrainPane';
import { BuyerPortalPane } from './components/BuyerPortalPane';
import { ArchitectureExplorer } from './components/ArchitectureExplorer';
import { FieldResearchView } from './components/FieldResearchView';

const StudioContent: React.FC = () => {
  const { viewMode, artisanDecision } = useSutraSimulation();
  const [mobilePane, setMobilePane] = useState<'artisan' | 'brain' | 'buyer'>('brain');

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1120] text-[#F8FAFC]">
      <TopNav />

      {viewMode === 'studio' && (
        <main className="flex-1 max-w-[1600px] w-full mx-auto px-3 lg:px-5 py-3 flex flex-col">
          {/* Mobile / Tablet Pane Switcher (hidden on lg+ desktop where 3-column split-screen shines) */}
          <div className="lg:hidden grid grid-cols-3 gap-1 p-1 mb-3 bg-[#111827] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setMobilePane('artisan')}
              className={`py-2 px-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                mobilePane === 'artisan'
                  ? 'bg-[#E05A47] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              Artisan Phone {artisanDecision === 'pending' ? '•' : ''}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('brain')}
              className={`py-2 px-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                mobilePane === 'brain'
                  ? 'bg-[#E05A47] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              4-Agent Brain
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('buyer')}
              className={`py-2 px-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                mobilePane === 'buyer'
                  ? 'bg-[#E05A47] text-[#F8FAFC]'
                  : 'text-[#94A3B8]'
              }`}
            >
              B2B Portal
            </button>
          </div>

          {/* Desktop 28% / 44% / 28% Synchronized Split-Screen Studio */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-[28fr_44fr_28fr] gap-3.5 items-stretch lg:h-[calc(100vh-118px)] lg:min-h-[680px]">
            <div className={`${mobilePane === 'artisan' ? 'block' : 'hidden'} lg:block h-full min-h-0`}>
              <ArtisanPhonePane />
            </div>
            <div className={`${mobilePane === 'brain' ? 'block' : 'hidden'} lg:block h-full min-h-0`}>
              <AgentBrainPane />
            </div>
            <div className={`${mobilePane === 'buyer' ? 'block' : 'hidden'} lg:block h-full min-h-0`}>
              <BuyerPortalPane />
            </div>
          </div>
        </main>
      )}

      {viewMode === 'architecture' && (
        <main className="flex-1">
          <ArchitectureExplorer />
        </main>
      )}

      {viewMode === 'research' && (
        <main className="flex-1">
          <FieldResearchView />
        </main>
      )}
    </div>
  );
};

export default function App() {
  return (
    <SutraSimulationProvider>
      <StudioContent />
    </SutraSimulationProvider>
  );
}
