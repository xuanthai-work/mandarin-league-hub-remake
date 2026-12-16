import { useEffect, useRef, useState, type RefObject } from "react";

// Seconds on the rendered score: bronze latch, timber swing, crossing, resolution.
const LATCH = 0.23;
const SWING = 0.74;
const CROSS = 3.95;
export const LETTER_CUE = 6.8;
const asset = (name: string) => "/welcome/" + name + ".jpg";

function progress(time: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

type GateProps = {
  opening: boolean;
  audio: RefObject<HTMLAudioElement | null>;
  // Second in the backing track where the ceremony starts (the track's intro cue).
  startAt: number;
  onOpen: () => void;
  onFinish: () => void;
};

export function GateScene({ opening, audio, startAt, onOpen, onFinish }: GateProps) {
  const stage = useRef<HTMLElement>(null);
  const [missing, setMissing] = useState(false);
  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    const images = Array.from(stage.current?.querySelectorAll("img") ?? []);
    if (images.some((image) => image.complete && image.naturalWidth === 0)) setMissing(true);
    setInteractive(true);
  }, []);

  useEffect(() => {
    const root = stage.current;
    if (!opening || !root) return;
    if (missing) {
      onFinish();
      return;
    }
    const camera = root.querySelector<HTMLElement>(".gate-camera")!;
    const court = root.querySelector<HTMLElement>(".gate-court")!;
    const leaves = root.querySelectorAll<HTMLElement>(".gate-leaf");
    const rings = root.querySelectorAll<HTMLElement>(".gate-ring");
    const shadows = root.querySelectorAll<HTMLElement>(".gate-ring-shadow");
    const lens = Math.max(320, camera.offsetHeight * 1.4);
    camera.parentElement!.style.perspective = lens + "px";
    const clockStart = performance.now();
    let frame = 0;
    let lastTime = 0;
    function draw(now: number) {
      const elapsed = (now - clockStart) / 1000;
      const media = audio.current;
      // Use the recording as master. If playback is denied or stalls, never trap the reader.
      const track = media && !media.paused ? Math.max(0, media.currentTime - startAt) : 0;
      const time = Math.max(lastTime, track, elapsed - (track > 0 ? 0.35 : 0));
      lastTime = time;
      rings.forEach((ring, index) => {
        const beat = time - index * 0.1;
        // The bottom of the loop swings *out* from the pin, never into the wood.
        const lift = 36 * (progress(beat, LATCH, 0.62) - progress(beat, 0.62, 1.22));
        const settle = 9 * (progress(beat, 1.22, 1.55) - progress(beat, 1.55, 2.12));
        const swing = Math.sin(Math.PI * progress(beat, SWING, 4.65));
        const tilt = lift + settle + 16 * swing;
        const roll = (index === 0 ? 1 : -1) * 9 * swing;
        ring.style.transform = `translateZ(var(--pin-depth)) rotateZ(${roll}deg) rotateX(${7 + tilt}deg)`;
        const shadow = shadows[index];
        if (shadow) {
          shadow.style.transform = `translate3d(${4 + tilt / 5}%, ${8 + tilt / 6}%, .5px) scaleY(${1 - tilt / 150})`;
        }
      });
      const crossing = progress(time, CROSS, 6.55);
      // Parallel planes viewed through one lens: the nearby frame passes first,
      // while the far garden grows only one fifth over the entire walk.
      const travel = 0.025 * progress(time, 0, SWING) + 0.945 * crossing;
      camera.style.transform = `translateZ(${travel * lens}px)`;
      court.style.transform = `scale(${5.82 / (5.82 - travel)})`;
      leaves.forEach((leaf, index) => {
        const beat = time - index * 0.18;
        const turn = progress(beat, SWING, 4.65);
        const angle = 87 * turn;
        leaf.style.transform = `rotateY(${(index === 0 ? 1 : -1) * angle}deg)`;
        leaf.style.setProperty("--shade", String(0.34 * turn));
      });
      if (time >= LETTER_CUE) onFinish();
      else frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [opening, audio, startAt, missing, onFinish]);

  return (
    <section className="gate-stage" ref={stage} aria-label="Đại công cáo thành — 大功告成">
      {!missing && (
        <div className="gate-set" aria-hidden="true" onErrorCapture={() => setMissing(true)}>
          <img className="gate-court" src={asset("court")} alt="" />
          <div className="gate-camera">
            <picture>
              <source
                media="(max-width: 700px) and (orientation: portrait)"
                srcSet="/welcome/gate-portrait.webp"
              />
              <img className="gate-frame" src={asset("frame")} alt="" fetchPriority="high" />
            </picture>
            <div className="gate-soffit" />
            <div className="gate-sill" />
            <div className="gate-reveal gate-reveal-left" />
            <div className="gate-reveal gate-reveal-right" />
            {["left", "right"].map((side) => (
              <div className={"gate-leaf gate-" + side} key={side}>
                <img
                  className="gate-face"
                  src={asset("leaf-" + side)}
                  alt=""
                  fetchPriority="high"
                />
                <div className="gate-edge" />
                <div className="gate-hardware">
                  <img className="gate-ring-shadow" src={`/welcome/ring-${side}.png`} alt="" />
                  <i className="gate-pin" />
                  <div className="gate-ring">
                    {[0, 1, 2, 3].map((depth) => (
                      <img
                        key={depth}
                        src={`/welcome/ring-${side}.png`}
                        alt=""
                        style={{ transform: `translateZ(${depth}px)` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <img className="gate-sign" src={asset("sign")} alt="" />
          </div>
        </div>
      )}
      {missing && (
        <p className="gate-fallback" lang="zh">
          大功告成
        </p>
      )}
      <div className="gate-invitation" inert={opening}>
        <p className="gate-wordmark" lang="en">
          The Mandarin League
        </p>
        <h1>
          Chào mừng đến với
          <br /> Liên đoàn Hán ngữ
        </h1>
        <p className="gate-message">Một hành trình mới đang chờ đón bạn.</p>
        <button type="button" className="gate-open" disabled={!interactive} onClick={onOpen}>
          {missing ? "Đọc thư trúng tuyển" : "Mở cánh cổng"}
        </button>
      </div>
    </section>
  );
}
