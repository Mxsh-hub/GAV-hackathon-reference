import React, { useState } from 'react';
import {
  Calculator,
  Camera,
  CheckCircle2,
  GitBranch,
  Mic,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PwaScreenId, useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { DemoSimulatorDrawer } from './DemoSimulatorDrawer';
import { PWAInstallButton } from './PWAInstallButton';
import { Screen1QuoteGuard } from './Screen1QuoteGuard';
import { Screen2ProductionRescue } from './Screen2ProductionRescue';
import { Screen3Day2Qa } from './Screen3Day2Qa';
import { Screen4LedgerQuorum } from './Screen4LedgerQuorum';

const BOTTOM_TABS: {
  id: PwaScreenId;
  enLabel: string;
  hiLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'quote', enLabel: 'Quote Guard', hiLabel: 'Daam Jaanch', icon: Calculator },
  { id: 'production', enLabel: 'Production', hiLabel: 'Kaam & Madad', icon: GitBranch },
  { id: 'qa', enLabel: 'Day-2 QA', hiLabel: 'Sample Check', icon: Camera },
  { id: 'ledger', enLabel: 'Ledger', hiLabel: 'Khata & Quorum', icon: ShieldCheck },
];

const QUICK_HINGLISH_COMMANDS = [
  'Quote ₹27,000 check karo',
  'Sunita ka shortfall rescue chalao',
  'Day-2 sample QA dikhao',
  '₹19,500 cloth bill & quorum kholo',
];

