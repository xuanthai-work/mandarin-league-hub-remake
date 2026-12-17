import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import logoClear from "@/assets/tml-logo-transparent.png";
import { HomeLink } from "@/components/site/HomeLink";
import { ButtonSpinner } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { setRememberLogin } from "@/integrations/supabase/previewAuthStorage";
import { isResetSendFailure } from "@/lib/password-reset";
import { routeAfterLogin } from "@/lib/portal";
import { DAY_PHASES } from "@/lib/time-of-day";
import { useDayPhase } from "@/lib/use-day-phase";

const LOGIN_ART = [
  "/login-bg-dawn.jpg",
  "/login-bg.jpg",
  "/login-bg-sunset.jpg",
  "/login-bg-night.jpg",
] as const;

export const Route = createFileRoute("/login")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Cổng nội bộ | The Mandarin League" },
      {
        name: "description",
        content: "Đăng nhập Cổng nội bộ dành cho tài khoản do The Mandarin League cấp.",
      },
      { property: "og:title", content: "Cổng nội bộ – TML" },
      { property: "og:description", content: "Chỉ dành cho tài khoản do TML cấp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const { phase, settled } = useDayPhase();
  const [idle, setIdle] = useState(false);
  const [layers, setLayers] = useState<{ current: number; previous: number | null }>({
    current: -1,
    previous: null,
  });

  useEffect(() => {
    if (!phase) return;
    const next = DAY_PHASES.indexOf(phase);
    setLayers((s) =>
      s.current === next ? s : { current: next, previous: s.current >= 0 ? s.current : null },
    );
  }, [phase]);

  useEffect(() => {
    if (layers.previous === null) return;
    const id = setTimeout(() => setLayers((s) => ({ ...s, previous: null })), 2100);
    return () => clearTimeout(id);
  }, [layers.previous]);

  useEffect(() => {
    if (!phase || idle) return;
    const id = setTimeout(() => setIdle(true), 1500);
    return () => clearTimeout(id);
  }, [phase, idle]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (isResetSendFailure(error)) {
        return setError(
          "Hiện chưa gửi được email. Vui lòng thử lại sau hoặc liên hệ community@themandarinleague.com.",
        );
      }
      return setInfo(
        "Nếu email đã được TML cấp tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu.",
      );
    }
    setRememberLogin(remember);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setBusy(false);
      return setError(
        /banned/i.test(error.message)
          ? "Tài khoản đã bị tạm khóa hoặc vô hiệu hóa. Vui lòng liên hệ Ban Điều hành."
          : "Email hoặc mật khẩu không đúng.",
      );
    }
    const dest = await routeAfterLogin();
    setBusy(false);
    if (dest === "blocked" || dest === "none") {
      await supabase.auth.signOut();
      return setError(
        dest === "blocked"
          ? "Tài khoản đã bị tạm khóa hoặc vô hiệu hóa. Vui lòng liên hệ Ban Điều hành."
          : "Tài khoản chưa được TML cấp quyền truy cập nội bộ.",
      );
    }
    navigate({ to: dest });
  };

  const inp =
    "w-full rounded-[10px] border border-[var(--tml-border)] bg-[var(--tml-surface)] py-3 pl-11 pr-4 text-[var(--tml-heading)] placeholder:text-[var(--tml-body)]/70 focus-visible:border-[var(--tml-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tml-primary)]/40";
  return (
    <section
      className="tml-login"
      data-phase={phase ?? "day"}
      data-settled={settled ? "true" : "false"}
    >
      <header className="tml-login-glass relative z-20 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center pl-[76px] sm:pl-[112px]">
          <span className="absolute left-4 top-0 flex h-[84px] w-16 items-center justify-center rounded-b-[18px] bg-[var(--tml-surface)] shadow-[6px_9px_16px_rgba(8,30,72,0.35)] sm:left-6 sm:h-[120px] sm:w-[100px] sm:rounded-b-[26px] sm:shadow-[8px_12px_22px_rgba(8,30,72,0.38)] lg:left-10">
            <img
              src={logoClear}
              alt="The Mandarin League"
              className="h-12 w-12 sm:h-[76px] sm:w-[76px]"
            />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="tml-login-fade text-sm font-bold text-[var(--tml-nav-text)] sm:text-base">
              The Mandarin League
            </p>
            <p className="tml-login-fade hidden text-sm font-medium text-[var(--tml-nav-sub)] sm:block">
              Liên Đoàn Hán Ngữ
            </p>
          </div>
        </div>
        <HomeLink className="tml-login-fade inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[var(--tml-nav-link)] hover:text-[var(--tml-nav-link-hover)]">
          Về website TML
          <ArrowUpRight className="hidden h-4 w-4 sm:block" aria-hidden="true" />
        </HomeLink>
      </header>

      <div className="tml-login-stage md:flex md:items-center md:justify-end md:px-[8vw] md:pb-10 md:pt-[calc(2.5rem+4rem)]">
        <div
          className="tml-login-art"
          aria-hidden="true"
          data-ready={phase ? "true" : "false"}
          data-settled={settled ? "true" : "false"}
        >
          {LOGIN_ART.map((src, i) => {
            const isCurrent = i === layers.current;
            const isPrevious = i === layers.previous;
            return (
              <img
                key={src}
                src={isCurrent || isPrevious || idle ? src : undefined}
                alt=""
                decoding="async"
                style={{
                  opacity: isCurrent || isPrevious ? 1 : 0,
                  zIndex: isCurrent ? 2 : isPrevious ? 1 : 0,
                }}
              />
            );
          })}
        </div>

        <div className="pointer-events-none absolute left-[17vw] top-[calc(10%+3.6rem)] z-10 hidden lg:block">
          <p className="tml-login-fade text-xs font-semibold uppercase tracking-[0.2em] text-[var(--tml-tag-kicker)]">
            THE MANDARIN LEAGUE
          </p>
          <div className="mt-2 h-0.5 w-10 bg-[var(--tml-accent)]" aria-hidden="true" />
          <h2 className="tml-login-fade mt-4 whitespace-nowrap text-4xl font-bold leading-tight text-[var(--tml-tag-title)] [text-shadow:0_2px_12px_rgba(0,0,0,0.35)] xl:text-5xl">
            Kết nối tri thức.
            <br />
            Mở rộng tương lai.
          </h2>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[480px] px-4 pb-8 pt-6 md:mx-0 md:px-0 md:py-0">
          <div className="rounded-2xl border border-[var(--tml-border)] bg-[var(--tml-surface)]/95 p-6 shadow-xl backdrop-blur-sm sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--tml-primary)]">
              TML · Internal Portal
            </p>
            <div className="mt-2 h-0.5 w-8 bg-[var(--tml-accent)]" aria-hidden="true" />
            <h1 className="mt-4 text-3xl font-bold text-[var(--tml-heading)]">
              {mode === "login" ? "Cổng nội bộ" : "Quên mật khẩu"}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--tml-body)]">
              {mode === "login"
                ? "Đăng nhập bằng tài khoản do TML cấp."
                : "Nhập email để nhận liên kết đặt lại mật khẩu."}
            </p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-semibold text-[var(--tml-heading)]"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--tml-body)]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inp}
                  />
                </div>
              </div>

              {mode === "login" && (
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-sm font-semibold text-[var(--tml-heading)]"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--tml-body)]"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Mật khẩu"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inp} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      aria-pressed={showPassword}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--tml-body)] hover:text-[var(--tml-heading)] focus-visible:outline-2 focus-visible:outline-[var(--tml-primary)]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                {mode === "login" && (
                  <label className="flex items-center gap-2 text-sm text-[var(--tml-body)]">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-[var(--tml-border)] accent-[var(--tml-primary)]"
                    />
                    Ghi nhớ đăng nhập
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "forgot" : "login");
                    setError("");
                    setInfo("");
                  }}
                  className="ml-auto text-sm text-[var(--tml-primary)] underline hover:text-[var(--tml-hover)]"
                >
                  {mode === "login" ? "Quên mật khẩu?" : "Quay lại đăng nhập"}
                </button>
              </div>

              {error && <p className="text-sm text-[var(--tml-error)]">{error}</p>}
              {info && <p className="text-sm text-success">{info}</p>}

              <button
                type="submit"
                disabled={busy}
                aria-busy={busy || undefined}
                className="relative inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--tml-primary)] px-6 py-3 font-semibold text-[var(--tml-surface)] transition-colors hover:bg-[var(--tml-hover)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--tml-heading)] disabled:opacity-60"
              >
                {busy && <ButtonSpinner />}
                <span>
                  {busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Gửi liên kết đặt lại"}
                </span>
                {!busy && <ArrowRight className="absolute right-4 h-4 w-4" aria-hidden="true" />}
              </button>
            </form>

            <p className="mt-6 border-t border-[var(--tml-border)] pt-4 text-center text-sm text-[var(--tml-body)]">
              Cần hỗ trợ?{" "}
              <a
                href="mailto:community@themandarinleague.com"
                className="font-medium text-[var(--tml-primary)] underline hover:text-[var(--tml-hover)]"
              >
                Liên hệ quản trị viên
              </a>
            </p>
          </div>
        </div>

        <p className="tml-login-fade relative z-10 pb-6 text-center text-xs text-[var(--tml-foot)] md:absolute md:bottom-4 md:left-1/2 md:-translate-x-1/2 md:pb-0">
          © {new Date().getFullYear()} The Mandarin League
        </p>
      </div>
    </section>
  );
}
