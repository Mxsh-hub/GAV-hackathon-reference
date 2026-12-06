export interface SpeechPlaybackHandle {
  stop: () => void;
}

export function playArtisanSpeech(
  text: string,
  lang: string,
  onEnd?: () => void
): SpeechPlaybackHandle {
  let stopped = false;
  let fallbackTimer: ReturnType<typeof globalThis.setTimeout> | null = null;

  const finish = () => {
    if (!stopped) {
      stopped = true;
      if (onEnd) onEnd();
    }
  };

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 0.94;
      utterance.pitch = 0.96;

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = lang.split('-')[0];
      const matchedVoice =
        voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));

      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);

      // Safety fallback in headless/sandbox environments where speechSynthesis may not fire onend
      const estimatedMs = Math.min(9000, Math.max(3800, text.length * 52));
      fallbackTimer = globalThis.setTimeout(finish, estimatedMs);
    } catch {
      fallbackTimer = globalThis.setTimeout(finish, 4800);
    }
  } else {
    fallbackTimer = globalThis.setTimeout(finish, 4800);
  }

  return {
    stop: () => {
      stopped = true;
      if (fallbackTimer !== null) {
        globalThis.clearTimeout(fallbackTimer);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    },
  };
}
