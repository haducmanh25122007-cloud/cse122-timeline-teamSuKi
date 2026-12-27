# Hướng dẫn Quay Video OBS Giảng giải & Kịch bản Bảo vệ "Làm lại được" (BTL-09 §18)

## 1. Quy chuẩn đặt tên tệp video
- **SV1 (`HA DUC MANH`):** `SV1-01-index.mp4`, `SV1-02-visitor-preview.mp4`, `SV1-03-student-timeline.mp4`, `SV1-04-student-causality.mp4`, `SV1-05-student-quiz.mp4`, `SV1-06-student-submission.mp4`
- **SV2 (`TRAN ANH TAI`):** `SV2-01-teacher-dashboard.mp4`, `SV2-02-teacher-event-manage.mp4`, `SV2-03-teacher-timeline-build.mp4`, `SV2-04-teacher-causality-build.mp4`, `SV2-05-teacher-assignment.mp4`
- **SV3 (`PHAN TAT QUAN`):** `SV3-01-admin-dashboard.mp4`, `SV3-02-admin-user-management.mp4`, `SV3-03-admin-config.mp4`, `SV3-04-common-auth-settings.mp4`

## 2. Cấu trúc 6 bước bắt buộc trong mỗi video OBS (4–6 phút/màn hình)
1. **Giới thiệu bản thân & màn hình (30s):** Hiện khuôn mặt góc dưới + giọng nói rõ ràng, nêu tên màn hình và vai trò phụ trách.
2. **Giải thích thiết kế (45s):** Mở `design/design-system.md` và ảnh chụp tương ứng trong `design/mockups/`, giải thích bảng màu Daylight Gallery / Midnight Vitrine và lý do bố cục.
3. **Đọc mã nguồn HTML/CSS/JS (90s):** Mở đúng tệp `pages/*.html` và `js/modules/*.js`, giải thích cấu trúc thẻ ngữ nghĩa, cách gọi `js/api.js` và xử lý sự kiện DOM bằng `addEventListener`.
4. **Demo nghiệp vụ chạy thực tế (60s):** Chạy luồng CRUD, lọc 3 bộ SGK, Lightbox, SVG DAG, thi thử TN THPT Phần I & II hoặc 3 AI mô phỏng (kể cả bật "Mô phỏng lỗi AI").
5. **Chỉnh sửa trực tiếp tại chỗ — Chứng minh "Làm lại được" (60s):** Ví dụ thêm 1 bộ lọc mới, đổi nhãn cột, thêm trường validation hoặc chuyển trạng thái `?sim=empty` / `?sim=error` rồi tải lại trang chứng minh hiểu sâu mã nguồn.
6. **Commit & Push GitHub (30s):** Mở terminal chạy `git status`, `git add <file>`, `git commit -m "fix(...): ..."`, nêu rõ nhánh và PR tương ứng.
