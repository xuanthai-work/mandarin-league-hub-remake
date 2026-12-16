import { useEffect, useRef, useState } from "react";
import { HomeLink } from "@/components/site/HomeLink";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { PetalFall } from "./PetalFall";

const titles = ["Thư trúng tuyển", "Lời chúc gửi bạn", "Thông tin thành viên"] as const;

type LetterProps = {
  recipient: string;
  department: string;
  role: string;
  code: string;
  date: string;
  onReplay: () => void;
};

export function WelcomeLetter({ recipient, department, role, code, date, onReplay }: LetterProps) {
  const [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  return (
    <section className="welcome-letter-stage" aria-label="Thư chúc mừng trúng tuyển">
      <PetalFall />
      <article className="welcome-letter">
        <header className="letter-cover">
          <div className="letter-imprint">
            <img className="welcome-letter-logo" src="/logo.svg" alt="" />
            <span>The Mandarin League</span>
          </div>
          <div className="letter-print" aria-hidden="true">
            <span lang="zh">大功告成</span>
          </div>
        </header>
        <div className="letter-folio">
          <div className="letter-page" key={page}>
            <h1 ref={heading} tabIndex={-1}>
              {titles[page]}
            </h1>
            {page === 0 && (
              <>
                <p className="letter-salutation">
                  Gửi <strong>{recipient}</strong>,
                </p>
                <p>
                  Chúc mừng bạn đã chính thức trở thành thành viên của The Mandarin League – Liên
                  đoàn Hán ngữ!
                </p>
                <p>
                  Qua hồ sơ ứng tuyển, chúng mình thấy ở bạn sự ham học hỏi và mong muốn đóng góp
                  cho cộng đồng. Cảm ơn bạn đã chọn đồng hành cùng Liên đoàn.
                </p>
              </>
            )}
            {page === 1 && (
              <>
                <p>
                  Từ hôm nay, bạn có thêm những người bạn để cùng học tiếng Trung, trao đổi về văn
                  hóa và biến những ý tưởng còn nằm trên giấy thành hoạt động của Liên đoàn.
                </p>
                <p>
                  Chúc bạn sớm tìm được một người bạn hợp ý, một việc mình yêu thích và thật nhiều
                  dịp để tự hào nói: “Điều này, chúng mình đã làm cùng nhau.”
                </p>
                <p className="letter-signature">
                  Thân mến,<strong>Ban Điều hành</strong>
                </p>
              </>
            )}
            {page === 2 && (
              <>
                <dl className="welcome-letter-details">
                  <dt>Họ và tên</dt>
                  <dd>{recipient}</dd>
                  <dt>Ban công tác</dt>
                  <dd>{department}</dd>
                  <dt>Chức vụ</dt>
                  <dd>{role}</dd>
                  <dt>Mã thành viên</dt>
                  <dd>{code}</dd>
                  <dt>Ngày xác nhận</dt>
                  <dd>{date}</dd>
                </dl>
                <button type="button" className="welcome-replay" onClick={onReplay}>
                  <RotateCcw aria-hidden="true" /> Xem lại lễ mở cổng
                </button>
              </>
            )}
          </div>
          <nav className="letter-pagination" aria-label="Lật trang thư">
            <span aria-label={`Trang ${page + 1} trên 3`}>{page + 1} / 3</span>
            {page > 0 && (
              <button type="button" aria-label="Trang trước" onClick={() => setPage(page - 1)}>
                <ArrowLeft aria-hidden="true" />
              </button>
            )}
            {page < 2 ? (
              <button type="button" className="letter-next" onClick={() => setPage(page + 1)}>
                {page === 0 ? "Đọc lời chúc" : "Thông tin thành viên"}{" "}
                <ArrowRight aria-hidden="true" />
              </button>
            ) : (
              <HomeLink className="letter-next">
                Trang chủ <ArrowRight aria-hidden="true" />
              </HomeLink>
            )}
          </nav>
        </div>
      </article>
    </section>
  );
}
