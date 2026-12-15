import { useId } from "react";

import { streakBonusPct } from "@/lib/task-streak";
import { cn } from "@/lib/utils";

/**
 * Task-streak flame shared by every screen (tasks board, contributions, member card).
 * Six tiers that map 1-1 onto `TASK_STREAK_TIERS` (`src/lib/task-streak.ts`), so the
 * flame colour always matches the bonus the member is actually earning:
 * 0 → ash, 1–2 → spark (+0%), 3–4 → +10%, 5–6 → +20%, 7–9 → +30%, >= 10 → +50%.
 *
 * The icon is two SVG layers: a gradient "shell" and a lighter core, drawn over the
 * classic fire silhouette's inner hole. Gradient ids come from `useId()` so several
 * cards on one screen never collide, and the only animation is a `motion-safe:` pulse
 * on the top tier, which disappears under `prefers-reduced-motion`.
 */

export type StreakTierKey = "cold" | "spark" | "orange" | "crimson" | "violet" | "electric";

export type StreakVisual = {
  key: StreakTierKey;
  label: string;
  /** Bonus percentage of the tier (mirrors `streakBonusPct`). */
  pct: number;
  /** Shell gradient stops, low → high. Empty for the unlit "cold" tier. */
  shell: readonly string[];
  /** Lighter core colour drawn inside the flame. */
  core: string;
  /** Small pill (chip) tone. */
  pillClass: string;
  /** Wide strip / banner surface tone. */
  surfaceClass: string;
  /** Text tone for numbers and labels. */
  textClass: string;
  /** Optional glow, only from the violet tier up. */
  glowClass: string;
};

type TierTone = Omit<StreakVisual, "pct">;

const TIER_TONE: Record<StreakTierKey, TierTone> = {
  cold: {
    key: "cold",
    label: "Chưa có chuỗi",
    shell: [],
    core: "",
    pillClass: "border-border bg-secondary/60 text-muted-foreground",
    surfaceClass: "border-border bg-secondary/40",
    textClass: "text-muted-foreground",
    glowClass: "",
  },
  spark: {
    key: "spark",
    label: "Bén lửa",
    shell: ["#fbbf24", "#f59e0b"],
    core: "#fef3c7",
    pillClass:
      "border-amber-300/70 bg-amber-100/80 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200",
    surfaceClass:
      "border-amber-200/70 bg-amber-50/70 dark:border-amber-400/20 dark:bg-amber-400/10",
    textClass: "text-amber-700 dark:text-amber-200",
    glowClass: "",
  },
  orange: {
    key: "orange",
    label: "Bùng cháy",
    shell: ["#ff9f1c", "#f97316"],
    core: "#fef08a",
    pillClass:
      "border-orange-300/70 bg-orange-100/80 text-orange-800 dark:border-orange-400/30 dark:bg-orange-400/15 dark:text-orange-200",
    surfaceClass:
      "border-orange-200/70 bg-orange-50/70 dark:border-orange-400/20 dark:bg-orange-400/10",
    textClass: "text-orange-700 dark:text-orange-200",
    glowClass: "",
  },
  crimson: {
    key: "crimson",
    label: "Rực lửa",
    shell: ["#fb7185", "#ef4444", "#ea580c"],
    core: "#fde047",
    pillClass:
      "border-rose-300/70 bg-rose-100/80 text-rose-800 dark:border-rose-400/30 dark:bg-rose-400/15 dark:text-rose-200",
    surfaceClass: "border-rose-200/70 bg-rose-50/70 dark:border-rose-400/20 dark:bg-rose-400/10",
    textClass: "text-rose-700 dark:text-rose-200",
    glowClass: "",
  },
  violet: {
    key: "violet",
    label: "Thăng hoa",
    shell: ["#e879f9", "#a855f7", "#ec4899"],
    core: "#fdf4ff",
    pillClass:
      "border-fuchsia-300/70 bg-fuchsia-100/80 text-fuchsia-800 dark:border-fuchsia-400/30 dark:bg-fuchsia-400/15 dark:text-fuchsia-200",
    surfaceClass:
      "border-fuchsia-200/70 bg-fuchsia-50/70 dark:border-fuchsia-400/20 dark:bg-fuchsia-400/10",
    textClass: "text-fuchsia-700 dark:text-fuchsia-200",
    glowClass: "drop-shadow-[0_0_5px_rgba(232,121,249,0.45)]",
  },
  electric: {
    key: "electric",
    label: "Siêu chuỗi",
    shell: ["#38bdf8", "#2563eb", "#06b6d4"],
    core: "#e0f2fe",
    pillClass:
      "border-sky-300/70 bg-sky-100/80 text-sky-800 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-200",
    surfaceClass: "border-sky-200/70 bg-sky-50/70 dark:border-sky-400/20 dark:bg-sky-400/10",
    textClass: "text-sky-700 dark:text-sky-200",
    glowClass: "drop-shadow-[0_0_6px_rgba(56,189,248,0.55)]",
  },
};

