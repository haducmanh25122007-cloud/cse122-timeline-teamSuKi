# TimeLine · Sử Ký Ngày Nay (BTL-09 — CSE122)

![TimeLine — Phòng trưng bày Lịch sử Tương tác](design/mockups/home-desktop-light.png)

## Tác giả & Liên hệ
- **Học phần:** Phát triển ứng dụng Web cơ bản — `CSE122-67ANM01`
- **Đề tài:** `BTL-09` — *TimeLine – Hệ thống hỗ trợ giảng dạy và học tập môn Lịch sử*
- **Nhóm:** **Sử Ký Ngày Nay** (Mã nhóm: `VJZUD4`)
  - **SV1:** `HA DUC MANH` (`2551271180`) — Khách + Học sinh + Responsive ([GitHub](https://github.com/haducmanh25122007-cloud))
  - **SV2:** `TRAN ANH TAI` (`2551271212`, Nhóm trưởng) — Giáo viên + Mock API + Review PR
  - **SV3:** `PHAN TAT QUAN` (`2551271203`) — Quản trị viên + Tích hợp & QA
- **Demo trực tuyến:** `https://haducmanh25122007-cloud.github.io/cse122-timeline-teamSuKi/`

## Mô tả
**TimeLine · Sử Ký Ngày Nay** biến môn Lịch sử THPT (chuẩn Chương trình **GDPT 2018**, đối chiếu song song 3 bộ SGK: *Kết nối tri thức*, *Chân trời sáng tạo*, *Cánh diều*) thành không gian bảo tàng niên biểu tương tác gồm **23 màn hình**, **4 vai trò** (Khách, Học sinh, Giáo viên, Quản trị viên), **9 thực thể dữ liệu** và **4 phương pháp truyền đạt trực quan**:
1. **Trục thời gian tương tác** ngang/dọc (`student-timeline.html`) kèm 25 mốc Thế giới & Việt Nam.
2. **Gallery 25 ảnh tư liệu lịch sử chân thật** (1024–1280px, bản quyền mở Wikimedia Commons, 0 watermark) có **Lightbox thu phóng sâu**.
3. **Sơ đồ nhân – quả SVG** (`student-causality.html`) gồm 26 liên kết DAG không vòng lặp, zoom/pan, chạy truy vết từng bước và kiểm tra chống chu trình.
4. **Phòng thi thử Tốt nghiệp THPT chuẩn 2025** (`student-quiz.html`): 60 câu hỏi thật (Phần I 4 lựa chọn + Phần II Đúng/Sai kèm đoạn sử liệu, bấm giờ 50 phút, thang 10.0, biểu đồ SVG theo 6 chủ đề và liên kết thẳng mốc sự kiện).
5. **3 Trợ lý AI mô phỏng nâng cao (Mục 12):** AI-1 Tóm tắt sự kiện, AI-2 Truy vết nhân quả, AI-3 Sinh câu hỏi cho GV duyệt — đầy đủ 7 bước `Nhập → Kiểm tra → Phân tích → Kết quả → Giải thích → Duyệt → Lưu` và kịch bản mô phỏng lỗi.

## Công nghệ sử dụng
- **HTML5 ngữ nghĩa** (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`, ARIA, `<label for>`).
- **CSS3 + Bootstrap 6 (`6.0.0-alpha.2` CDN):** Design Tokens `css/tokens.css` (Light Daylight Gallery & Dark Midnight Vitrine, 0 biến thừa, 0 bộ chọn `#id`), `css/style.css`, `css/responsive.css` (0 tràn ngang trên `1440px` / `768px` / `390px`).
- **Vanilla JavaScript ES6+ Modules:** Không dùng framework SPA, chạy trực tiếp qua HTTP tĩnh hoặc JSON Server.
- **Mock API kép (`js/api.js`):** Tự ưu tiên `http://localhost:3001` (`db.json`), tự động fallback mượt sang `assets/data/db.json` + `localStorage` để chạy hoàn hảo trên GitHub Pages.

## Cài đặt & Chạy
```bash
git clone https://github.com/haducmanh25122007-cloud/cse122-timeline-teamSuKi.git
cd cse122-timeline-teamSuKi

# Cách 1: Chạy trực tiếp giao diện tĩnh (dùng LocalStorage + assets/data/db.json)
python -m http.server 8090
# Mở http://127.0.0.1:8090

# Cách 2: Chạy song song JSON Server (tùy chọn)
npx json-server --watch db.json --port 3001

# Kiểm chứng toàn vẹn dữ liệu 9 thực thể & đồ thị DAG
node tests/verify-data.mjs
```

## Cách sử dụng
- Mở `pages/login.html` và dùng **4 nút Đăng nhập nhanh 1-click** (Khách / Học sinh `Hà Đức Mạnh` / Giáo viên `Trần Anh Tài` / Quản trị viên `Phan Tất Quân`).
- Xem chi tiết tài liệu dự án trong thư mục `docs/` (`project-proposal.md`, `screen-list.md`, `team-assignment.md`, `ai-usage-report.md`, `image-attributions.md`, `obs-video-script-guide.md`) và `design/design-system.md`.

![Chế độ Bảo tàng Đêm — Dark Mode](design/mockups/home-desktop-dark.png)
