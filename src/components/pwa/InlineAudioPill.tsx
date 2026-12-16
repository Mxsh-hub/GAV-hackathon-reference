import React from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { useSakhiFlowPwa } from '../../context/SakhiFlowPwaContext';

interface InlineAudioPillProps {
  id: string;
  spokenText: string;
  transcript: string;
  duration: string;
  lang?: string;
  tone?: 'default' | 'warn' | 'dark';
}

export const InlineAudioPill: React.FC<InlineAudioPillProps> = ({
  id,
  spokenText,
  transcript,
  duration,
  lang = 'hi-IN',
  tone = 'default',
}) => {
  const { playingAudioId, toggleInlineAudio } = useSakhiFlowPwa();
  const isPlaying = playingAudioId === id;

  const containerClass =
    tone === 'warn'
      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
      : tone === 'dark'
      ? 'bg-white/10 border-white/20 text-white'
      : 'bg-[#F7F6F2] border-[#E2DFD7] text-[#17191C]';

  const buttonClass =
    tone === 'warn'
      ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
      : tone === 'dark'
      ? 'bg-white text-[#111827] hover:bg-[#EFECE6]'
      : 'bg-[#1E3A5F] text-white hover:bg-[#152B47]';

  return (
    <div className={`rounded-lg border p-2.5 space-y-1.5 ${containerClass}`}>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => toggleInlineAudio(id, spokenText, lang)}
          aria-label={isPlaying ? 'Pause Hindi voice note' : 'Play Hindi voice note'}
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${buttonClass}`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 truncate">
              <Volume2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
              <span>{isPlaying ? 'Playing Voice Audio…' : 'Hindi / Hinglish Voice Note'}</span>
            </span>
            <span className="font-mono-tabular shrink-0 opacity-80">{duration}</span>
          </div>

          <div
            aria-hidden="true"
            className="mt-1.5 flex items-center gap-[3px] h-2.5 overflow-hidden opacity-70"
          >
            {[45, 80, 60, 95, 50, 85, 70, 40, 90, 65, 55, 78, 48, 86, 62, 74].map((h, i) => (
              <span
                key={i}
                style={{ height: `${h}%` }}
                className={`w-1 rounded-xs transition-colors ${
                  isPlaying ? 'bg-[#075E54]' : 'bg-current opacity-40'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <p
        className={`text-[11px] leading-snug ${
          tone === 'dark' ? 'text-white/85' : 'text-[#5C6066]'
        }`}
      >
        “{transcript}”
      </p>
    </div>
  );
};
