"use client";
// =============================================================
// EXERCISE DEMO DISPLAY — Renders:
// 1. Uploaded local/CDN MP4 clip (`/assets/exercises/<slug>.mp4`) if present
// 2. For Kegel / Breath steps: Interactive Kegel/Breath Pacer + optional YouTube toggle
// 3. Verified embedded YouTube form tutorial for every movement example
// 4. Built-in Interactive Breathing Pacer fallback if no video URL exists
// =============================================================
import { useMemo, useState, useEffect, useRef } from "react";
import { getExerciseMedia } from "@/lib/exerciseMedia";
import BreathingPacer from "@/components/BreathingPacer";
import { ExternalLink, Video } from "lucide-react";

interface ExerciseDemoDisplayProps {
  exerciseName: string;
  isPlaying?: boolean;
  compact?: boolean;
  posterUrl?: string;
  secondsLeft?: number;
  totalSeconds?: number;
  breathingCue?: string;
}

function YouTubeVideoFrame({
  embedUrl,
  watchUrl,
  searchUrl,
  exerciseName,
}: {
  embedUrl: string;
  watchUrl: string | null;
  searchUrl: string;
  exerciseName: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-plum/75">
          <Video className="w-3.5 h-3.5 text-plum" /> Video Form Demonstration
        </span>
        <a
          href={watchUrl || searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-plum/65 hover:text-plum transition-colors"
        >
          Open on YouTube <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <div className="rounded-2xl overflow-hidden border border-peach-200 bg-black aspect-video shadow-xs">
        <iframe
          key={embedUrl}
          src={embedUrl}
          title={`${exerciseName} form tutorial`}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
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
  const [showBreathYouTube, setShowBreathYouTube] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setVideoFailed(false);
    setShowBreathYouTube(false);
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

  // Priority 1: Uploaded local/CDN MP4 clip (for movement steps when provided)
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

  // Priority 2: Breath / Kegel exercises keep Interactive Pacer + YouTube Video Guide toggle
  if (media.isBreathOrPelvic) {
    return (
      <div className="space-y-2">
        {showBreathYouTube && media.youtubeEmbedUrl ? (
          <YouTubeVideoFrame
            embedUrl={media.youtubeEmbedUrl}
            watchUrl={media.youtubeWatchUrl}
            searchUrl={media.youtubeSearchUrl}
            exerciseName={exerciseName}
          />
        ) : (
          <BreathingPacer
            mode={media.isKegel ? "kegel" : "breath"}
            controlledActive={isPlaying}
            controlledSecondsLeft={secondsLeft}
            totalSeconds={totalSeconds}
            compact={compact}
          />
        )}

        {media.youtubeEmbedUrl && (
          <div className="flex justify-end px-1">
            <button
              type="button"
              onClick={() => setShowBreathYouTube(!showBreathYouTube)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-plum/75 hover:text-plum underline"
            >
              <Video className="w-3 h-3" />
              {showBreathYouTube
                ? `Switch back to Interactive ${media.isKegel ? "Kegel" : "Breathing"} Pacer`
                : "Watch YouTube Video Example Instead"}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Priority 3: Embedded YouTube Video Form Demonstration for all movement examples
  if (media.youtubeEmbedUrl) {
    return (
      <YouTubeVideoFrame
        embedUrl={media.youtubeEmbedUrl}
        watchUrl={media.youtubeWatchUrl}
        searchUrl={media.youtubeSearchUrl}
        exerciseName={exerciseName}
      />
    );
  }

  // Fallback for breathing/water pauses without a video URL
  return (
    <BreathingPacer
      mode={media.isKegel ? "kegel" : "breath"}
      controlledActive={isPlaying}
      controlledSecondsLeft={secondsLeft}
      totalSeconds={totalSeconds}
      cueOverride={breathingCue}
      compact={compact}
    />
  );
}
