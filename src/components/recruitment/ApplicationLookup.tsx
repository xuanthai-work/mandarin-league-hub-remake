import { useEffect, useRef, useState } from "react";
import { Recaptcha, type RecaptchaHandle } from "@/components/Recaptcha";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Search } from "lucide-react";
import { ButtonSpinner } from "@/components/ui/button";
import {
  lookupApplication,
  withdrawApplication,
  type LookupResult,
} from "@/lib/application-lookup.functions";
import { APP_STATUS } from "@/lib/recruitment";

const WITHDRAWABLE = new Set(["submitted", "reviewing", "needs_info", "interview"]);

const TONE: Record<string, string> = {
  approved: "bg-success/15 text-success",
  rejected: "bg-destructive/10 text-destructive",
  needs_info: "bg-gold/20 text-primary-deep",
  interview: "bg-primary/10 text-primary",
};

export function ApplicationLookup({ initial = "" }: { initial?: string }) {
  const lookup = useServerFn(lookupApplication);
  const withdraw = useServerFn(withdrawApplication);
  const [q, setQ] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<LookupResult[] | null>(null);
  const [captcha, setCaptcha] = useState("");
  const captchaRef = useRef<RecaptchaHandle>(null);

  const [openWithdrawCode, setOpenWithdrawCode] = useState<string | null>(null);
  const [wEmail, setWEmail] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wCaptcha, setWCaptcha] = useState("");
  const [wErr, setWErr] = useState<string | null>(null);
  const [wBusy, setWBusy] = useState(false);
  const wCaptchaRef = useRef<RecaptchaHandle>(null);

  const openWithdraw = (code: string) => {
    setOpenWithdrawCode(code);
    setWEmail("");
    setWPhone("");
    setWCaptcha("");
    setWErr(null);
    wCaptchaRef.current?.reset();
  };

  const closeWithdraw = () => {
    setOpenWithdrawCode(null);
    setWErr(null);
    setWCaptcha("");
    wCaptchaRef.current?.reset();
  };

  const submitWithdraw = async (code: string) => {
    if (!wEmail.trim() || !wPhone.trim()) {
      setWErr("Vui lòng nhập đầy đủ email và số điện thoại đã đăng ký.");
      return;
    }
    if (!wCaptcha) {
      setWErr('Vui lòng tick ô "Tôi không phải là người máy" trước khi xác nhận.');
      return;
    }
    setWBusy(true);
    setWErr(null);
    try {
      const r = await withdraw({
        data: { code, email: wEmail.trim(), phone: wPhone.trim(), captcha: wCaptcha },
      });
      if (r.ok) {
        setRes((prev) =>
          prev
            ? prev.map((item) => (item.code === code ? { ...item, status: "withdrawn" } : item))
            : prev,
        );
        closeWithdraw();
      } else {
        setWErr(r.error);
      }
    } catch {
      setWErr("Không thể rút đơn lúc này. Vui lòng thử lại sau.");
    } finally {
      setWBusy(false);
      setWCaptcha("");
      wCaptchaRef.current?.reset();
    }
  };

  const run = async (value = q) => {
    if (value.trim().length < 3) {
      setErr("Vui lòng nhập email hoặc mã hồ sơ.");
      return;
    }
    if (!captcha) {
      setErr('Vui lòng tick ô "Tôi không phải là người máy" trước khi tra cứu.');
      return;
    }
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await lookup({ data: { query: value, captcha } });
      if (r.ok) setRes(r.results);
      else setErr(r.error);
    } catch {
      setErr("Không thể tra cứu lúc này. Vui lòng thử lại sau.");
    } finally {
      setBusy(false);
      captchaRef.current?.reset();
    }
  };
  useEffect(() => {
    if (initial) setQ(initial);
  }, [initial]);

  return (
    <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
      <h3 className="text-lg font-bold text-primary-deep">Tra cứu hồ sơ ứng tuyển</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Kiểm tra trạng thái hồ sơ ứng tuyển của bạn.
      </p>
      <form
        className="mt-5 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={200}
          placeholder="Nhập email hoặc mã hồ sơ"
          className="h-11 flex-1 rounded-xl border border-input bg-background px-4 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          disabled={busy}
          aria-busy={busy || undefined}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <ButtonSpinner /> : <Search className="h-4 w-4" />} Tra cứu hồ sơ
        </button>
      </form>
      <div className="mt-3">
        <Recaptcha ref={captchaRef} onChange={setCaptcha} />
      </div>
      {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
      {res && res.length === 0 && (
        <p className="mt-5 rounded-xl bg-secondary p-4 text-sm text-muted-foreground">
          Không tìm thấy hồ sơ phù hợp.
        </p>
      )}
      {res?.map((r) => (
        <div key={r.code} className="mt-5 rounded-xl border border-border p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono font-bold text-primary">{r.code}</span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE[r.status] ?? "bg-secondary text-foreground"}`}
            >
              {APP_STATUS[r.status] ?? r.status}
            </span>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Họ và tên</dt>
              <dd className="font-medium">{r.full_name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Đợt tuyển</dt>
              <dd className="font-medium">{r.period || "—"}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Ban / Vị trí đăng ký</dt>
              <dd className="font-medium">
                {r.choices.map((c, i) => (
                  <div key={i}>
                    NV{i + 1}: {c.department} — {c.position}
                  </div>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ngày gửi</dt>
              <dd className="font-medium">{new Date(r.created_at).toLocaleDateString("vi-VN")}</dd>
            </div>
          </dl>
          <StatusNotice status={r.status} message={r.message} />
          {WITHDRAWABLE.has(r.status) && (
            <div className="mt-4 border-t border-border pt-3">
              {openWithdrawCode !== r.code ? (
                <button
                  type="button"
                  onClick={() => openWithdraw(r.code)}
                  className="text-xs font-medium text-destructive hover:underline"
                >
                  Rút đơn ứng tuyển
                </button>
              ) : (
                <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Sau khi rút, bạn không thể tự mở lại hoặc nộp lại đơn trong đợt tuyển này. Nếu
                    đổi ý, hãy liên hệ {HR}.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-medium text-foreground">
                      Email đã đăng ký
                      <input
                        type="email"
                        value={wEmail}
                        onChange={(e) => setWEmail(e.target.value)}
                        maxLength={200}
                        placeholder="name@example.com"
                        className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                    <label className="block text-xs font-medium text-foreground">
                      Số điện thoại đã đăng ký
                      <input
                        type="tel"
                        value={wPhone}
                        onChange={(e) => setWPhone(e.target.value)}
                        maxLength={30}
                        placeholder="0912 345 678"
                        className="mt-1 h-10 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                      />
                    </label>
                  </div>
                  <Recaptcha ref={wCaptchaRef} onChange={setWCaptcha} />
                  {wErr && <p className="text-xs text-destructive">{wErr}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={wBusy}
                      aria-busy={wBusy || undefined}
                      onClick={() => void submitWithdraw(r.code)}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-destructive px-4 text-xs font-semibold text-destructive-foreground hover:opacity-90 disabled:opacity-60"
                    >
                      {wBusy && <ButtonSpinner />} Xác nhận rút đơn
                    </button>
                    <button
                      type="button"
                      disabled={wBusy}
                      onClick={closeWithdraw}
                      className="inline-flex h-9 items-center justify-center rounded-xl border border-border bg-background px-4 text-xs font-medium text-foreground hover:bg-secondary disabled:opacity-60"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const HR = "hr@themandarinleague.com";
const NOTICE: Record<string, { tone: string; title: string; body: string }> = {
  submitted: {
    tone: "bg-secondary text-foreground",
    title: "Hồ sơ đã được tiếp nhận",
    body: "Cảm ơn bạn đã ứng tuyển. Hồ sơ của bạn đã được ghi nhận an toàn và sẽ sớm được Ban Nhân sự xem xét.",
  },
  reviewing: {
    tone: "bg-primary/5 text-primary-deep",
    title: "Hồ sơ đang được thẩm định",
    body: "Ban Nhân sự đang xem xét kỹ hồ sơ của bạn. Kết quả sẽ được cập nhật tại đây.",
  },
  needs_info: {
    tone: "bg-gold/15 text-primary-deep",
    title: "Cần bổ sung thông tin",
    body: `Vui lòng gửi thông tin bổ sung về ${HR} (ghi rõ Mã hồ sơ).`,
  },
  interview: {
    tone: "bg-primary/10 text-primary-deep",
    title: "Chúc mừng bạn đã vượt qua vòng hồ sơ",
    body: `Ban Nhân sự sẽ liên hệ trực tiếp qua email ${HR} hoặc điện thoại để hẹn lịch phỏng vấn. Vui lòng kiểm tra cả hộp thư Spam.`,
  },
  approved: {
    tone: "bg-success/10 text-primary-deep",
    title: "Chúc mừng bạn đã trúng tuyển",
    body: `Chào mừng bạn đến với THE MANDARIN LEAGUE! Vui lòng theo dõi email chính thức từ ${HR}.`,
  },
  rejected: {
    tone: "bg-secondary text-foreground",
    title: "Cảm ơn bạn đã đồng hành",
    body: "THE MANDARIN LEAGUE chân thành cảm ơn bạn đã dành thời gian và tâm huyết ứng tuyển. Do chỉ tiêu có hạn, TML rất tiếc chưa thể đồng hành cùng bạn ở đợt này. Hy vọng được gặp lại bạn ở những cơ hội phù hợp tiếp theo.",
  },
  withdrawn: {
    tone: "bg-secondary text-muted-foreground",
    title: "Hồ sơ đã rút",
    body: `Hồ sơ này đã được rút khỏi đợt tuyển. Nếu muốn mở lại, vui lòng liên hệ ${HR}.`,
  },
};

function StatusNotice({ status, message }: { status: string; message: string }) {
  const n = NOTICE[status];
  if (!n && !message) return null;
  return (
    <div className={`mt-4 rounded-xl p-4 text-sm ${n?.tone ?? "bg-secondary"}`}>
      {n && (
        <p className="flex items-center gap-2 font-semibold">
          {status === "needs_info" && <AlertTriangle className="h-4 w-4 text-gold" />}
          {n.title}
        </p>
      )}
      {message && (
        <p className="mt-2 whitespace-pre-line rounded-lg border border-gold/40 bg-background/60 p-3">
          <span className="block text-xs font-semibold text-muted-foreground">
            Lời nhắn từ Ban Nhân sự
          </span>
          {message}
        </p>
      )}
      {n && <p className="mt-2 leading-relaxed">{n.body}</p>}
    </div>
  );
}
