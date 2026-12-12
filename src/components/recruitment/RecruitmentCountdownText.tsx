import { useT } from "@/lib/i18n";

/**
 * Whole calendar days until a recruitment period opens, in the current language.
 * Never renders hours, minutes or seconds.
 */
export function RecruitmentCountdownText({
  days,
  className = "",
}: {
  days: number;
  className?: string;
}) {
  const { t } = useT();
  const label = (days === 1 ? t("recruit.countdown.dayOne") : t("recruit.countdown.days")).replace(
    "{n}",
    String(days),
  );
  return <span className={className}>{label}</span>;
}