export const SakhiFlowPwaWorkspace: React.FC = () => {
  const {
    activeScreen,
    setActiveScreen,
    isSimulatorOpen,
    setIsSimulatorOpen,
    shgName,
    orderId,
    backendConnected,
    isSyncing,
    orderLocked,
    toastMessage,
    resetDemoData,
    isListeningMic,
    lastVoiceCommand,
    lastVoiceLanguage,
    triggerPushToTalkCommand,
    badges,
    quorumState,
  } = useSakhiFlowPwa();

  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);

  return (
    <main className="flex-1 bg-[#F7F6F2] py-5 px-3 sm:px-6 lg:px-8">
      <div className="max-w-[1360px] mx-auto space-y-4">
        {/* Subtle Workspace Control Strip above the PWA Frame & Simulator */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#17191C]">
              SakhiFlow SHG Leader PWA &amp; Omnichannel Simulator
            </h1>
            <p className="text-xs text-[#5C6066]">
              One-Phone Leader PWA (400–420px mobile frame) paired with live WhatsApp, ₹1,200
              Keypad IVR &amp; Speakerphone Roll-Call controls.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              data-testid="pwa-toggle-simulator-btn"
              onClick={() => setIsSimulatorOpen(!isSimulatorOpen)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:bg-[#EFECE6] px-3 py-1.5 text-xs font-semibold text-[#17191C] cursor-pointer transition-colors"
            >
              {isSimulatorOpen ? (
                <>
                  <PanelRightClose className="w-3.5 h-3.5 text-[#1E3A5F]" />
                  <span>Hide Demo Simulator</span>
                </>
              ) : (
                <>
                  <PanelRightOpen className="w-3.5 h-3.5 text-[#1E3A5F]" />
                  <span>Show Demo Simulator</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Centered Mobile PWA Frame + Collapsible Right Simulator Drawer */}
        <div className="flex flex-col lg:flex-row items-start justify-center gap-6">
          {/* Mobile-First PWA Frame (400px–420px width on desktop) */}
          <div
            data-testid="sakhiflow-pwa-frame"
            className="w-full max-w-[416px] mx-auto lg:mx-0 rounded-[26px] bg-[#F7F6F2] border-2 border-[#17191C]/15 shadow-xl overflow-hidden flex flex-col relative min-h-[760px] max-h-[820px]"
          >
            {/* Top System & Stage Control Bar */}
            <header className="bg-[#1E3A5F] text-white px-3.5 py-3 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-display text-sm font-bold truncate">{shgName}</div>
                  <div className="flex items-center gap-2 text-[11px] text-white/80 font-mono-tabular">
                    <span>5 Members</span>
                    <span>·</span>
                    <span>{orderId}</span>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="pwa-reset-demo-btn"
                  onClick={resetDemoData}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Demo Data</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/15 text-[10px] font-mono-tabular">
                <span>
                  Status:{' '}
                  <strong className="text-[#FDE68A]">
                    {quorumState.status === 'UNLOCKED'
                      ? 'QUORUM UNLOCKED'
                      : orderLocked
                      ? 'ALLOCATED · 500 BAGS'
                      : 'QUOTE REVIEW'}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSyncing
                        ? 'bg-[#FDE68A] animate-pulse'
                        : backendConnected
                        ? 'bg-[#4ADE80]'
                        : 'bg-white/50'
                    }`}
                  />
                  <span>
                    {isSyncing ? 'Syncing…' : backendConnected ? 'Live API' : 'Offline Mode'}
                  </span>
                </span>
              </div>
            </header>

            {/* Toast Notification Banner */}
            {toastMessage && (
              <div
                role="status"
                data-testid="pwa-toast"
                className="mx-3 mt-2.5 rounded-lg bg-[#111827] text-white px-3 py-2 text-[11px] font-medium flex items-center gap-2 shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                <span>{toastMessage}</span>
              </div>
            )}

            {/* Main Scrollable Screen Body */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4 sutra-scroll">
              {activeScreen === 'quote' && <Screen1QuoteGuard />}
              {activeScreen === 'production' && <Screen2ProductionRescue />}
              {activeScreen === 'qa' && <Screen3Day2Qa />}
              {activeScreen === 'ledger' && <Screen4LedgerQuorum />}
            </div>

            {/* Dedicated Non-Overlapping Push-to-Talk Voice Command Bar */}
            <div className="relative bg-[#EFECE6]/90 border-t border-[#E2DFD7] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
              {voiceMenuOpen && (
                <div className="absolute bottom-full right-3 mb-2 w-64 rounded-xl bg-[#FFFFFF] border border-[#E2DFD7] p-2.5 shadow-xl space-y-1.5 z-30">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#5C6066]">
                    Hinglish Voice Commands
                  </div>
                  {QUICK_HINGLISH_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => {
                        setVoiceMenuOpen(false);
                        triggerPushToTalkCommand(cmd);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#F7F6F2] hover:bg-[#EFECE6] text-[11px] font-medium text-[#17191C] cursor-pointer"
                    >
                      “{cmd}”
                    </button>
                  ))}
                </div>
              )}

              <div className="min-w-0 flex-1 text-[11px] text-[#5C6066] truncate">
                {isListeningMic ? (
                  <span className="font-semibold text-[#B91C1C]">
                    Listening Hindi / Hinglish command…
                  </span>
                ) : lastVoiceCommand ? (
                  <span className="text-[#15803D] font-medium">
                    {lastVoiceLanguage ? `${lastVoiceLanguage} · ` : ''}“{lastVoiceCommand}”
                  </span>
                ) : (
                  <span>Bolkar chalayein (Hindi / Hinglish Voice)</span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setVoiceMenuOpen((v) => !v)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] text-[11px] font-semibold text-[#1E3A5F] cursor-pointer hover:bg-[#F7F6F2]"
                >
                  {voiceMenuOpen ? 'Close' : 'Presets'}
                </button>
                <button
                  type="button"
                  data-testid="pwa-ptt-mic-btn"
                  onClick={() => triggerPushToTalkCommand()}
                  aria-label="Push-to-Talk Hindi/Hinglish Voice Mic"
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-[11px] font-bold cursor-pointer transition-colors ${
                    isListeningMic
                      ? 'bg-[#B91C1C] text-white'
                      : 'bg-[#075E54] hover:bg-[#054A42] text-white'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>{isListeningMic ? 'Listening…' : 'Speak'}</span>
                </button>
              </div>
            </div>

            {/* 4-Tab Bottom Navigation Bar */}
            <nav
              aria-label="SakhiFlow Leader PWA navigation"
              className="bg-[#FFFFFF] border-t border-[#E2DFD7] grid grid-cols-4 shrink-0"
            >
              {BOTTOM_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeScreen === tab.id;
                const badgeCount = badges[tab.id];
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`pwa-nav-${tab.id}`}
                    onClick={() => setActiveScreen(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative min-h-[60px] px-1 py-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                      active
                        ? 'text-[#1E3A5F] bg-[#F7F6F2]'
                        : 'text-[#5C6066] hover:text-[#17191C]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-0 inset-x-3 h-[2.5px] bg-[#1E3A5F]"
                      />
                    )}
                    <div className="relative">
                      <Icon className="w-4 h-4" />
                      {badgeCount > 0 && (
                        <span
                          data-testid={`pwa-badge-${tab.id}`}
                          className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#B91C1C] text-white font-mono-tabular text-[9px] font-bold flex items-center justify-center"
                        >
                          {badgeCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold leading-tight">{tab.enLabel}</span>
                    <span className="text-[9px] leading-none opacity-80">{tab.hiLabel}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Collapsible Right-Hand Demo Simulator Drawer */}
          <DemoSimulatorDrawer />
        </div>
      </div>
    </main>
  );
};
