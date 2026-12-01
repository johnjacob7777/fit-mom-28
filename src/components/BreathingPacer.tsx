"use client";
// =============================================================
// BREATHING & KEGEL PACER — Interactive visual circular orb in
// soft blush & deep plum. Supports:
// - "breath": 4s Inhale / 6s Calm Pelvic-Floor Exhale
// - "kegel": 5s "Exhale & Lift (Hold)" / 5s "Inhale & Fully Relax"
//   with live rep counter synced to player seconds (10 reps = 01:40)
// =============================================================
import { useState, useEffect, useRef } from "react";
import { Wind, Heart, Play, Pause, RotateCcw, Mic, MicOff } from "lucide-react";
import { speakVoiceCoaching, stopVoiceCoaching } from "@/lib/voiceCoach";

interface BreathingPacerProps {
  /** If passed, syncs Play/Pause automatically with parent player */
  controlledActive?: boolean;
  /** Remaining step seconds from parent timer for locked countdown/rep sync */
  controlledSecondsLeft?: number;
  /** Total duration (seconds) of the current step (e.g. 100 for 10 Kegel reps) */
  totalSeconds?: number;
  /** "breath" (4s inhale / 6s exhale) or "kegel" (5s hold / 5s relax x 10 reps) */
  mode?: "breath" | "kegel";
  /** Optional movement breathing cue displayed when standing in for missing demo clip */
  cueOverride?: string;
  compact?: boolean;
}

