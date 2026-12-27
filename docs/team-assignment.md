# Phân công Nhóm 3 Sinh viên & Quy trình Kanban — Nhóm Sử Ký Ngày Nay (`VJZUD4`)

## 1. Bảng phân công theo lát cắt dọc (Vertical Slice) & Trách nhiệm chéo

| Thành viên | MSV | Vai trò nhóm | Màn hình & Nghiệp vụ chính | Trách nhiệm chéo | Nhánh & PR đại diện |
| --- | --- | --- | --- | --- | --- |
| **HA DUC MANH** (SV1) | `2551271180` | Thành viên | Khách (3) + Học sinh (5): `index`, `visitor-preview`, `register`, `student-dashboard`, `student-timeline`, `student-causality`, `student-quiz`, `student-submission` | Design System, Responsive 3 breakpoint, Light/Dark Mode, Gallery tư liệu | `feature/01-foundation`, `feature/03..06` (PR #1, #3, #4, #5, #6) |
| **TRAN ANH TAI** (SV2) | `2551271212` | Nhóm trưởng | Giáo viên (5): `teacher-dashboard`, `teacher-event-manage`, `teacher-timeline-build`, `teacher-causality-build`, `teacher-assignment` | Tầng dữ liệu Mock API (`js/api.js`), chuẩn hóa `db.json` 3 bộ SGK + 60 câu THPT, Review PR | `feature/02-data-sgk-thpt-exams`, `feature/07-teacher-portal` (PR #2, #7) |
| **PHAN TAT QUAN** (SV3) | `2551271203` | Thành viên | Quản trị viên (3) + Dùng chung: `admin-dashboard`, `admin-user-management`, `admin-config`, `login`, `forgot-password`, `profile`, `settings`, `notifications`, `403`, `404` | Tích hợp điều hướng, RBAC Guard, Kiểm thử trình duyệt 23/23 trang, Phát hành GitHub Pages & Tài liệu | `feature/08-admin-portal-ai`, `feature/09-docs-qa-release` (PR #8, #9) |

## 2. Quy chuẩn bảng Kanban (Cần làm → Đang làm → Chờ review → Hoàn thành)
- **TASK-01:** Thiết kế Design System, bảng màu Daylight Gallery / Midnight Vitrine & tuyển 25 ảnh Wikimedia Commons (SV1 — PR #1 — Hoàn thành).
- **TASK-02:** Chuẩn hóa 9 thực thể `db.json`, ánh xạ 3 bộ SGK GDPT 2018 & 60 câu TN THPT (SV2 — PR #2 — Hoàn thành).
- **TASK-03:** Triển khai 10 trang Khách & Dùng chung + 4 nút Demo Login (SV1 & SV3 — PR #3 — Hoàn thành).
- **TASK-04:** Triển khai Trục thời gian ngang/dọc, Gallery Lightbox & AI-1 (SV1 — PR #4 — Hoàn thành).
- **TASK-05:** Triển khai Đồ thị nhân – quả SVG DAG, chạy truy vết step-by-step & AI-2 (SV1 — PR #5 — Hoàn thành).
- **TASK-06:** Triển khai Phòng thi thử TN THPT 2025 (Phần I + II Đúng/Sai) & Nộp bài tự luận (SV1 — PR #6 — Hoàn thành).
- **TASK-07:** Triển khai 5 trang Giáo viên, chống vòng lặp DAG, chấm bài & AI-3 (SV2 — PR #7 — Hoàn thành).
- **TASK-08:** Triển khai 3 trang Quản trị viên, quản lý tài khoản & cấu hình Mock API (SV3 — PR #8 — Hoàn thành).
- **TASK-09:** Kiểm thử trực quan trình duyệt 23/23 trang, chụp mockups, hoàn thiện docs & phát hành GitHub Pages (SV3 — PR #9 — Hoàn thành).
