import { StreakFlame, streakVisualTier } from "@/components/StreakFlame";
import { nextStreakTier, TASK_STREAK_CEILING_PCT } from "@/lib/task-streak";

interface MemberStreakRowProps {
  streak: number;
  best: number;
}

/** Task-streak summary row inside the member portal's tier & points modal. */
export function MemberStreakRow({ streak, best }: MemberStreakRowProps) {
  const streakTier = streakVisualTier(streak);
  const nextStreak = nextStreakTier(streak);

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
      <StreakFlame streak={streak} size={22} decorative />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-white">
          <span>Chuỗi nhiệm vụ: {streak}</span>
          <span className="rounded-full border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-gold">
            +{streakTier.pct}%
          </span>
        </p>
        <p className="text-xs text-white/60">
          {nextStreak
            ? `Còn ${nextStreak.remaining} nhiệm vụ đúng hạn để đạt +${nextStreak.pct}%`
            : `Đã đạt trần tối đa +${TASK_STREAK_CEILING_PCT}%`}
        </p>
      </div>
      <span className="shrink-0 text-xs font-semibold text-white/75">
        Kỷ lục: <span className="text-gold">x{best}</span>
      </span>
    </div>
  );
}
