import { useState } from "react";

import { StreakFlame, streakVisualTier } from "@/components/StreakFlame";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { nextStreakTier } from "@/lib/task-streak";
import { cn } from "@/lib/utils";

const PREVIEW_SAMPLES = [0, 1, 3, 5, 7, 10] as const;

interface TaskStreakBadgeProps {
  /** The viewer's current streak, from `my_task_streak()`. */
  streak: number;
  /** Their best streak ever, same source. */
  best: number;
  /** Leaders take no part in streaks: the badge hides itself. */
  isLeader: boolean;
  /** Hides the badge until the RPC answers, so it never flashes wrong numbers. */
  loading?: boolean;
  /** Admins may locally preview every flame tier without touching the database. */
  canPreview?: boolean;
}

/**
 * Compact flame icon shown right next to the "Nhiệm vụ" header breadcrumb.
 * Hovering, focusing or tapping reveals the full tier progress, rules and record
 * inside a HoverCard (plus an admin-only tier preview bar, mirroring the member card).
 */
export function TaskStreakBadge({
  streak,
  best,
  isLeader,
  loading,
  canPreview = false,
}: TaskStreakBadgeProps) {
  const [open, setOpen] = useState(false);
  const [previewStreak, setPreviewStreak] = useState<number | null>(null);

  if (loading || isLeader) return null;

  const isPreview = canPreview && previewStreak !== null;
  const shownStreak = isPreview ? previewStreak : streak;
  const shownBest = isPreview ? Math.max(best, previewStreak) : best;
  const tier = streakVisualTier(shownStreak);
  const next = nextStreakTier(shownStreak);

  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={100} closeDelay={150}>
      <HoverCardTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={`Chuỗi hiện tại: ${shownStreak} nhiệm vụ (+${tier.pct}%)`}
          aria-expanded={open}
          className="h-auto w-auto shrink-0 rounded-full border-0 bg-transparent p-0 shadow-none transition-transform hover:scale-110 hover:bg-transparent [&_svg]:size-8 sm:[&_svg]:size-9"
        >
          <StreakFlame streak={shownStreak} size={36} decorative />
        </Button>
      </HoverCardTrigger>

      <HoverCardContent
        align="start"
        side="bottom"
        sideOffset={8}
        className="w-80 rounded-2xl border border-border/80 bg-popover p-3.5 shadow-xl"
      >
        <div className="flex items-center gap-2.5">
          <StreakFlame streak={shownStreak} size={22} decorative />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5">
              <span className={cn("text-sm font-bold", tier.textClass)}>
                Chuỗi hiện tại: {shownStreak} nhiệm vụ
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
              {isPreview && (
                <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-semibold text-primary">
                  Xem trước
                </span>
              )}
            </p>
          </div>
        </div>

        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          {next
            ? `Còn ${next.remaining} nhiệm vụ đúng hạn để đạt +${next.pct}%.`
            : "Đã đạt trần tối đa +50%."}{" "}
          Nộp trễ hạn làm chuỗi về 0; nhiệm vụ bị yêu cầu làm lại giữ chuỗi nhưng không cộng thưởng.
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px]">
          <span className="font-semibold text-muted-foreground">
            Kỷ lục: <span className={tier.textClass}>x{shownBest}</span>
          </span>
          <span className="text-[10px] text-muted-foreground" title="Thang thưởng chuỗi nhiệm vụ">
            3→+10% · 5→+20% · 7→+30% · ≥10→+50%
          </span>
        </div>

        {canPreview && (
          <div className="mt-2.5 border-t border-border/60 pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-muted-foreground">
                Xem trước mốc lửa (chỉ Admin)
              </span>
              {isPreview && (
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setPreviewStreak(null)}
                  className="h-auto p-0 text-[10px] font-semibold"
                >
                  Về chuỗi thật ({streak})
                </Button>
              )}
            </div>
            <div className="mt-1.5 grid grid-cols-6 gap-1">
              {PREVIEW_SAMPLES.map((sample) => {
                const active = isPreview && previewStreak === sample;
                const sampleTier = streakVisualTier(sample);
                return (
                  <Button
                    key={sample}
                    type="button"
                    variant="outline"
                    size="admin-sm"
                    aria-pressed={active}
                    onClick={() => setPreviewStreak(active ? null : sample)}
                    title={`Xem trước chuỗi ${sample} (${sampleTier.label} · +${sampleTier.pct}%)`}
                    className={cn(
                      "h-7 gap-0.5 rounded-lg px-1 text-[10px] font-bold [&_svg]:size-3.5",
                      active && "border-primary ring-1 ring-primary/40",
                    )}
                  >
                    <StreakFlame streak={sample} size={14} decorative />
                    <span>{sample}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
