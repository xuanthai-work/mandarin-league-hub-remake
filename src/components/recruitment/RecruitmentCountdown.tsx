import { CalendarClock } from "lucide-react";
import { useT } from "@/lib/i18n";
import { formatRecruitDate, type PublicPeriod } from "@/lib/recruitment";
import { RecruitmentCountdownText } from "./RecruitmentCountdownText";
import { usePublicRecruitment } from "./usePublicRecruitment";

/**
 * Read-only countdown strip: the nearest published period that has not started yet,
 * with whole calendar days left in Vietnam time. No hours, minutes or seconds.
 */
export function RecruitmentCountdownView({
  period,
  days,
  className = "",
}: {
  period: Pick<PublicPeriod, "name" | "starts_on">;
  days: number;
  className?: string;
}) {
  const { t } = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-gold/40 bg-gold/[0.08] px-4 py-2 text-sm text-foreground ${className}`.trim()}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
        <CalendarClock className="h-3.5 w-3.5" aria-hidden />
        {t("recruit.countdown.label")}
      </span>
      <span className="h-3 w-px bg-gold/50" aria-hidden />
      <strong className="font-semibold text-primary-deep">{period.name}</strong>
      <RecruitmentCountdownText days={days} className="font-mono font-semibold text-primary" />
      <span className="text-xs text-muted-foreground">
        {t("recruit.countdown.opensOn").replace("{date}", formatRecruitDate(period.starts_on))}
      </span>
    </div>
  );
}

/** Countdown for the current public data; renders nothing when no period is upcoming. */
export function RecruitmentCountdown({ className = "" }: { className?: string }) {
  const { state } = usePublicRecruitment();
  if (state.kind !== "upcoming") return null;
  return <RecruitmentCountdownView period={state.period} days={state.days} className={className} />;
}
