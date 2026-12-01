"use client";
// =============================================================
// PROGRESS & WINS TAB — Non-scale victories, Weekly Body Check-In,
// branded Week 1 vs Current summary card (PNG download + WhatsApp copy),
// 28-day Plan consistency grid (Day 1..Day 28), and optional weight chart.
// =============================================================
import { useState, useMemo, useEffect } from "react";
import { MoodWinEntry, WeeklyBodyCheckIn } from "@/context/AuthContext";
import {
  Award,
  Sparkles,
  Scale,
  Smile,
  CheckCircle2,
  Heart,
  Calendar,
  Flame,
  Copy,
  Check,
  Download,
  Activity,
} from "lucide-react";

interface ProgressAndWinsTabProps {
  today: string;
  currentPlanDay?: number;
  planDaysCompleted?: Record<string, boolean>;
  displayName?: string;
  workoutsCompleted: Record<string, boolean>;
  waterIntake: Record<string, number>;
  waterGoal?: number;
  weightLog: Record<string, number>;
  moodWins: Record<string, MoodWinEntry>;
  weeklyCheckIns?: Record<string, WeeklyBodyCheckIn>;
  onSaveMoodWin: (mood: string, note: string) => Promise<void>;
  onSaveWeight: (weight: number) => Promise<void>;
  onSaveWeeklyCheckIn?: (checkIn: WeeklyBodyCheckIn) => Promise<void>;
}

const MOOD_OPTIONS = [
  { id: "Energized", label: "⚡ More Energy" },
  { id: "Calmer", label: "🌿 Calmer Mind" },
  { id: "Lighter", label: "🌸 Less Stiff / Sore" },
  { id: "Proud", label: "💛 Proud I Showed Up" },
];

