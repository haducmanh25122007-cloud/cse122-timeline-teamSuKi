# Đề xuất Dự án — BTL-09: TimeLine · Sử Ký Ngày Nay

## 1. Thông tin chung
- **Học phần:** Phát triển ứng dụng Web cơ bản (`CSE122-67ANM01`)
- **Đề tài:** BTL-09 — TimeLine: Hệ thống hỗ trợ giảng dạy và học tập môn Lịch sử
- **Nhóm:** Sử Ký Ngày Nay (`VJZUD4`) — Trần Anh Tài (`2551271212`, Nhóm trưởng), Hà Đức Mạnh (`2551271180`), Phan Tất Quân (`2551271203`)

## 2. Ngữ cảnh & Phát biểu vấn đề
Môn Lịch sử THPT theo Chương trình GDPT 2018 yêu cầu học sinh hiểu tiến trình song song giữa Lịch sử Thế giới và Lịch sử Việt Nam, nắm rõ mối quan hệ nhân – quả và đọc hiểu tư liệu lịch sử theo cấu trúc đề thi Tốt nghiệp THPT mới từ năm 2025 (Phần I nhiều lựa chọn + Phần II Đúng/Sai).
- **P1:** Mốc thời gian rời rạc khiến học sinh dễ nhầm niên đại giữa các sự kiện Thế giới và Việt Nam.
- **P2:** Học thuộc lòng mà không thấy mạch nhân – quả giữa chiến trường, ngoại giao và biến động quốc tế.
- **P3:** Giáo viên tốn thời gian tạo học liệu trực quan và chấm bài tự luận, soạn đề Đúng/Sai mới.
- **P4:** Thiếu kho ảnh tư liệu lịch sử thật độ phân giải cao gắn trực tiếp với từng sự kiện và 3 bộ SGK.

## 3. Mục tiêu & Giải pháp
- Xây dựng **23 màn hình** khép kín cho 4 vai trò (Khách 3, Học sinh 5, Giáo viên 5, Quản trị viên 3, Dùng chung 7).
- Ánh xạ chuẩn 100% **6 chủ đề Lịch sử 12 GDPT 2018** trên cả 3 bộ SGK (*Kết nối tri thức*, *Chân trời sáng tạo*, *Cánh diều*).
- Tích hợp 4 phương pháp truyền đạt trực quan (Trục thời gian tương tác, Sơ đồ nhân – quả SVG DAG, Phòng thi TN THPT 2025, Gallery 25 ảnh tư liệu Lightbox) và 3 trợ lý AI mô phỏng có trạng thái thất bại an toàn.
- Kiến trúc Frontend thuần CSE122 (HTML5, CSS3 + Bootstrap 6.0.0-alpha.2, Vanilla ES6+ Modules, Dual Mock API `db.json` + `localStorage`).
