// =============================================================
// VOICE COACH — Reliable cross-browser Web Speech API helper
// Handles Chrome/Edge gesture unlock, safe cancel-then-speak
// scheduling, GC utterance retention, and natural voice pickup.
// =============================================================

let activeUtteranceRef: SpeechSynthesisUtterance | null = null;
let pendingSpeakTimer: ReturnType<typeof setTimeout> | null = null;

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredKeywords = [
    "natural",
    "aria",
    "jenny",
    "samantha",
    "karen",
    "zira",
    "google us english",
    "google uk english female",
  ];
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  for (const kw of preferredKeywords) {
    const match = enVoices.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return enVoices.find((v) => v.default) || enVoices[0] || voices[0] || null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopVoiceCoaching(): void {
  if (pendingSpeakTimer) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  activeUtteranceRef = null;
  if (!isSpeechSupported()) return;
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore cleanup errors cleanly
  }
}

export function speakVoiceCoaching(
  text: string,
  options: { interrupt?: boolean; rate?: number; pitch?: number; immediate?: boolean } = {}
): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  const { interrupt = true, rate = 0.94, pitch = 1.02, immediate = false } = options;

  try {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }

    const doSpeak = () => {
      const utter = new SpeechSynthesisUtterance(text);
      const voice = pickBestEnglishVoice();
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || "en-US";
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 1;
      activeUtteranceRef = utter;
      utter.onend = () => {
        if (activeUtteranceRef === utter) activeUtteranceRef = null;
      };
      utter.onerror = () => {
        if (activeUtteranceRef === utter) activeUtteranceRef = null;
      };
      synth.speak(utter);
    };

    if (pendingSpeakTimer) {
      clearTimeout(pendingSpeakTimer);
      pendingSpeakTimer = null;
    }

    const isBusy = synth.speaking || synth.pending;
    if (interrupt && isBusy) {
      synth.cancel();
      if (immediate) {
        doSpeak();
      } else {
        // Brief yield prevents Windows Chromium from dropping utterances right after cancel()
        pendingSpeakTimer = setTimeout(() => {
          pendingSpeakTimer = null;
          doSpeak();
        }, 35);
      }
    } else {
      doSpeak();
    }
    return true;
  } catch {
    return false;
  }
}
