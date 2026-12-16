const enter = (duration: number) => ({ duration, ease: [0.22, 1, 0.36, 1] as const });
const exit = (duration: number) => ({ duration, ease: "easeIn" as const });

export const MODAL_MOTION = { enter: enter(0.24), exit: exit(0.18) };
export const DRAWER_MOTION = { enter: enter(0.26), exit: exit(0.2) };
export const PAGE_FADE = { duration: 0.18, ease: "easeOut" as const };
