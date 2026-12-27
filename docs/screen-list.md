# Bảng Kiểm kê 23 Màn hình (Screen Inventory) — BTL-09

| STT | Vai trò | Màn hình | Tệp | CRUD / Trạng thái | Phụ trách | Trạng thái QA |
| ---: | --- | --- | --- | --- | --- | --- |
| 1 | Khách | Trang chủ Khách (Hero Chronicle Stage) | `index.html` | R / Light & Dark | SV1 | PASS (1440/768/390) |
| 2 | Khách | Preview trục thời gian công khai + 5 câu THPT | `pages/visitor-preview.html` | R / Loading, Empty, Error | SV1 | PASS |
| 3 | Khách | Đăng ký tài khoản | `pages/register.html` | C / Validation | SV1 | PASS |
| 4 | Học sinh | Dashboard tiến độ & biểu đồ SVG | `pages/student-dashboard.html` | R / RBAC Guard | SV1 | PASS |
| 5 | Học sinh | Trục thời gian tương tác + Gallery 25 ảnh + AI-1 | `pages/student-timeline.html` | R, U (readIds) / AI-1 | SV1 | PASS |
| 6 | Học sinh | Sơ đồ nhân – quả SVG + Truy vết + AI-2 | `pages/student-causality.html` | R / Step Walkthrough, AI-2 | SV1 | PASS |
| 7 | Học sinh | Ôn tập & Thi thử TN THPT 2025 (Phần I + II) | `pages/student-quiz.html` | C, R / Timer, Auto-grade | SV1 | PASS |
| 8 | Học sinh | Bài tập tự luận & Nộp bài | `pages/student-submission.html` | C, R, U (Draft/Pending/Graded) | SV1 | PASS |
| 9 | Giáo viên | Dashboard tổng quan lớp & biểu đồ SVG | `pages/teacher-dashboard.html` | R / RBAC Guard | SV2 | PASS |
| 10 | Giáo viên | Quản lý thời kỳ & sự kiện + AI-1 | `pages/teacher-event-manage.html` | C, R, U, Archive/Restore | SV2 | PASS |
| 11 | Giáo viên | Dựng & sắp xếp trục thời gian + Live preview | `pages/teacher-timeline-build.html` | C, R, U, Archive/Restore | SV2 | PASS |
| 12 | Giáo viên | Dựng sơ đồ nhân – quả + Chống vòng lặp DAG + AI-2 | `pages/teacher-causality-build.html` | C, R, Archive / Cycle Check | SV2 | PASS |
| 13 | Giáo viên | Giao bài, chấm phản hồi & AI-3 sinh câu hỏi | `pages/teacher-assignment.html` | C, R, U / AI-3 Approval | SV2 | PASS |
| 14 | Quản trị | Dashboard hệ thống & kiểm toán | `pages/admin-dashboard.html` | R / RBAC Guard | SV3 | PASS |
| 15 | Quản trị | Quản lý tài khoản, vai trò, lớp | `pages/admin-user-management.html` | C, R, U, Disable/Enable | SV3 | PASS |
| 16 | Quản trị | Cấu hình 6 giai đoạn/3 SGK & Mock API | `pages/admin-config.html` | C, R, U, Archive, Sim States | SV3 | PASS |
| 17 | Dùng chung | Đăng nhập + 4 nút Demo 1-click | `pages/login.html` | Auth / Validation | SV1/SV3 | PASS |
| 18 | Dùng chung | Khôi phục mật khẩu | `pages/forgot-password.html` | Validation / 2-step | SV3 | PASS |
| 19 | Dùng chung | Hồ sơ cá nhân | `pages/profile.html` | R, U | SV3 | PASS |
| 20 | Dùng chung | Cài đặt hiển thị (Light/Dark, SGK, Font, Motion) | `pages/settings.html` | U, Reset Seed | SV3 | PASS |
| 21 | Dùng chung | Thông báo học tập & hệ thống | `pages/notifications.html` | R, U (Mark read) | SV3 | PASS |
| 22 | Dùng chung | 403 — Không có quyền truy cập | `pages/403.html` | Error State + Quick Switch | SV3 | PASS |
| 23 | Dùng chung | 404 — Không tìm thấy trang | `pages/404.html` | Error State | SV3 | PASS |
