// ---------------------------------------------------------
// Exercise Media Registry — 100% Native Clips + Pacer Fallback
// Supports local `/assets/exercises/<slug>.mp4` (.webm/.mov) or CDN clips
// indexed into `uploadedVideos.generated.json` with automatic fallback to
// the built-in Interactive Breathing / Kegel Pacer (zero third-party embeds).
// ---------------------------------------------------------
import uploadedVideos from "./uploadedVideos.generated.json";

export function toExerciseSlug(exerciseName: string): string {
  return exerciseName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isKegelExerciseName(exerciseName: string): boolean {
  const lower = exerciseName.toLowerCase();
  return lower.includes("kegel") || lower.includes("pelvic floor");
}

export function isBreathFocusedExerciseName(exerciseName: string): boolean {
  const lower = exerciseName.toLowerCase();
  return (
    isKegelExerciseName(lower) ||
    lower.includes("deep breathing") ||
    lower.includes("catch your breath") ||
    lower.includes("breath")
  );
}

export interface ExerciseMedia {
  slug: string;
  mp4Url: string | null;
  posterUrl: string | null;
  isKegel: boolean;
  isBreathOrPelvic: boolean;
}

export function getExerciseMedia(
  exerciseName: string,
  explicitPosterUrl?: string
): ExerciseMedia {
  const slug = toExerciseSlug(exerciseName);
  const uploadedMap = uploadedVideos as Record<string, string>;
  const cdnBase = (process.env.NEXT_PUBLIC_EXERCISE_MEDIA_BASE_URL || "").replace(/\/$/, "");
  const mp4Url =
    uploadedMap[slug] || (cdnBase ? `${cdnBase}/${slug}.mp4` : null);
  const posterUrl =
    explicitPosterUrl ||
    uploadedMap[`poster:${slug}`] ||
    (cdnBase ? `${cdnBase}/${slug}.jpg` : null);

  return {
    slug,
    mp4Url,
    posterUrl,
    isKegel: isKegelExerciseName(exerciseName),
    isBreathOrPelvic: isBreathFocusedExerciseName(exerciseName),
  };
}
