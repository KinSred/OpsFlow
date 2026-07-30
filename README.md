# OpsFlow — Logistics Reconciliation Intelligence

> **Lưu ý:** Dự án này hiện đang trong quá trình phát triển (Under Development). Đây là phiên bản Demo Client-side tập trung vào giao diện và luồng xử lý dữ liệu (Portfolio-grade).

OpsFlow là công cụ giúp doanh nghiệp nhập dữ liệu giao nhận từ Excel/CSV, chuẩn hóa và đối soát tự động với bảng kê của các đối tác vận chuyển (GHN, GHTK, Viettel Post...) mà không cần phải sửa file thủ công trước khi tải lên.

## Các tính năng chính (Demo Mode)

- **Import Pipeline bằng Web Worker:** Parse Excel/CSV lớn ngay trên trình duyệt mà không gây block giao diện.
- **Auto-Mapping bằng Heuristic Engine:** Tự động nhận diện và ghép nối cột dữ liệu nội bộ và bảng kê.
- **Reconciliation Engine:**
  - Phát hiện lỗi thiếu đơn hàng, trùng lặp.
  - So khớp tiền COD, phí vận chuyển (hỗ trợ cấu hình dung sai / tolerance).
  - Chuẩn hóa trạng thái đơn hàng để phát hiện sai lệch trạng thái.
- **Resolution Flow & Export:**
  - Lưới dữ liệu (Exceptions Grid) cho phép phân tích và tương tác xử lý ngoại lệ (Chấp nhận / Khiếu nại).
  - Kết xuất báo cáo cuối cùng ra file Excel với đầy đủ sheet Tổng hợp và Chi tiết.
- **Dashboard Real-time:** Phản ánh dữ liệu trực tiếp từ quá trình đối soát.

## Hướng dẫn sử dụng cơ bản

Dự án được xây dựng với Vite + React + TypeScript + Tailwind CSS.

### Cài đặt và chạy

1. Cài đặt các dependencies trong thư mục `frontend`:
   ```bash
   cd frontend
   npm install
   ```

2. Khởi chạy máy chủ phát triển (Development Server):
   ```bash
   npm run dev
   ```

3. Mở trình duyệt tại `http://localhost:5173`.

### Thử nghiệm Đối soát (Demo)

1. Ở sidebar, chọn **Đối soát mới** (hoặc nút "Đối soát mới" ở Dashboard).
2. Khi hệ thống yêu cầu tải dữ liệu nội bộ, bạn có thể click nút **Tải file mẫu** ở cuối vùng kéo thả để lấy file `internal_data_sample.xlsx` và upload.
3. Ghép nối cột (có thể giữ nguyên vì hệ thống đã tự ghép đúng).
4. Ở bước tải bảng kê nhà vận chuyển, bạn tiếp tục tải các file bảng kê mẫu (GHN, GHTK, Viettel Post) được cung cấp sẵn ở bên dưới vùng kéo thả.
5. Tiến hành chạy đối soát và xem kết quả ở **Exceptions Grid**.
6. Tại Exceptions Grid, thử tương tác "Chấp nhận" / "Khiếu nại", sau đó click **Xuất Excel** để lấy báo cáo.

---
*Dự án thuộc Portfolio cá nhân.*