export default function BreathingPacer({
  controlledActive,
  controlledSecondsLeft,
  totalSeconds,
  mode = "breath",
  cueOverride,
  compact = false,
}: BreathingPacerProps) {
  const isControlled = typeof controlledActive === "boolean";
  const hasExternalClock =
    typeof controlledSecondsLeft === "number" &&
    typeof totalSeconds === "number" &&
    totalSeconds > 0;

  const [localActive, setLocalActive] = useState<boolean>(false);
  const [standaloneVoice, setStandaloneVoice] = useState<boolean>(true);
  const active = isControlled ? controlledActive : localActive;

  const cycleTotalSeconds =
    mode === "kegel" ? totalSeconds || 100 : totalSeconds || 10;
  const [localTick, setLocalTick] = useState<number>(0);
  const lastSpokenPhaseRef = useRef<string>("");

  useEffect(() => {
    if (!active || hasExternalClock) return;
    const id = setInterval(() => {
      setLocalTick((prev) => (prev + 1) % cycleTotalSeconds);
    }, 1000);
    return () => clearInterval(id);
  }, [active, hasExternalClock, cycleTotalSeconds]);

  // Voice cue for standalone pacer (e.g., Rest Day breathing reset)
  useEffect(() => {
    if (isControlled || !localActive || !standaloneVoice) {
      if (!isControlled && !localActive) {
        stopVoiceCoaching();
        lastSpokenPhaseRef.current = "";
      }
      return;
    }
    const phaseKey =
      mode === "kegel"
        ? `${Math.floor(localTick / 10)}:${localTick % 10 < 5 ? "hold" : "relax"}`
        : localTick % 10 < 4
        ? "inhale"
        : "exhale";

    if (lastSpokenPhaseRef.current === phaseKey) return;
    lastSpokenPhaseRef.current = phaseKey;

    if (mode === "kegel") {
      if (localTick % 10 === 0) {
        speakVoiceCoaching(`Rep ${Math.floor(localTick / 10) + 1}. Exhale and lift, hold.`);
      } else if (localTick % 10 === 5) {
        speakVoiceCoaching("Inhale and fully relax.");
      }
    } else if (localTick % 10 === 0) {
      speakVoiceCoaching("Inhale slowly through your nose.");
    } else if (localTick % 10 === 4) {
      speakVoiceCoaching("Long soft exhale and relax.");
    }
  }, [isControlled, localActive, standaloneVoice, localTick, mode]);

  const elapsed = hasExternalClock
    ? Math.max(0, Math.min(cycleTotalSeconds - 1, cycleTotalSeconds - (controlledSecondsLeft || 0)))
    : localTick;

  if (mode === "kegel") {
    const totalReps = Math.max(1, Math.round(cycleTotalSeconds / 10));
    const repNumber = Math.min(totalReps, Math.floor(elapsed / 10) + 1);
    const phaseSec = elapsed % 10;
    const isHold = phaseSec < 5;
    const phaseCountdown = isHold ? 5 - phaseSec : 10 - phaseSec;

    return (
      <div
        className={`bg-gradient-to-br from-blush-50/90 via-cream-50 to-peach-50/70 border border-blush-200 rounded-2xl text-center space-y-3 ${
          compact ? "p-3.5" : "p-5"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-plum flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-plum fill-blush-300" /> Interactive Kegel Pacer
          </span>
          <div className="flex items-center gap-2">
            <span className="bg-plum text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              Rep {repNumber} of {totalReps}
            </span>
            {!isControlled && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = !standaloneVoice;
                    setStandaloneVoice(next);
                    if (!next) stopVoiceCoaching();
                    else speakVoiceCoaching("Voice guidance on.", { immediate: true });
                  }}
                  className={`p-1.5 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 ${
                    standaloneVoice
                      ? "bg-peach-100 border-plum/30 text-plum"
                      : "bg-white border-blush-200 text-plum/60"
                  }`}
                  title={standaloneVoice ? "Mute pacer voice" : "Enable pacer voice"}
                >
                  {standaloneVoice ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !localActive;
                    setLocalActive(next);
                    if (next && standaloneVoice) {
                      lastSpokenPhaseRef.current = "0:hold";
                      speakVoiceCoaching("Starting Kegel pacer. Exhale and lift gently.", { immediate: true });
                    } else {
                      stopVoiceCoaching();
                    }
                  }}
                  className="inline-flex items-center gap-1 bg-plum text-white px-3 py-1 rounded-lg font-semibold hover:bg-plum-500 transition-colors"
                >
                  {localActive ? (
                    <>
                      <Pause className="w-3 h-3" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3" /> Start
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalActive(false);
                    setLocalTick(0);
                  }}
                  className="p-1.5 rounded-lg bg-white border border-blush-200 text-plum/70 hover:text-plum"
                  title="Reset Kegel pacer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-1">
          {/* Animated Circular Pacer in Soft Blush & Deep Plum */}
          <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
            <div
              className={`w-24 h-24 rounded-full border-2 flex items-center justify-center transition-all duration-1000 ease-in-out ${
                active
                  ? isHold
                    ? "scale-75 bg-plum/90 border-plum shadow-soft-md"
                    : "scale-105 bg-blush-200/85 border-blush-400 shadow-xs"
                  : "scale-95 bg-blush-100/80 border-blush-300"
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-white/95 shadow-xs flex flex-col items-center justify-center">
                <span className="font-heading font-extrabold text-lg text-plum leading-none">
                  {active ? `${phaseCountdown}s` : "5–5"}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-plum/70 mt-0.5">
                  {active ? (isHold ? "Hold" : "Relax") : "Ready"}
                </span>
              </div>
            </div>
          </div>

          <div className="text-left max-w-xs space-y-1">
            <p className="font-heading font-bold text-base text-plum">
              {!active
                ? "10 Gentle Pelvic Floor Reps (01:40)"
                : isHold
                ? "Exhale & Lift (Hold)"
                : "Inhale & Fully Relax"}
            </p>
            <p className="text-xs text-plum/80 leading-relaxed">
              {!active
                ? "5s Exhale & Lift followed by a full 5s Inhale & Relax rebuilds deep pelvic support without strain."
                : isHold
                ? "Draw your pelvic floor gently upward & inward while exhaling softly — keep shoulders and jaw loose."
                : "Completely let go and feel your belly and pelvic floor soften open before the next lift."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Standard 4-6 Calm Breath Pacer (soft blush & deep plum theme)
  const tick = elapsed % 10;
  const isInhale = tick < 4;
  const countdown = isInhale ? 4 - tick : 10 - tick;

  return (
    <div
      className={`bg-gradient-to-br from-blush-50/75 via-cream-50 to-peach-50/70 border border-blush-200/80 rounded-2xl text-center space-y-3 ${
        compact ? "p-3.5" : "p-5"
      }`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold uppercase tracking-wider text-plum flex items-center gap-1.5">
          <Wind className="w-3.5 h-3.5 text-plum" /> 4–6 Calm Breath Pacer
        </span>
        {!isControlled && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !standaloneVoice;
                setStandaloneVoice(next);
                if (!next) stopVoiceCoaching();
                else speakVoiceCoaching("Breath voice guidance on.", { immediate: true });
              }}
              className={`p-1.5 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 ${
                standaloneVoice
                  ? "bg-peach-100 border-plum/30 text-plum"
                  : "bg-white border-blush-200 text-plum/60"
              }`}
              title={standaloneVoice ? "Mute breath voice" : "Enable breath voice"}
            >
              {standaloneVoice ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !localActive;
                setLocalActive(next);
                if (next && standaloneVoice) {
                  lastSpokenPhaseRef.current = "inhale";
                  speakVoiceCoaching("Inhale slowly through your nose.", { immediate: true });
                } else {
                  stopVoiceCoaching();
                }
              }}
              className="inline-flex items-center gap-1 bg-plum text-white px-3 py-1 rounded-lg font-semibold hover:bg-plum-500 transition-colors"
            >
              {localActive ? (
                <>
                  <Pause className="w-3 h-3" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" /> Start Pacer
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setLocalActive(false);
                setLocalTick(0);
              }}
              className="p-1.5 rounded-lg bg-white border border-blush-200 text-plum/70 hover:text-plum"
              title="Reset breath cycle"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-1">
        {/* Expanding / Contracting Calm Orb in Soft Blush & Deep Plum */}
        <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
          <div
            className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-transform duration-1000 ease-in-out ${
              active
                ? isInhale
                  ? "scale-110 bg-blush-200/90 border-blush-400"
                  : "scale-75 bg-plum/85 border-plum"
                : "scale-95 bg-blush-100/80 border-blush-200"
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-white shadow-xs flex items-center justify-center font-heading font-extrabold text-lg text-plum">
              {active ? `${countdown}s` : "4–6"}
            </div>
          </div>
        </div>

        <div className="text-left max-w-xs space-y-1">
          <p className="font-heading font-bold text-base text-plum">
            {!active
              ? "Guided Breath & Tempo Pacer"
              : isInhale
              ? "Inhale Slowly Through Nose (4s)"
              : "Long Soft Exhale & Relax (6s)"}
          </p>
          <p className="text-xs text-plum/80 leading-relaxed">
            {cueOverride
              ? cueOverride
              : !active
              ? "4s gentle nose inhale followed by a 6s exhale lowers cortisol and gently supports your pelvic floor."
              : isInhale
              ? "Feel your lower ribs expand gently 360° while your belly softens."
              : "Breathe out calmly and lightly draw lower belly upward like blowing out a warm candle."}
          </p>
        </div>
      </div>
    </div>
  );
}