function toYMD(d: Date): string {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

/** Formats YYYY-MM-DD safely in local calendar without UTC timezone shift */
function formatLocalYMD(ymd: string): string {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return ymd;
  const local = new Date(parts[0], parts[1] - 1, parts[2]);
  return local.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export default function ProgressAndWinsTab({
  today,
  currentPlanDay = 1,
  planDaysCompleted = {},
  displayName = "Mama",
  workoutsCompleted,
  waterIntake,
  waterGoal = 8,
  weightLog,
  moodWins,
  weeklyCheckIns = {},
  onSaveMoodWin,
  onSaveWeight,
  onSaveWeeklyCheckIn,
}: ProgressAndWinsTabProps) {
  const todayWin = moodWins[today];
  const [selectedMood, setSelectedMood] = useState<string>(todayWin?.mood || "");
  const [noteInput, setNoteInput] = useState<string>(todayWin?.note || "");
  const [savedMoodMsg, setSavedMoodMsg] = useState<boolean>(false);
  const [weightInput, setWeightInput] = useState<string>("");
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [showShareCard, setShowShareCard] = useState<boolean>(false);
  const [savedWeeklyNotice, setSavedWeeklyNotice] = useState<boolean>(false);

  const currentWeek = Math.min(4, Math.max(1, Math.ceil(currentPlanDay / 7)));
  const activeWeekCheckIn = weeklyCheckIns[`week_${currentWeek}`];

  const [stiffnessScore, setStiffnessScore] = useState<number>(
    activeWeekCheckIn?.stiffness || 3
  );
  const [energyScore, setEnergyScore] = useState<number>(
    activeWeekCheckIn?.energy || 3
  );
  const [moodScore, setMoodScore] = useState<number>(activeWeekCheckIn?.mood || 3);

  useEffect(() => {
    setStiffnessScore(activeWeekCheckIn?.stiffness || 3);
    setEnergyScore(activeWeekCheckIn?.energy || 3);
    setMoodScore(activeWeekCheckIn?.mood || 3);
  }, [
    currentWeek,
    activeWeekCheckIn?.stiffness,
    activeWeekCheckIn?.energy,
    activeWeekCheckIn?.mood,
  ]);

  useEffect(() => {
    if (todayWin?.mood) setSelectedMood(todayWin.mood);
    if (todayWin?.note !== undefined) setNoteInput(todayWin.note);
  }, [todayWin?.mood, todayWin?.note]);

  const totalWorkoutsDone = useMemo(() => {
    const byPlan = Object.values(planDaysCompleted).filter(Boolean).length;
    const byDates = Object.values(workoutsCompleted).filter(Boolean).length;
    return Math.max(byPlan, byDates);
  }, [planDaysCompleted, workoutsCompleted]);

  const hydratedDays = useMemo(
    () =>
      Object.values(waterIntake).filter((g) => g >= Math.max(6, waterGoal - 2))
        .length,
    [waterIntake, waterGoal]
  );

  // Current streak (allowing today not yet marked if yesterday was done) & longest streak
  const { currentStreak, bestStreak } = useMemo(() => {
    const doneSet = new Set(
      Object.entries(workoutsCompleted)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k)
    );

    let cur = 0;
    const probe = new Date();
    if (!doneSet.has(toYMD(probe))) {
      probe.setDate(probe.getDate() - 1);
    }
    while (doneSet.has(toYMD(probe))) {
      cur++;
      probe.setDate(probe.getDate() - 1);
    }

    const sorted = Array.from(doneSet).sort();
    let best = 0;
    let run = 0;
    let prevTime: number | null = null;
    for (const dateStr of sorted) {
      const [y, m, d] = dateStr.split("-").map(Number);
      const time = new Date(y, m - 1, d).getTime();
      if (prevTime !== null && Math.round((time - prevTime) / 86400000) === 1) {
        run++;
      } else {
        run = 1;
      }
      if (run > best) best = run;
      prevTime = time;
    }

    return { currentStreak: cur, bestStreak: best };
  }, [workoutsCompleted]);

  // Day 1..Day 28 Plan Consistency Tiles (aligning directly with "Day X of 28" header)
  const plan28Tiles = useMemo(() => {
    const hasExplicitPlanKeys = Object.keys(planDaysCompleted).length > 0;
    const completedDateCount = Object.values(workoutsCompleted).filter(Boolean).length;
    return Array.from({ length: 28 }, (_, idx) => {
      const dayNumber = idx + 1;
      const done = hasExplicitPlanKeys
        ? Boolean(planDaysCompleted[`day_${dayNumber}`])
        : dayNumber <= completedDateCount;
      return {
        dayNumber,
        done,
        isCurrentDay: dayNumber === currentPlanDay,
      };
    });
  }, [planDaysCompleted, workoutsCompleted, currentPlanDay]);

  // Week 1 vs Current Comparison Metrics
  const comparisonStats = useMemo(() => {
    const sortedDates = Object.entries(workoutsCompleted)
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k)
      .sort();

    const week1PlanCount = Array.from({ length: 7 }, (_, i) =>
      Boolean(planDaysCompleted[`day_${i + 1}`])
    ).filter(Boolean).length;
    const week1Sessions =
      week1PlanCount > 0 ? week1PlanCount : Math.min(7, sortedDates.length);

    const sortedWater = Object.entries(waterIntake)
      .filter(([, g]) => g >= Math.max(6, waterGoal - 2))
      .sort(([a], [b]) => a.localeCompare(b));
    const week1Hydrated = Math.min(7, sortedWater.length);

    const totalNonScaleWins = Object.keys(moodWins).length;
    const week1Wins = Math.min(7, totalNonScaleWins);

    const week1CheckIn =
      weeklyCheckIns.week_1 ||
      Object.values(weeklyCheckIns).sort((a, b) => a.week - b.week)[0];
    const latestCheckIn =
      Object.values(weeklyCheckIns).sort((a, b) => b.week - a.week)[0] ||
      week1CheckIn;

    const stiffnessTrend =
      week1CheckIn && latestCheckIn
        ? `${week1CheckIn.stiffness}/5 → ${latestCheckIn.stiffness}/5`
        : "Not logged yet";
    const energyTrend =
      week1CheckIn && latestCheckIn
        ? `${week1CheckIn.energy}/5 → ${latestCheckIn.energy}/5`
        : "Not logged yet";

    return {
      week1Sessions,
      currentSessions: totalWorkoutsDone,
      week1Hydrated,
      currentHydrated: hydratedDays,
      week1Wins,
      currentWins: totalNonScaleWins,
      stiffnessTrend,
      energyTrend,
      latestMoodScore: latestCheckIn ? `${latestCheckIn.mood}/5` : "—",
    };
  }, [
    workoutsCompleted,
    planDaysCompleted,
    waterIntake,
    waterGoal,
    moodWins,
    weeklyCheckIns,
    totalWorkoutsDone,
    hydratedDays,
  ]);

  // Weight entries sorted chronologically for trend sparkline
  const sortedWeights = useMemo(() => {
    return Object.entries(weightLog)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10);
  }, [weightLog]);

  const handleMoodSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMood) return;
    await onSaveMoodWin(selectedMood, noteInput.trim());
    setSavedMoodMsg(true);
    setTimeout(() => setSavedMoodMsg(false), 2500);
  };

  const handleWeightSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightInput) return;
    const val = parseFloat(weightInput);
    if (isNaN(val)) return;
    await onSaveWeight(val);
    setWeightInput("");
  };

  const handleQuickBodyRate = async (
    field: "stiffness" | "energy" | "mood",
    value: number
  ) => {
    const nextStiffness = field === "stiffness" ? value : stiffnessScore;
    const nextEnergy = field === "energy" ? value : energyScore;
    const nextMood = field === "mood" ? value : moodScore;

    if (field === "stiffness") setStiffnessScore(value);
    if (field === "energy") setEnergyScore(value);
    if (field === "mood") setMoodScore(value);

    if (onSaveWeeklyCheckIn) {
      await onSaveWeeklyCheckIn({
        week: currentWeek,
        stiffness: nextStiffness,
        energy: nextEnergy,
        mood: nextMood,
        updatedAt: today,
      });
      setSavedWeeklyNotice(true);
      setTimeout(() => setSavedWeeklyNotice(false), 2000);
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      `🌸 Fit Mom 20 Progress Wins — ${displayName} (${formatLocalYMD(today)})`,
      `• Plan Progress: Day ${currentPlanDay} of 28 (Active Streak: ${currentStreak}d)`,
      `• Sessions Shown Up: Week 1 (${comparisonStats.week1Sessions}) → Current (${comparisonStats.currentSessions})`,
      `• Hydrated Days: Week 1 (${comparisonStats.week1Hydrated}) → Current (${comparisonStats.currentHydrated})`,
      `• Non-Scale Wins Logged: ${comparisonStats.currentWins}`,
      `• Stiffness Comfort Trend: ${comparisonStats.stiffnessTrend}`,
      `• Daily Energy Trend: ${comparisonStats.energyTrend}`,
      "",
      "— Zero guilt, every day counts • fit-mom-28-aj.vercel.app",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Ignore if clipboard disabled
    }
  };

  const handleDownloadShareCard = () => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm cream background
    ctx.fillStyle = "#FFF8F3";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top soft peach/blush banner
    const grad = ctx.createLinearGradient(0, 0, 960, 280);
    grad.addColorStop(0, "#FFD9C7");
    grad.addColorStop(1, "#F7C6D0");
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, 48, 48, 864, 210, 36);
    ctx.fill();

    ctx.fillStyle = "#4A2C40";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText("FIT MOM 20 • MY PROGRESS & WINS", 90, 112);

    ctx.font = "bold 46px Georgia, serif";
    ctx.fillText(`${displayName}'s Consistency Snapshot`, 90, 174);

    ctx.font = "600 22px sans-serif";
    ctx.fillStyle = "rgba(74, 44, 64, 0.78)";
    ctx.fillText(
      `Day ${currentPlanDay} of 28 • ${formatLocalYMD(today)} • Streak: ${currentStreak}d (Best: ${bestStreak}d)`,
      90,
      222
    );

    // Week 1 vs Current comparison rows
    const rows = [
      {
        title: "Sessions Shown Up",
        w1: `${comparisonStats.week1Sessions} sessions`,
        cur: `${comparisonStats.currentSessions} total`,
      },
      {
        title: "Hydrated Days",
        w1: `${comparisonStats.week1Hydrated} days`,
        cur: `${comparisonStats.currentHydrated} total`,
      },
      {
        title: "Non-Scale Wins",
        w1: `${comparisonStats.week1Wins} notes`,
        cur: `${comparisonStats.currentWins} logged`,
      },
      {
        title: "Back/Neck Ease & Energy",
        w1: "Week 1 Baseline",
        cur: `Ease ${comparisonStats.stiffnessTrend} | Energy ${comparisonStats.energyTrend}`,
      },
    ];

    rows.forEach((row, idx) => {
      const y = 300 + idx * 158;
      ctx.fillStyle = "#FFFFFF";
      drawRoundedRect(ctx, 48, y, 864, 134, 28);
      ctx.fill();
      ctx.strokeStyle = "#F3D7C8";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#4A2C40";
      ctx.font = "bold 28px Georgia, serif";
      ctx.fillText(row.title, 84, y + 50);

      ctx.fillStyle = "rgba(74, 44, 64, 0.65)";
      ctx.font = "600 22px sans-serif";
      ctx.fillText(`Week 1: ${row.w1}`, 84, y + 96);

      ctx.fillStyle = "#4A2C40";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(`Current: ${row.cur}`, 440, y + 96);
    });

    // Footer affirmation
    ctx.fillStyle = "#4A2C40";
    drawRoundedRect(ctx, 48, 950, 864, 82, 24);
    ctx.fill();

    ctx.fillStyle = "#FFF8F3";
    ctx.font = "600 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "Every 5 minutes counts — no streak guilt. Built with Fit Mom 20 🌸",
      480,
      1000
    );

    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = "fit-mom-20-wins-card.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ───────── SUMMARY WINS STRIP ───────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-soft p-4 text-center">
          <Award className="w-5 h-5 text-plum mx-auto mb-1" />
          <p className="text-2xl font-heading font-extrabold text-plum">
            {totalWorkoutsDone}
          </p>
          <p className="text-[11px] text-plum/65 font-medium">Sessions Shown Up</p>
        </div>
        <div className="card-soft p-4 text-center">
          <Flame className="w-5 h-5 text-peach-400 mx-auto mb-1" />
          <p className="text-2xl font-heading font-extrabold text-plum">
            {currentStreak}d
          </p>
          <p className="text-[11px] text-plum/65 font-medium">
            Streak (Best: {bestStreak}d)
          </p>
        </div>
        <div className="card-soft p-4 text-center">
          <Heart className="w-5 h-5 text-blush-400 mx-auto mb-1" />
          <p className="text-2xl font-heading font-extrabold text-plum">
            {Object.keys(moodWins).length}
          </p>
          <p className="text-[11px] text-plum/65 font-medium">Mindful Check-ins</p>
        </div>
        <div className="card-soft p-4 text-center">
          <Sparkles className="w-5 h-5 text-sage-600 mx-auto mb-1" />
          <p className="text-2xl font-heading font-extrabold text-plum">
            {hydratedDays}
          </p>
          <p className="text-[11px] text-plum/65 font-medium">Hydrated Days</p>
        </div>
      </div>

      {/* ───────── WEEKLY BODY CHECK-IN (1-TAP FEEL-BETTER TRACKER) ───────── */}
      <div className="card-soft space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-heading font-bold text-xl text-plum flex items-center gap-2">
              <Activity className="w-5 h-5 text-plum" /> Weekly Body Check-In (Week {currentWeek})
            </h2>
            <p className="text-xs text-plum/65 mt-0.5">
              1-tap check-in to track how your body feels over the weeks (1 = Tough, 5 = Feeling Great).
            </p>
          </div>
          {savedWeeklyNotice && (
            <span className="text-[11px] font-bold bg-sage-100 text-sage-800 px-3 py-1 rounded-full">
              Saved Week {currentWeek} ✓
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          {[
            {
              key: "stiffness" as const,
              title: "Back / Neck Stiffness",
              low: "Very Stiff",
              high: "Loose & Free",
              val: stiffnessScore,
            },
            {
              key: "energy" as const,
              title: "Daily Energy",
              low: "Drained",
              high: "Steady",
              val: energyScore,
            },
            {
              key: "mood" as const,
              title: "Mood",
              low: "Overwhelmed",
              high: "Calm",
              val: moodScore,
            },
          ].map((metric) => (
            <div
              key={metric.key}
              className="bg-cream-50 border border-peach-200 rounded-2xl p-3.5 space-y-2.5"
            >
              <span className="font-bold text-plum block">{metric.title}</span>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleQuickBodyRate(metric.key, num)}
                    className={`py-2 rounded-xl font-bold text-xs border transition-all ${
                      metric.val === num
                        ? "bg-plum text-white border-plum shadow-xs"
                        : "bg-white text-plum/75 border-peach-200 hover:border-plum/40"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[10px] text-plum/55 font-medium">
                <span>1 • {metric.low}</span>
                <span>5 • {metric.high}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ───────── NON-SCALE WINS CHECK-IN + BRANDED SHARE CARD ───────── */}
      <div className="card-soft space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-heading font-bold text-xl text-plum flex items-center gap-2">
              <Smile className="w-5 h-5 text-peach-400" /> Non-Scale Wins &amp; How You Feel
            </h2>
            <p className="text-xs text-plum/65 mt-0.5">
              True progress shows up in energy, mood, posture, and patience — not just numbers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareCard(!showShareCard)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {showShareCard ? "Hide Share Card" : "Share / Export Wins"}
            </button>
          </div>
        </div>

        {/* Shareable Week 1 vs Current Summary Card */}
        {showShareCard && (
          <div className="bg-gradient-to-br from-cream-50 via-peach-50/70 to-blush-50/70 border-2 border-peach-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-plum/60 block">
                  Fit Mom 20 Progress Card
                </span>
                <h3 className="font-heading font-bold text-lg text-plum">
                  {displayName} • Week 1 vs. Current (Day {currentPlanDay} of 28)
                </h3>
              </div>
              <span className="text-[11px] font-bold bg-white border border-peach-200 text-plum px-2.5 py-1 rounded-full">
                {formatLocalYMD(today)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-white rounded-xl p-3 border border-peach-100">
                <span className="text-[10px] font-bold uppercase text-plum/55 block">
                  Sessions Shown Up
                </span>
                <span className="font-bold text-plum block mt-1">
                  W1: {comparisonStats.week1Sessions} → Now: {comparisonStats.currentSessions}
                </span>
              </div>
              <div className="bg-white rounded-xl p-3 border border-peach-100">
                <span className="text-[10px] font-bold uppercase text-plum/55 block">
                  Hydration Days
                </span>
                <span className="font-bold text-plum block mt-1">
                  W1: {comparisonStats.week1Hydrated} → Now: {comparisonStats.currentHydrated}
                </span>
              </div>
              <div className="bg-white rounded-xl p-3 border border-peach-100">
                <span className="text-[10px] font-bold uppercase text-plum/55 block">
                  Non-Scale Wins
                </span>
                <span className="font-bold text-plum block mt-1">
                  W1: {comparisonStats.week1Wins} → Now: {comparisonStats.currentWins}
                </span>
              </div>
              <div className="bg-white rounded-xl p-3 border border-peach-100">
                <span className="text-[10px] font-bold uppercase text-plum/55 block">
                  Stiffness / Energy
                </span>
                <span className="font-bold text-plum block mt-1">
                  {comparisonStats.stiffnessTrend}
                </span>
                <span className="text-[10px] text-plum/65 block">
                  Energy: {comparisonStats.energyTrend}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadShareCard}
                className="btn-primary py-2 px-4 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> Download Summary Card (.png)
              </button>
              <button
                type="button"
                onClick={handleCopySummary}
                className="btn-secondary py-2 px-4 text-xs"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-sage-600" /> Copied for WhatsApp!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy for WhatsApp
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleMoodSubmit} className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const active = selectedMood === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMood(opt.id)}
                  className={`p-3 rounded-xl border-2 text-xs font-bold transition-all ${
                    active
                      ? "border-plum bg-peach-100/70 text-plum shadow-xs"
                      : "border-peach-200 bg-cream-50 text-plum/70 hover:border-peach-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Optional quick win (e.g. Carried baby up stairs with zero back ache!)"
              className="flex-1 min-w-0 bg-cream-50 border-2 border-peach-200 rounded-xl px-4 py-2.5 text-xs focus:border-plum focus:outline-none"
            />
            <button
              type="submit"
              disabled={!selectedMood}
              className="btn-primary py-2.5 px-5 text-xs shrink-0 whitespace-nowrap disabled:opacity-40"
            >
              {savedMoodMsg ? "Saved Win! ✨" : "Save Today's Win"}
            </button>
          </div>
        </form>

        {Object.keys(moodWins).length > 0 && (
          <div className="pt-3 border-t border-peach-100 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-plum/55 block">
              Recent Reflections
            </span>
            {Object.entries(moodWins)
              .sort(([a], [b]) => b.localeCompare(a))
              .slice(0, 4)
              .map(([date, entry]) => (
                <div
                  key={date}
                  className="bg-cream-50 p-3 rounded-xl border border-peach-100 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-plum block">{entry.mood}</span>
                    {entry.note && <p className="text-plum/75 mt-0.5">{entry.note}</p>}
                  </div>
                  <span className="text-[11px] text-plum/50 shrink-0">
                    {formatLocalYMD(date)}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* ───────── 28-DAY CONSISTENCY HEATMAP ───────── */}
      <div className="card-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading font-bold text-lg text-plum flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sage-600" /> Last 28 Days Consistency
            </h3>
            <p className="text-xs text-plum/65">
              Zero guilt for missed days — every green tile celebrates showing up.
            </p>
          </div>
          <span className="text-[11px] font-bold bg-peach-100 text-plum px-3 py-1 rounded-full border border-peach-200">
            Day {currentPlanDay} of 28 • {formatLocalYMD(today)}
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {plan28Tiles.map((tile) => (
            <div
              key={tile.dayNumber}
              title={`Day ${tile.dayNumber} of 28: ${tile.done ? "Completed" : tile.isCurrentDay ? "Today" : "Upcoming / Rest"}`}
              className={`h-11 rounded-xl px-1 flex items-center justify-center gap-1 text-[11px] font-bold transition-all ${
                tile.done
                  ? "bg-sage-400 text-white shadow-xs"
                  : tile.isCurrentDay
                  ? "bg-peach-100 border-2 border-plum text-plum"
                  : "bg-cream-50 border border-peach-100 text-plum/60"
              }`}
            >
              {tile.done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span className="whitespace-nowrap">Day {tile.dayNumber}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ───────── OPTIONAL WEIGHT LOG + SVG SPARKLINE ───────── */}
      <div className="card-soft space-y-4">
        <div>
          <h3 className="font-heading font-bold text-lg text-plum flex items-center gap-2">
            <Scale className="w-4 h-4 text-plum" /> Optional Weight Tracker
          </h3>
          <p className="text-xs text-plum/60">
            Fluctuations from sleep and hormones are normal. Log only if helpful for you.
          </p>
        </div>

        <form onSubmit={handleWeightSubmit} className="flex w-full items-center gap-2">
          <input
            type="number"
            step="0.1"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value)}
            placeholder="e.g. 62.5 kg"
            className="flex-1 min-w-0 bg-cream-50 border-2 border-peach-200 rounded-xl px-4 py-2.5 text-sm focus:border-plum focus:outline-none"
          />
          <button
            type="submit"
            disabled={!weightInput}
            className="btn-primary py-2.5 px-5 text-sm whitespace-nowrap shrink-0 disabled:opacity-40"
          >
            Log kg
          </button>
        </form>

        {/* Mini SVG Trend Chart if 2+ entries exist */}
        {sortedWeights.length >= 2 && (
          <div className="bg-cream-50 p-4 rounded-2xl border border-peach-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-plum/60 block mb-2">
              Gentle Trend ({sortedWeights.length} entries)
            </span>
            {(() => {
              const vals = sortedWeights.map(([, w]) => Number(w));
              const min = Math.min(...vals) - 1;
              const max = Math.max(...vals) + 1;
              const range = Math.max(1, max - min);
              const pts = vals
                .map((v, i) => {
                  const x = (i / (vals.length - 1)) * 280 + 10;
                  const y = 70 - ((v - min) / range) * 50;
                  return `${x},${y}`;
                })
                .join(" ");
              return (
                <svg viewBox="0 0 300 85" className="w-full h-24 overflow-visible">
                  <polyline
                    fill="none"
                    stroke="#8EA986"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pts}
                  />
                  {vals.map((v, i) => {
                    const x = (i / (vals.length - 1)) * 280 + 10;
                    const y = 70 - ((v - min) / range) * 50;
                    return (
                      <g key={i}>
                        <circle cx={x} cy={y} r="4.5" fill="#4A2C40" stroke="#FFF" strokeWidth="1.5" />
                        <text
                          x={x}
                          y={y - 10}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#4A2C40"
                        >
                          {v}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              );
            })()}
          </div>
        )}

        {sortedWeights.length > 0 && (
          <div className="space-y-1.5">
            {[...sortedWeights]
              .reverse()
              .slice(0, 5)
              .map(([date, weight]) => (
                <div
                  key={date}
                  className="flex justify-between items-center text-xs bg-cream-50 p-2.5 rounded-xl border border-peach-100"
                >
                  <span className="text-plum/70 font-medium">{formatLocalYMD(date)}</span>
                  <span className="font-bold text-plum">{String(weight)} kg</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
