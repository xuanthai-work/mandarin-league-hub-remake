import { motion } from "motion/react";

import { StreakFlame, streakVisualTier } from "@/components/StreakFlame";
import { nextStreakTier } from "@/lib/task-streak";
import { cn } from "@/lib/utils";

interface TaskStreakBannerProps {
  /** The viewer's current streak, from `my_task_streak()`. */
  streak: number;
  /** Their best streak ever, same source. */
  best: number;
  /** Leaders take no part in streaks: the banner hides itself. */
  isLeader: boolean;
  /** Hides the banner until the RPC answers, so it never flashes wrong numbers. */
  loading?: boolean;
}

/**
 * Personal streak strip at the top of the board. Reads `my_task_streak()` from the page (the
 * only place allowed to call it) and hides itself while loading, when the account has no member
 * profile, or for leaders — they neither earn points nor keep a streak.
 */
export function TaskStreakBanner({ streak, best, isLeader, loading }: TaskStreakBannerProps) {
  if (loading || isLeader) return null;

  const tier = streakVisualTier(streak);
  const next = nextStreakTier(streak);

  return (
    <motion.section
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-2xl border px-3 py-2.5 sm:px-4",
        tier.surfaceClass,
      )}
      aria-label="Chuỗi nhiệm vụ của bạn"
    >
      <StreakFlame streak={streak} size={24} />

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5">
          <span className={cn("text-sm font-bold", tier.textClass)}>
            Chuỗi hiện tại: {streak} nhiệm vụ
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold",
              tier.pillClass,
            )}
            title={tier.label}
          >
            +{tier.pct}%
          </span>
        </p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {next
            ? `Còn ${next.remaining} nhiệm vụ đúng hạn để đạt +${next.pct}%.`
            : "Đã đạt trên tối đa +50%."}{" "}
          Nộp trễ hạn làm chuỗi về 0; nhiệm vụ bị yêu cầu làm lại giữ chuỗi nhưng không cộng thưởng.
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-[11px] font-semibold text-muted-foreground">
          Kỷ lục: <span className={tier.textClass}>x{best}</span>
        </p>
        <p className="text-[10px] text-muted-foreground" title="Thang thưởng chuỗi nhiệm vụ">
          3→+10% · 5→+20% · 7→+30% · ≥10→+50%
        </p>
      </div>
    </motion.section>
  );
}
