# Báo Cáo Hoàn Thành Phase 3: Normalization & Reconciliation Engine

Dự án: **OpsFlow — Logistics Reconciliation Intelligence**

## 1. Kiến trúc State (DRY Components)
- Đã refactor thành công các component `UploadZone`, `DataPreview`, `ColumnMappingStudio` thành các **Dumb Component** nhận data từ props, giúp dễ dàng tái sử dụng.
- Zustand store (`useImportStore`) được chia thành 2 session độc lập: `internal` và `carrier`. Mọi thao tác mapping, preview hay parse của 2 luồng hoàn toàn không xung đột với nhau.

## 2. Normalization Module
- Chuẩn hóa dữ liệu thô ngay trong Web Worker:
  - Loại bỏ dấu phẩy, chữ "VND" để lấy số thuần (`shipping_fee`, `cod_amount`).
  - Canonicalize trạng thái (ví dụ: `Đang giao`, `In Transit` -> `in_transit`).

## 3. Reconciliation Engine (Thuật toán đối soát)
- Viết bằng Type-safe engine (`src/domain/reconciliation/engine.ts`).
- Thực hiện chặt chẽ quy tắc đối soát gồm 7 bước:
  1. Phát hiện trùng lặp nội bộ (`DUPLICATE_INTERNAL_ORDER`).
  2. Phát hiện trùng lặp bảng kê (`DUPLICATE_CARRIER_ROW`).
  3. Exact match qua `tracking_code`, fallback qua `order_code`.
  4. Quản lý xung đột khi 2 key trỏ đến 2 dòng khác nhau (`CONFLICTING_MATCH_KEYS`).
  5. Phát hiện thiếu dòng (`MISSING_IN_CARRIER_STATEMENT`, `MISSING_IN_INTERNAL_DATA`).
  6. So sánh tài chính phân mảng: `COD_MISMATCH`, `SHIPPING_FEE_MISMATCH`. Có áp dụng cấu hình dung sai (Tolerance) như 5.000 VNĐ cho phí ship.
  7. So sánh trạng thái (`STATUS_MISMATCH`).

## 4. Wizard & Exceptions Grid
- Luồng 8 bước của Wizard đã được hoàn thiện. 
- Màn hình kết quả đã được kết nối với output của Web Worker, truyền chính xác các struct Issue bao gồm Loại lỗi (Severity), Giải thích tiếng Việt, và Đề xuất hành động ra giao diện lưới TanStack Table (`Exceptions Grid`).
