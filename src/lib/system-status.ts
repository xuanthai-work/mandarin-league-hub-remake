export type StatusLevel = "ok" | "partial" | "missing";

export type Integration = {
  id: string;
  label: string;
  /** Tính năng hỏng khi thiếu, viết cho Admin đọc. */
  affects: string;
  required: string[];
  /** Thiếu thì một phần tính năng không chạy → "partial". */
  optional: string[];
  /** Thiếu vẫn chạy với giá trị mặc định, không ảnh hưởng `level`. */
  defaulted?: string[];
};

export type IntegrationStatus = {
  id: string;
  label: string;
  affects: string;
  level: StatusLevel;
  /** Chỉ tên biến còn thiếu, không bao giờ chứa giá trị. */
  missing: string[];
  /** Tên biến chưa đặt đang dùng giá trị mặc định, không bao giờ chứa giá trị. */
  usingDefault: string[];
};

export const INTEGRATIONS: Integration[] = [
  {
    id: "supabase_admin",
    label: "Supabase quản trị",
    affects: "Tạo tài khoản, duyệt đơn, tải tệp ứng viên và mọi thao tác quản trị phía server.",
    required: ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
    optional: [],
  },
  {
    id: "recaptcha",
    label: "reCAPTCHA",
    affects: "Mọi form công khai: nộp đơn tuyển dụng, đăng ký khóa học và hoạt động, tra cứu.",
    required: ["RECAPTCHA_SECRET_KEY"],
    optional: [],
  },
  {
    id: "email",
    label: "Gửi email (Resend)",
    affects: "Thư kết quả khi duyệt đơn tuyển dụng, khóa học và hoạt động.",
    required: ["RESEND_API_KEY"],
    optional: [],
    defaulted: ["RESEND_FROM"],
  },
  {
    id: "ai_internal",
    label: "AI nội bộ (Gemini)",
    affects: "Tóm tắt ứng viên, soạn kế hoạch onboarding, đọc chứng nhận bằng AI.",
    required: ["GOOGLE_AI_INTERNAL_KEY"],
    optional: [],
  },
  {
    id: "gemini",
    label: "TML AI (Gemini)",
    affects: "Trợ lý hỏi đáp TML AI trên trang công khai.",
    required: ["GOOGLE_API_KEY"],
    optional: [],
  },
  {
    id: "google_oauth",
    label: "Đăng nhập Google (điểm danh Meet)",
    affects: "Thành viên liên kết tài khoản Google và trưởng ban lấy điểm danh từ Google Meet.",
    required: ["GOOGLE_OAUTH_CLIENT_ID"],
    optional: [],
  },
  {
    id: "meet_auto_attendance",
    label: "Điểm danh họp tự động",
    affects: "Quét và tự động cộng điểm các buổi họp Google Meet của các phòng chính thức.",
    required: ["GOOGLE_OAUTH_CLIENT_SECRET", "MEET_BOT_REFRESH_TOKEN", "MEET_SCORER_USER_ID"],
    optional: ["CRON_SECRET"],
  },
];

const isSet = (env: Record<string, string | undefined>, key: string) =>
  typeof env[key] === "string" && env[key]!.trim().length > 0;

export function buildSystemStatus(
  env: Record<string, string | undefined>,
  integrations: Integration[] = INTEGRATIONS,
): IntegrationStatus[] {
  return integrations.map((it) => {
    const missingRequired = it.required.filter((k) => !isSet(env, k));
    const missingOptional = it.optional.filter((k) => !isSet(env, k));
    const level: StatusLevel =
      missingRequired.length > 0 ? "missing" : missingOptional.length > 0 ? "partial" : "ok";
    return {
      id: it.id,
      label: it.label,
      affects: it.affects,
      level,
      missing: [...missingRequired, ...missingOptional],
      usingDefault: (it.defaulted ?? []).filter((k) => !isSet(env, k)),
    };
  });
}