/** Streak → tier colours, label and bonus %. Negative, `NaN` or missing streaks are ash. */
export function streakVisualTier(streak: number): StreakVisual {
  const n = Number.isFinite(streak) && streak > 0 ? Math.trunc(streak) : 0;
  const key: StreakTierKey =
    n >= 10
      ? "electric"
      : n >= 7
        ? "violet"
        : n >= 5
          ? "crimson"
          : n >= 3
            ? "orange"
            : n >= 1
              ? "spark"
              : "cold";
  return { ...TIER_TONE[key], pct: streakBonusPct(n) };
}

/** Fire silhouette: outer shell with the classic inner hole. */
const FLAME_SHELL =
  "M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z";
/** The bright core that sits inside that hole. */
const FLAME_CORE =
  "M11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z";

interface StreakFlameProps {
  streak: number;
  /** Pixel size of the square icon. */
  size?: number;
  className?: string;
  /** Set when a neighbouring text already says the streak (avoids double screen-reader output). */
  decorative?: boolean;
}

export function StreakFlame({
  streak,
  size = 20,
  className,
  decorative = false,
}: StreakFlameProps) {
  const tier = streakVisualTier(streak);
  // SVG ids cannot contain ":", so the useId separator is stripped.
  const gradientId = `streak${useId().replace(/:/g, "")}`;
  const cold = tier.key === "cold";

  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      focusable="false"
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `Chuỗi nhiệm vụ: ${streak} (${tier.label})`}
      className={cn(
        "shrink-0",
        tier.textClass,
        tier.glowClass,
        tier.key === "electric" && "motion-safe:animate-pulse",
        className,
      )}
    >
      <defs>
        {!cold && (
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            {tier.shell.map((color, index) => (
              <stop
                key={color}
                offset={tier.shell.length > 1 ? index / (tier.shell.length - 1) : 0}
                stopColor={color}
              />
            ))}
          </linearGradient>
        )}
      </defs>
      <path
        d={FLAME_SHELL}
        fill={cold ? "none" : `url(#${gradientId})`}
        stroke={cold ? "currentColor" : undefined}
        strokeWidth={cold ? 1.6 : undefined}
        strokeLinejoin="round"
      />
      {!cold && <path d={FLAME_CORE} fill={tier.core} fillOpacity="0.92" />}
    </svg>
  );
}

interface StreakPillProps {
  streak: number;
  /** Overrides the default `x{streak}` label. */
  label?: string;
  size?: number;
  className?: string;
}

/** Compact pill: flame + streak text, for kanban chips and leaderboard rows. */
export function StreakPill({ streak, label, size = 16, className }: StreakPillProps) {
  const tier = streakVisualTier(streak);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        tier.pillClass,
        className,
      )}
      title={`Chuỗi ${streak} nhiệm vụ · ${tier.label} (+${tier.pct}%)`}
    >
      <StreakFlame streak={streak} size={size} decorative />
      {label ?? `x${streak}`}
    </span>
  );
}
