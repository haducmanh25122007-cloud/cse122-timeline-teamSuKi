# Báo cáo Khai báo Sử dụng Công cụ AI (AI Usage Disclosure — BTL-09 §21)

## 1. Công cụ hỗ trợ đã sử dụng
- **Google Antigravity (Gemini):** Hỗ trợ rà soát kiến trúc giao diện theo 2 skill `frontend-design` & `ui-ux-pro-max`, kiểm tra cú pháp HTML5/CSS3/ES6+, đối chiếu mục lục 3 bộ SGK GDPT 2018 và thực thi kiểm thử trình duyệt trực quan trên 23 trang.
- **Trình duyệt tích hợp (`browser`) & `ui-ux-pro-max` script:** Kiểm định trực quan ảnh tư liệu lịch sử gốc trên Wikimedia Commons và xác minh không lỗi tràn ngang/console trên Chrome.

## 2. Phân định minh bạch phần hỗ trợ AI và phần sinh viên kiểm chứng, làm chủ
- **Kiểm định nội dung học thuật:** Toàn bộ 25 mốc sự kiện Thế giới & Việt Nam, 26 liên kết nhân – quả và 60 câu hỏi đề thi TN THPT (Phần I + Phần II Đúng/Sai) đều được đối chiếu lại bằng `tests/verify-data.mjs` (kiểm tra khóa ngoại, chu trình DAG bằng thuật toán Kahn, cân bằng phân bố đáp án A/B/C/D).
- **Kiểm định trực quan ảnh:** Đã chủ động loại bỏ các ảnh có watermark lưu trữ hoặc độ phân giải dưới 800px (như ảnh San Francisco có watermark UN Photo, ảnh 28/8 có dấu đỏ lưu trữ) và thay bằng bản Wikimedia Commons sạch 1024–1280px.
- **Lỗi phát hiện & tự chỉnh sửa qua QA:**
  1. Bảng 6 cột ở `admin-config.html` bị cắt cột `Thao tác` khi đặt cạnh form bên phải → tự chỉnh lại thành bố cục bảng rộng 100% đặt phía trên biểu mẫu.
  2. Đồ thị SVG 25 nút ở `student-causality.html` bị thu nhỏ khi dùng `viewBox` tự co → tự chuyển sang vùng cuộn 1:1 sắc nét `.causality-scroll-pane` tự căn giữa vào nút đang chọn và tăng `colGap` lên `336px`.
  3. Quy tắc AI-1 ánh xạ mốc năm `1010` nhầm về Chủ đề 1 → tự bổ sung nhánh phân loại truyền thống Đại Việt/Thăng Long về Chủ đề 3.

## 3. Phân biệt tính năng Mô phỏng (Mock) vs Thật
- **Thật trên Frontend:** Định tuyến đa trang 23 màn hình, RBAC 4 vai trò (`enforceRole` → `403.html`), CRUD + Lưu trữ/Khôi phục lưu bền vững trong `localStorage` hoặc `json-server`, thuật toán chống vòng lặp DAG bằng DFS (`createsCycle`), chấm điểm tự động đề thi TN THPT 2025 chuẩn thang `0.1 / 0.25 / 0.5 / 1.0`, vẽ biểu đồ SVG động và Lightbox thu phóng sâu.
- **Mô phỏng (Mock):** 3 tính năng AI (`js/modules/ai-engine.js`: AI-1, AI-2, AI-3) sử dụng bộ quy tắc lịch sử và thuật toán duyệt đồ thị cục bộ thay cho gọi API LLM trả phí, kèm công tắc mô phỏng trạng thái lỗi/không chắc chắn để kiểm thử trải nghiệm phục hồi (`Thử lại / Chỉnh sửa / Bỏ qua / Dùng thủ công`).
