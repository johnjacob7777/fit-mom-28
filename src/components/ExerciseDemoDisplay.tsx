"use client";
// =============================================================
// EXERCISE DEMO DISPLAY — 100% Native Media + Pacer Fallback
// 1. Plays local/CDN looping clip (`/assets/exercises/<slug>.mp4`)
//    with `<video autoPlay loop muted playsInline poster={...}>`
// 2. If clip is missing/unavailable OR exercise is breath/pelvic-floor
//    focused, renders the Interactive Breathing / Kegel Pacer.
// =============================================================
import { useMemo, useState, useEffect, useRef } from "react";
import { getExerciseMedia } from "@/lib/exerciseMedia";
import BreathingPacer from "@/components/BreathingPacer";

interface ExerciseDemoDisplayProps {
  exerciseName: string;
  isPlaying?: boolean;
  compact?: boolean;
  posterUrl?: string;
  secondsLeft?: number;
  totalSeconds?: number;
  breathingCue?: string;
}

export default function ExerciseDemoDisplay({
  exerciseName,
  isPlaying = true,
  compact = false,
  posterUrl,
  secondsLeft,
  totalSeconds,
  breathingCue,
}: ExerciseDemoDisplayProps) {
  const media = useMemo(
    () => getExerciseMedia(exerciseName, posterUrl),
    [exerciseName, posterUrl]
  );
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoFailed(false);
  }, [media.slug, media.mp4Url]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, media.mp4Url]);

  // Priority 1: Native looping MP4/WebM demo clip (for movement steps when available)
  if (!media.isBreathOrPelvic && media.mp4Url && !videoFailed) {
    return (
      <div className="rounded-2xl overflow-hidden border border-peach-200 bg-cream-50 shadow-xs">
        <video
          ref={videoRef}
          key={media.mp4Url}
          src={media.mp4Url}
          poster={media.posterUrl || undefined}
          autoPlay={isPlaying}
          loop
          muted
          playsInline
          onError={() => setVideoFailed(true)}
          className={`w-full object-cover ${compact ? "max-h-48" : "max-h-64"}`}
        />
      </div>
    );
  }

  // Fallback: Interactive Kegel (5s hold / 5s relax) or 4-6 Breathing Pacer (zero blank boxes)
  return (
    <BreathingPacer
      mode={media.isKegel ? "kegel" : "breath"}
      controlledActive={isPlaying}
      controlledSecondsLeft={secondsLeft}
      totalSeconds={totalSeconds}
      cueOverride={media.isBreathOrPelvic ? undefined : breathingCue}
      compact={compact}
    />
  );
}
