# Design System — TimeLine · Sử Ký Ngày Nay (`cse122-timeline-teamSuKi`)

> Quy trình 2-pass áp dụng từ `.agents/skills/frontend-design/SKILL.md` và bộ Design Intelligence `.agents/skills/ui-ux-pro-max/SKILL.md` (đã truy vấn trực tiếp `scripts/search.py --design-system`, `--domain typography`, `--domain style`, `--domain color`, `--domain ux`, `--domain chart`).

## 1. Bản sắc Thẩm mỹ & Tự phản biện (2-Pass Anti-Template Critique)

### Chủ đề & Ngôn ngữ vật liệu
- **Tên định hướng:** *Architectural Daylight Gallery × Lam Chàm Chu Đậu × Son Ta Cổ Truyền* (Light Mode) và *Midnight Illuminated Vitrine* (Dark Mode).
- **Cảm hứng quốc tế:** Cấu trúc niên biểu học thuật kết hợp bài luận – hiện vật của *The Met Heilbrunn Timeline of Art History*, trải nghiệm thu phóng sâu ảnh tư liệu của *Rijksmuseum Rijksstudio*, và chiều sâu không gian bảo tàng đêm của *British Museum × Google Arts & Culture (Museum of the World)*.

### Tự phản biện Pass 2 (những gì đã chủ động loại bỏ)
1. **Loại bỏ nền giấy kem ấm `#F4F1EA` + cam đất/terracotta:** Đổi sang tường thạch cao bảo tàng sáng tinh khiết `#F7F8FA` kết hợp mực lam chàm sâu `#0F1E36` và Lam chàm Chu Đậu `#1B3B6F` tạo bản sắc học thuật riêng biệt, không trùng lặp giao diện lịch sử mẫu đại trà.
2. **Loại bỏ template chrome:** Không dùng nhãn ALL-CAPS giãn chữ dày đặc trên mọi tiêu đề, không nối chuỗi meta bằng dấu chấm giữa (`A · B · C`), không gắn `→` vào nhãn nút bấm, không nhấn nghiêng/đổi màu duy nhất một từ giữa tiêu đề.
3. **Kỷ luật điểm nhấn (Spend boldness in one place):** Đỏ son cổ truyền (`#A82024`) chỉ được dùng cho kim niên biểu, mốc bước ngoặt lịch sử và đường dẫn nhân quả đang kích hoạt; toàn bộ phần còn lại giữ kỷ luật sắc độ trung tính – lam chàm.

## 2. Hệ thống Màu sắc (Semantic Tokens — WCAG AA ≥ 4.5:1)

| Token | Light Mode (Daylight Gallery) | Dark Mode (Midnight Vitrine) | Vai trò |
| --- | --- | --- | --- |
| `--bg-canvas` | `#F7F8FA` | `#0B1320` | Nền trang tổng thể |
| `--bg-surface` | `#FFFFFF` | `#131E30` | Bề mặt phiến trưng bày, modal, thẻ nội dung |
| `--bg-subtle` | `#ECEFF4` | `#1C2A42` | Bệ lọc, thanh công cụ, nền phụ |
| `--ink-primary` | `#0F1E36` | `#EEF2F7` | Tiêu đề, nội dung chính (tương phản > 13:1) |
| `--ink-secondary` | `#42526B` | `#9FB0C7` | Chú thích, nhãn phụ, đoạn tóm tắt (tương phản > 6.5:1) |
| `--border-hairline` | `#D5DCE6` | `#253652` | Đường kẻ bảo tàng sắc nét 1px |
| `--brand-indigo` | `#1B3B6F` | `#60A5FA` | Hành động chính, liên kết, tiêu điểm học thuật |
| `--accent-vermilion` | `#A82024` | `#F05252` | Kim niên biểu, mốc bước ngoặt, đường nhân quả nổi bật |
| `--accent-bronze` | `#8F6314` | `#E5B95C` | Huy hiệu chủ đề SGK, phân tầng cấp độ |
| `--status-success` | `#166534` | `#4ADE80` | Hoàn thành, đáp án đúng, đạt chuẩn |
| `--status-warning` | `#9A4E0B` | `#FBBF24` | Sắp đến hạn, chờ duyệt, cần ôn thêm |
| `--status-danger` | `#B91C1C` | `#F87171` | Lỗi dữ liệu, quá hạn, tài khoản vô hiệu |

## 3. Hệ thống Chữ viết (Vietnamese-Native Typography)

- **Display / Tiêu đề & Niên đại:** `Newsreader` (Google Fonts, hỗ trợ đầy đủ `vietnamese`, optical-size 6..72, weight 500–700).
- **UI / Thân bài / Bảng biểu:** `Be Vietnam Pro` (Google Fonts thiết kế tối ưu dấu tiếng Việt, weight 400–700).
- **Số liệu bảng & đồng hồ:** Bật `font-variant-numeric: tabular-nums` cho toàn bộ năm lịch sử, đồng hồ đếm ngược thi thử, điểm số và bảng thống kê.
- **Độ rộng dòng đọc:** Giới hạn `65ch–72ch` cho văn bản lịch sử dài; `line-height: 1.65` cho thân bài.

## 4. Lưới Bố cục, Nhịp Khoảng cách & Trợ năng

- **Container:** Tối đa `1320px`, lề ngang thích ứng `16px` (mobile 390px) → `24px` (tablet 768px) → `32px` (desktop 1440px).
- **Nhịp khoảng cách:** Bội số 4/8px (`--space-1` đến `--space-10`).
- **Break-points kiểm thử bắt buộc:** `390px` (Mobile), `768px` (Tablet), `1024px` (Laptop), `1440px` (Desktop).
- **Pre-delivery Checklist (`ui-ux-pro-max`):**
  - 100% icon bằng SVG nhất quán (0 emoji làm icon điều hướng).
  - Toàn bộ nút/vùng bấm đạt chuẩn tối thiểu `44×44px` trên cảm ứng, có `:focus-visible` rõ nét 2px offset.
  - Mọi biểu đồ & trạng thái không phụ thuộc duy nhất vào màu sắc (luôn kèm nhãn chữ/hình dạng nét).
  - Tôn trọng `@media (prefers-reduced-motion: reduce)` và hỗ trợ chế độ chữ lớn trong `pages/settings.html`.
  - 0 tràn ngang (`overflow-x: clip`), 0 lỗi Console, 0 biến `:root` dư thừa.
