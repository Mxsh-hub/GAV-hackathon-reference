import React, { useState } from 'react';
import {
  CheckSquare,
  MessageSquare,
  Phone,
  Send,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';
import { InlineAudioPill } from './InlineAudioPill';

export const DemoSimulatorDrawer: React.FC = () => {
  const {
    isSimulatorOpen,
    setIsSimulatorOpen,
    activeSimTab,
    setActiveSimTab,
    members,
    simChatBubbles,
    sendSimWhatsappMessage,
    triggerSimQuickScenario,
    triggerIvrDtmf,
    lastIvrAudioFeedback,
    recordSpeakerphoneQuorum,
  } = useSakhiFlowPwa();

  const [waInput, setWaInput] = useState('');
  const [selectedIvrMember, setSelectedIvrMember] = useState<string>('meena');
  const [presentIds, setPresentIds] = useState<string[]>(() => members.map((m) => m.id));

  if (!isSimulatorOpen) {
    return null;
  }

  const togglePresent = (id: string) => {
    setPresentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <aside
      aria-label="Omnichannel Demo Simulator"
      data-testid="pwa-simulator-drawer"
      className="w-full lg:w-[400px] shrink-0 rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] overflow-hidden flex flex-col max-h-[820px]"
    >
      {/* Drawer Header */}
      <div className="px-4 py-3 bg-[#111827] text-white flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold tracking-tight">
            Omnichannel Demo Simulator
          </div>
          <div className="text-[10px] text-white/70 font-mono-tabular">
            Live sync → SakhiFlow Leader PWA
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsSimulatorOpen(false)}
          aria-label="Collapse Demo Simulator"
          className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Simulator Tabs */}
      <div
        role="tablist"
        aria-label="Simulator channels"
        className="grid grid-cols-3 border-b border-[#E2DFD7] bg-[#F7F6F2]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSimTab === 'whatsapp'}
          data-testid="sim-tab-whatsapp"
          onClick={() => setActiveSimTab('whatsapp')}
          className={`min-h-[42px] px-2 py-2 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer border-b-2 transition-colors ${
            activeSimTab === 'whatsapp'
              ? 'border-[#075E54] bg-[#FFFFFF] text-[#075E54]'
              : 'border-transparent text-[#5C6066] hover:text-[#17191C]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>WhatsApp</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSimTab === 'ivr'}
          data-testid="sim-tab-ivr"
          onClick={() => setActiveSimTab('ivr')}
          className={`min-h-[42px] px-2 py-2 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer border-b-2 transition-colors ${
            activeSimTab === 'ivr'
              ? 'border-[#1E3A5F] bg-[#FFFFFF] text-[#1E3A5F]'
              : 'border-transparent text-[#5C6066] hover:text-[#17191C]'
          }`}
        >
          <Phone className="w-3.5 h-3.5 shrink-0" />
          <span>Keypad IVR</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSimTab === 'speakerphone'}
          data-testid="sim-tab-speakerphone"
          onClick={() => setActiveSimTab('speakerphone')}
          className={`min-h-[42px] px-2 py-2 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer border-b-2 transition-colors ${
            activeSimTab === 'speakerphone'
              ? 'border-[#15803D] bg-[#FFFFFF] text-[#15803D]'
              : 'border-transparent text-[#5C6066] hover:text-[#17191C]'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>Meeting Call</span>
        </button>
      </div>

      {/* TAB 1: WhatsApp Voice & Chat Sandbox */}
      {activeSimTab === 'whatsapp' && (
        <div className="flex-1 flex flex-col min-h-[520px]">
          <div className="px-3.5 py-2 bg-[#EFECE6] border-b border-[#E2DFD7] flex items-center justify-between text-[10px] font-mono-tabular text-[#5C6066]">
            <span>Hook: POST /webhooks/whatsapp</span>
            <span className="text-[#075E54] font-semibold">Live</span>
          </div>

          {/* 1-Tap Quick-Fire Scenarios */}
          <div className="p-2.5 bg-[#F7F6F2] border-b border-[#E2DFD7] grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="sim-btn-buyer-lowball"
              onClick={() => triggerSimQuickScenario('buyer_lowball')}
              className="px-2 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:border-[#1E3A5F] text-[10px] font-semibold text-left text-[#17191C] cursor-pointer"
            >
              Buyer ₹27,000 Inquiry
            </button>
            <button
              type="button"
              data-testid="sim-btn-sunita-shortfall"
              onClick={() => triggerSimQuickScenario('sunita_shortfall')}
              className="px-2 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:border-[#B91C1C] text-[10px] font-semibold text-left text-[#B91C1C] cursor-pointer"
            >
              Sunita -25 Shortfall Voice
            </button>
            <button
              type="button"
              data-testid="sim-btn-kavya-counter"
              onClick={() => triggerSimQuickScenario('kavya_counter')}
              className="px-2 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:border-[#15803D] text-[10px] font-semibold text-left text-[#15803D] cursor-pointer"
            >
              Kavya +8 Counter-Offer
            </button>
            <button
              type="button"
              data-testid="sim-btn-member-dispute"
              onClick={() => triggerSimQuickScenario('member_dispute')}
              className="px-2 py-2 rounded-lg bg-[#FFFFFF] border border-[#E2DFD7] hover:border-[#D97706] text-[10px] font-semibold text-left text-[#B45309] cursor-pointer"
            >
              Member &quot;2 - Sawaal Hai&quot;
            </button>
          </div>

          {/* Interactive Chat Bubbles */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#EFECE6]/55">
            {simChatBubbles.map((bubble) => {
              const isRight = bubble.role === 'leader' || bubble.role === 'buyer';
              return (
                <div
                  key={bubble.id}
                  className={`flex flex-col ${isRight ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-2 border text-xs space-y-1.5 ${
                      bubble.role === 'leader'
                        ? 'bg-[#DCF8C6] border-[#B7E49E] text-[#17191C]'
                        : bubble.role === 'ai'
                        ? 'bg-[#FFFFFF] border-[#E2DFD7] text-[#17191C]'
                        : 'bg-[#FFFFFF] border-[#E2DFD7] text-[#17191C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[10px] font-semibold text-[#075E54]">
                      <span>{bubble.sender}</span>
                      <span className="font-mono-tabular text-[#5C6066]">{bubble.timestamp}</span>
                    </div>
                    <p className="text-[11px] leading-snug">{bubble.text}</p>
                    {bubble.audioText && bubble.audioTranscript && (
                      <InlineAudioPill
                        id={`sim-audio-${bubble.id}`}
                        spokenText={bubble.audioText}
                        transcript={bubble.audioTranscript}
                        duration={bubble.audioDuration ?? '0:08'}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Message Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendSimWhatsappMessage(waInput);
              setWaInput('');
            }}
            className="p-2.5 bg-[#FFFFFF] border-t border-[#E2DFD7] flex items-center gap-2"
          >
            <input
              type="text"
              value={waInput}
              onChange={(e) => setWaInput(e.target.value)}
              placeholder="Send Hinglish WhatsApp test msg…"
              className="flex-1 rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2 text-xs focus:outline-2 focus:outline-[#075E54]"
            />
            <button
              type="submit"
              aria-label="Send simulated WhatsApp message"
              className="min-h-[38px] px-3 rounded-lg bg-[#075E54] hover:bg-[#054A42] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: Feature-Phone Keypad IVR (1 / 2 / 3) */}
      {activeSimTab === 'ivr' && (
        <div className="p-4 space-y-4">
          <div className="px-3 py-1.5 rounded-lg bg-[#EFECE6] text-[10px] font-mono-tabular text-[#5C6066] flex items-center justify-between">
            <span>Hook: POST /webhooks/ivr-dtmf</span>
            <span className="text-[#1E3A5F] font-semibold">₹1,200 Keypad Phone</span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ivr-member-select"
              className="block text-xs font-semibold text-[#17191C]"
            >
              Select SHG Member Phone
            </label>
            <select
              id="ivr-member-select"
              data-testid="sim-ivr-member-select"
              value={selectedIvrMember}
              onChange={(e) => setSelectedIvrMember(e.target.value)}
              className="w-full rounded-lg border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2 text-xs font-semibold text-[#17191C]"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.phone}) — Status: {m.voteStatus}
                </option>
              ))}
            </select>
          </div>

          {/* Feature Phone Bezel */}
          <div className="mx-auto max-w-[270px] rounded-2xl bg-[#1E2430] p-4 text-white space-y-3 border border-[#333C4D]">
            <div className="rounded-lg bg-[#D9EAD3] text-[#111827] p-2.5 text-[11px] font-mono-tabular space-y-1">
              <div className="font-bold flex items-center justify-between">
                <span>SAKHIFLOW IVR</span>
                <span>CALL ACTIVE</span>
              </div>
              <div className="text-[10px] leading-snug">
                1 = Approve Payout · 2 = Sawaal Hai (Dispute) · 3 = Hear Earnings
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { digit: '1' as const, sub: 'Approve', tone: 'bg-[#15803D] hover:bg-[#166534]' },
                { digit: '2' as const, sub: 'Sawaal Hai', tone: 'bg-[#B91C1C] hover:bg-[#991B1B]' },
                { digit: '3' as const, sub: 'Hear ₹', tone: 'bg-[#1E3A5F] hover:bg-[#152B47]' },
              ].map((key) => (
                <button
                  key={key.digit}
                  type="button"
                  data-testid={`sim-ivr-key-${key.digit}`}
                  onClick={() => triggerIvrDtmf(selectedIvrMember, key.digit)}
                  className={`min-h-[54px] rounded-xl text-white flex flex-col items-center justify-center cursor-pointer transition-colors ${key.tone}`}
                >
                  <span className="font-mono-tabular text-base font-bold leading-none">
                    {key.digit}
                  </span>
                  <span className="text-[9px] font-medium mt-1 opacity-95">{key.sub}</span>
                </button>
              ))}
              {['4', '5', '6', '7', '8', '9', '*', '0', '#'].map((d) => (
                <div
                  key={d}
                  aria-hidden="true"
                  className="h-10 rounded-lg bg-white/10 text-white/70 font-mono-tabular text-sm font-semibold flex items-center justify-center"
                >
                  {d}
                </div>
              ))}
            </div>
          </div>

          {lastIvrAudioFeedback && (
            <div
              data-testid="sim-ivr-feedback"
              className="rounded-lg bg-[#F7F6F2] border border-[#E2DFD7] p-2.5 flex items-center gap-2 text-[11px] font-medium text-[#17191C]"
            >
              <Volume2 className="w-4 h-4 text-[#1E3A5F] shrink-0" />
              <span>{lastIvrAudioFeedback}</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Weekly SHG Meeting Speakerphone Roll-Call */}
      {activeSimTab === 'speakerphone' && (
        <div className="p-4 space-y-4">
          <div className="px-3 py-1.5 rounded-lg bg-[#EFECE6] text-[10px] font-mono-tabular text-[#5C6066] flex items-center justify-between">
            <span>Hook: POST /api/speakerphone/consent</span>
            <span className="text-[#15803D] font-semibold">Shared Device</span>
          </div>

          <p className="text-xs text-[#5C6066] leading-relaxed">
            For members without personal smartphones or those in the weekly SHG baithak, mark
            present women below and capture verbal group quorum consent together.
          </p>

          <div className="space-y-2">
            {members.map((m) => {
              const checked = presentIds.includes(m.id);
              return (
                <label
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2.5 cursor-pointer hover:border-[#1E3A5F]/40"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePresent(m.id)}
                      className="w-4 h-4 accent-[#15803D]"
                    />
                    <span className="text-xs font-bold text-[#17191C]">{m.name}</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono-tabular font-semibold ${
                      m.voteStatus === 'APPROVED'
                        ? 'text-[#15803D]'
                        : m.voteStatus === 'DISPUTE'
                        ? 'text-[#B91C1C]'
                        : 'text-[#5C6066]'
                    }`}
                  >
                    {m.voteStatus}
                  </span>
                </label>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="sim-speakerphone-quorum-btn"
            disabled={presentIds.length === 0}
            onClick={() => recordSpeakerphoneQuorum(presentIds)}
            className="w-full min-h-[46px] rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:bg-[#EFECE6] disabled:text-[#5C6066] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <CheckSquare className="w-4 h-4" />
            <span>
              Record Verbal Group Quorum Consent ({presentIds.length}/5 Present)
            </span>
          </button>
        </div>
      )}
    </aside>
  );
};
