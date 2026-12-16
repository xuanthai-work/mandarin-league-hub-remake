import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Volume2, VolumeX } from "lucide-react";
import { DEPARTMENTS } from "@/lib/data/departments";
import { GateScene, LETTER_CUE } from "@/components/welcome/GateScene";
import { WelcomeLetter } from "@/components/welcome/WelcomeLetter";
import welcomeCss from "@/components/welcome/welcome.css?url";

type Search = {
  name?: string | undefined;
  dept?: string | undefined;
  role?: string | undefined;
  code?: string | undefined;
  date?: string | undefined;
};

type Scene = "closed" | "opening" | "letter";

// Welcome ceremony track: the song starts at its intro (second TRACK_START) when the
// gate opens, and the GateScene cues are measured from that point.
const TRACK_SRC = "/welcome/welcome.mp3";
const TRACK_START = 0;

const clean = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;

export const Route = createFileRoute("/welcome")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): Search => ({
    name: clean(search["name"], 60),
    dept: clean(search["dept"], 40),
    role: clean(search["role"], 40),
    code: clean(search["code"], 30),
    date: clean(search["date"], 20),
  }),
  head: () => ({
    links: [{ rel: "stylesheet", href: welcomeCss }],
    meta: [
      { title: "Thư chúc mừng trúng tuyển — The Mandarin League" },
      {
        name: "description",
        content: "Thư chúc mừng trúng tuyển thành viên của The Mandarin League.",
      },
      { property: "og:title", content: "Chào mừng đến với The Mandarin League" },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WelcomePage,
});

function localDate() {
  const today = new Date();
  return (
    String(today.getDate()).padStart(2, "0") +
    "/" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "/" +
    today.getFullYear()
  );
}

function WelcomePage() {
  const { name, dept, role, code, date } = Route.useSearch();
  const [scene, setScene] = useState<Scene>("closed");
  const [confirmed, setConfirmed] = useState(date ?? "");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const departmentName = dept
    ? (DEPARTMENTS.find((department) => department.id === dept)?.name ?? dept)
    : "Đang cập nhật";
  const recipient = name ?? "Bạn";

  const finish = useCallback(() => setScene("letter"), []);
  const play = () => {
    const audio = audioRef.current;
    if (!audio) return;
    void audio.play().catch((error: Error) => {
      if (error.name !== "AbortError") setAudioUnavailable(true);
    });
  };

  const beginCeremony = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (audioRef.current) {
      audioRef.current.currentTime = TRACK_START + (reduced ? LETTER_CUE : 0);
    }
    play();
    setScene(reduced ? "letter" : "opening");
  };

  const skipOpening = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = TRACK_START + LETTER_CUE;
      play();
    }
    finish();
  };

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
    if (!soundEnabled && scene !== "closed") play();
  };

  const replay = () => {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = TRACK_START;
    setAudioUnavailable(false);
    setScene("closed");
  };

  useEffect(() => {
    setConfirmed(date ?? localDate());
  }, [date]);

  return (
    <main className={"welcome-ceremony scene-" + scene}>
      <audio
        ref={audioRef}
        preload="none"
        src={TRACK_SRC}
        muted={!soundEnabled}
        onError={() => setAudioUnavailable(true)}
      />

      <div className="welcome-header-actions">
        {scene !== "letter" && (
          <button className="welcome-skip" type="button" onClick={skipOpening}>
            Bỏ qua
          </button>
        )}
        <button
          className="welcome-sound"
          type="button"
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
          title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}
        >
          {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
      </div>
      {audioUnavailable && (
        <p className="welcome-audio-note" role="status">
          Nhạc chưa tải được; bạn vẫn có thể tiếp tục.
        </p>
      )}

      {scene !== "letter" && (
        <GateScene
          opening={scene === "opening"}
          audio={audioRef}
          startAt={TRACK_START}
          onOpen={beginCeremony}
          onFinish={finish}
        />
      )}

      {scene === "letter" && (
        <WelcomeLetter
          recipient={recipient}
          department={departmentName}
          role={role ?? "Thành viên"}
          code={code ?? "Đang cấp sau Onboarding"}
          date={confirmed}
          onReplay={replay}
        />
      )}
    </main>
  );
}
