/** Lỗi phía máy chủ / mạng khi gửi email đặt lại mật khẩu. Lỗi 4xx cố ý coi như bình thường để không lộ tài khoản. */
export function isResetSendFailure(error: { status?: number | undefined } | null): boolean {
  if (!error) return false;
  return !error.status || error.status >= 500;
}
