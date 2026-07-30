# Báo Cáo Hoàn Thành Phase 2: Import Pipeline

Dự án: **OpsFlow — Logistics Reconciliation Intelligence**

## 1. Tóm tắt công việc đã hoàn thành
Trong Phase 2, hệ thống **Import Pipeline** đã được xây dựng theo kiến trúc Client-side Demo (nhưng hoàn toàn sẵn sàng cho Backend khi cần thiết). Điểm nổi bật là toàn bộ các tác vụ phân tích file (Parsing), trích xuất Schema và dự đoán trường dữ liệu đều được chạy độc lập thông qua **Web Worker**, không làm gián đoạn trải nghiệm mượt mà của giao diện (Main UI thread).

## 2. Kiến trúc & Logic (Domain modules)
- **ImportEngine Interface**: Thiết kế trừu tượng hỗ trợ cả `ClientImportAdapter` và `ServerImportAdapter`.
- **ClientImportAdapter & Web Worker**:
  - Dùng `papaparse` cho CSV và `xlsx` cho Excel, xử lý hoàn toàn trong Web Worker.
  - Phân tích và trả về metadata (dung lượng, số dòng ước tính, tên sheet).
  - Slice data trả về tối đa 50 dòng Preview để tối ưu hoá bộ nhớ.
- **Column Inference Heuristics**: Thuật toán dự đoán được tách bạch thành một function chuyên dụng không phụ thuộc React, sử dụng regex và alias để tính điểm (Confidence Score) cho các trường như *Mã đơn, Số điện thoại, Phí vận chuyển*.

## 3. Các Giao Diện (UI Components)
1. **Upload Zone**:
   - Giao diện kéo thả hiện đại.
   - Kiểm tra định dạng (`.csv`, `.xlsx`) và dung lượng (giới hạn <10MB cho Demo).
   - Mock thanh progress bar tải dữ liệu.
   - **Tích hợp sẵn 2 file mẫu** (Dữ liệu nội bộ Excel & Bảng kê GHN CSV) để tải về test trực tiếp.
2. **Data Preview**:
   - Trình bày dạng bảng sử dụng `TanStack Table`.
   - Hiển thị rành mạch Metadata của File và Sample Data.
   - Highlight các cell trống (thiếu dữ liệu).
3. **Column Mapping Studio**:
   - Tuân thủ nguyên tắc thiết kế **Bảng với Searchable Dropdown** thay vì Drag & Drop rối rắm.
   - Thể hiện chi tiết: Tên Cột (File), Giá Trị Mẫu, Độ Tin Cậy (Badge Cao/TB/Thấp) và Dropdown chọn trường chuẩn của hệ thống OpsFlow.
   - **Gợi ý thông minh (Auto-suggest)**: Đặt lựa chọn gợi ý lên trên cùng với đánh dấu sao và lý do lựa chọn.
   - **Validation Cảnh Báo**: Cảnh báo tức thời nếu thiếu các trường bắt buộc (`order_code`, `tracking_code`) hoặc trường bị Map lặp.

## 4. Kiểm thử
- Các file mẫu (`internal_data_sample.xlsx` và `carrier_statement_sample.csv`) parse siêu tốc qua Web Worker.
- Gợi ý Mapping hoạt động chuẩn xác: "Phí ship" -> "shipping_fee" (High confidence).
- Không có component nào re-render lãng phí hay bị crash do tải file dung lượng ảo.

---

Sẵn sàng chuyển giao hoặc tiến tới Phase tiếp theo (Chuẩn hóa dữ liệu & So khớp - Normalization & Reconciliation).
