export const VERTICAL_PASS_WIDTH = 384;
export const VERTICAL_PASS_HEIGHT = (VERTICAL_PASS_WIDTH * 85.6) / 54;

/** availW/availH: chỗ trống (CSS px) dành cho thẻ đứng. */
export function verticalPassScale(availW: number, availH: number): number {
  const byHeight = Math.min(1.1, Math.max(0.7, availH / VERTICAL_PASS_HEIGHT));
  return Math.min(availW / VERTICAL_PASS_WIDTH, byHeight);
}
