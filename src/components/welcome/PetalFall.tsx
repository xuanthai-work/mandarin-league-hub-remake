import type { CSSProperties } from "react";

// Deterministic pseudo-random values keep the server render and the hydrated
// client identical, so the petals never jump when the page becomes interactive.
const TONES = ["#f9d6dd", "#f4bfca", "#eea7b6", "#fbe4e8"] as const;

function sequence(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const next = sequence(20260411);

const PETALS = Array.from({ length: 22 }, (_, index) => {
  const size = 10 + next() * 12;
  const fall = 11 + next() * 9;
  const far = index % 7 === 3;
  return {
    x: 2 + next() * 96,
    size: far ? size + 8 : size,
    opacity: (far ? 0.34 : 0.6) + next() * 0.3,
    fall,
    delay: -next() * fall,
    drift: 16 + next() * 44,
    tilt: -26 + next() * 52,
    sway: 2.4 + next() * 2.6,
    swayDelay: -next() * 3,
    tone: TONES[index % TONES.length],
    blur: far ? 1.2 : 0,
  };
});

export function PetalFall() {
  return (
    <div className="petal-fall" aria-hidden="true">
      {PETALS.map((petal, index) => (
        <span
          key={index}
          className="petal"
          style={
            {
              "--x": String(petal.x),
              "--size": String(petal.size),
              "--o": String(petal.opacity),
              "--fall": String(petal.fall),
              "--delay": String(petal.delay),
              "--drift": String(petal.drift),
              "--tilt": String(petal.tilt),
              "--sway": String(petal.sway),
              "--sway-delay": String(petal.swayDelay),
              color: petal.tone,
              filter: petal.blur ? `blur(${petal.blur}px)` : undefined,
            } as CSSProperties
          }
        >
          <span className="petal-turn">
            <svg className="petal-shape" viewBox="0 0 100 100" focusable="false">
              <path
                d="M50 96C31 89 13 72 12 49c-1-18 8-34 22-40 8-4 13 3 16 12 3-9 8-16 16-12 14 6 23 22 22 40-1 23-19 40-38 47Z"
                fill="currentColor"
              />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
