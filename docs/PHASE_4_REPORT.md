# Báo Cáo Hoàn Thành Phase 4: Resolution Flow & Export

Dự án: **OpsFlow — Logistics Reconciliation Intelligence**

## 1. Resolution Flow (Quy trình Xử lý Ngoại lệ)
- Tích hợp thành công chức năng cho phép Kế toán viên tương tác với từng dòng lỗi ở bảng **Exceptions Grid**.
- Hỗ trợ các hành động:
  - **Chấp nhận lệch (Accept)**: Gán nhãn "Đã chấp nhận", thích hợp cho những sai sót nhỏ hoặc đã được xác nhận nội bộ.
  - **Tạo khiếu nại (Dispute)**: Gán nhãn "Đang khiếu nại", đánh dấu dòng dữ liệu cần đối soát bồi thường với bên vận chuyển.
- Trạng thái được lưu trong Zustand Store (cơ chế In-memory cho Demo) qua dictionary `resolutionMap` tối ưu O(1) time complexity.
- Có đầy đủ các **Filter Tabs** (Tất cả, Chưa xử lý, Đã chấp nhận, Đang khiếu nại) cho phép lọc nhanh các dòng ngoại lệ.

## 2. Báo cáo & Kết xuất dữ liệu (Export)
- Ứng dụng chức năng **Xuất Excel** sử dụng `SheetJS`.
- File tải về (`OpsFlow_Reconciliation_Report.xlsx`) bao gồm 2 sheet rõ ràng:
  - **Sheet 1 (Tổng hợp)**: Điểm tâm quan trọng như Tổng số đơn, Số đơn khớp, Số đơn lỗi.
  - **Sheet 2 (Ngoại lệ)**: Export đầy đủ các cột Mã đơn, Vấn đề, Lệch bao nhiêu và đặc biệt là đính kèm **Trạng thái xử lý cuối cùng**.

## 3. Real-time Metrics Dashboard (Cập nhật Tổng quan)
- Màn hình Dashboard không còn tĩnh nữa mà đã được Binding trực tiếp vào `reconResults` của Store.
- Mỗi khi thực hiện một phiên đối soát mới, 4 chỉ số chính lập tức phản chiếu số thực:
  - Tổng đơn hàng trong phiên.
  - Số đơn có ngoại lệ thực tế.
  - Tổng số tiền chênh lệch.
  - Tỷ lệ hoàn thành xử lý (động tính toán dựa trên số action đã chọn ở màn hình Exceptions).

## 4. Bổ sung File Mẫu Carrier Đa Dạng
- Viết kịch bản tự sinh các tệp bảng kê (Carrier Statement) đa định dạng, giả định 3 bên vận chuyển thông dụng nhất:
  - **GHN**: `.csv`, Mã vận đơn, Cân nặng (gram).
  - **GHTK**: `.csv`, Mã vận đơn, Cân nặng (kg).
  - **Viettel Post**: `.xlsx`, Mã bưu gửi.
- Các file mẫu đều được chủ động chèn các lỗi (COD, Shipping Fee, Status Mismatch, Missing Order) để làm kịch bản test độ nhạy bén của Reconciliation Engine.
