import React, { useEffect } from 'react';
import { SutraProvider, useSutra } from './context/SutraContext';
import { TopBar } from './components/TopBar';
import { LandingPage } from './components/LandingPage';
import { WhatsAppSandboxesPage } from './components/WhatsAppSandboxesPage';
import { AgentOrchestrationPage } from './components/AgentOrchestrationPage';
import { StorefrontPage } from './components/StorefrontPage';
import { VarianceModal } from './components/VarianceModal';

const WorkspaceShell: React.FC = () => {
  const { page } = useSutra();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [page]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#17191C]">
      <TopBar />

      {page === 'home' && <LandingPage />}
      {page === 'sandboxes' && <WhatsAppSandboxesPage />}
      {page === 'orchestration' && <AgentOrchestrationPage />}
      {page === 'storefront' && <StorefrontPage />}

      <VarianceModal />
    </div>
  );
};

export default function App() {
  return (
    <SutraProvider>
      <WorkspaceShell />
    </SutraProvider>
  );
}
