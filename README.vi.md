[English](README.md) | [Tiếng Việt](README.vi.md)

# OpsFlow

[![Phiên bản](https://img.shields.io/badge/phi%C3%AAn%20b%E1%BA%A3n-v1.0.0-0f5e7a)](CHANGELOG.md)
[![Giấy phép: MIT](https://img.shields.io/badge/gi%E1%BA%A5y%20ph%C3%A9p-MIT-047857)](LICENSE)
[![React 19 + TypeScript](https://img.shields.io/badge/React%2019-TypeScript%206-1d4ed8)](frontend/package.json)
[![Vite 8](https://img.shields.io/badge/Vite-8.2-646cff)](frontend/vite.config.ts)
[![CI](https://github.com/KinSred/OpsFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/KinSred/OpsFlow/actions/workflows/ci.yml)

Công cụ đối soát vận đơn và tiền thu hộ COD chạy hoàn toàn trên trình duyệt cho đội ngũ vận hành thương mại điện tử.

Tải lên file xuất đơn hàng nội bộ cùng bảng kê từ GHN, GHTK hoặc ViettelPost ở định dạng CSV hoặc XLSX. OpsFlow tự động nhận diện tên cột, đối soát tiền COD, cước vận chuyển, phụ phí, khối lượng tính cước và trạng thái giao hàng bên trong Web Worker, lưu ghi chú xử lý ngoại lệ ngay trên máy và xuất báo cáo CSV cùng XLSX nhiều trang tính bằng tiếng Việt hoặc tiếng Anh (`EN | VI`).

![Màn hình tổng quan đối soát OpsFlow bằng tiếng Việt](docs/screenshots/dashboard-vi.png)

## Tính năng chính

- **Chuỗi xử lý bằng Web Worker cục bộ**: Đọc và phân tích bảng kê CSV/XLSX dung lượng tới 15 MB ngoài luồng giao diện chính, hỗ trợ UTF-8 BOM. Toàn bộ tệp nằm trên máy của bạn và không bao giờ tải lên máy chủ ngoài.
- **Chuyển đổi giao diện song ngữ tức thì (`EN | VI`)**: Chuyển đồng bộ mọi trang, thẻ KPI, biểu đồ, bước tải file, bộ ghép cột, mô tả sai lệch, hộp thoại ghi chú kiểm toán, thông báo và tiêu đề cột xuất CSV/XLSX giữa tiếng Anh và tiếng Việt (lưu tại khóa `localStorage` `opsflow:locale:v1`).
- **Bộ dữ liệu mẫu chạy nhanh và bảng kê đính kèm**: Nạp ngay bộ dữ liệu 3 hãng vận chuyển (30 đơn nội bộ từ GHN, GHTK, ViettelPost cộng 2 dòng chỉ có trên bảng kê hãng, tạo 32 bản ghi đối soát và 18 ngoại lệ) hoặc từng hãng riêng lẻ, đi kèm 5 tệp `.csv` và `.xlsx` tải xuống trực tiếp trong `frontend/public/samples/`.
- **Quy trình nhập và ghép cột 4 bước**: Kéo thả song song file nội bộ và bảng kê nhà vận chuyển, tự động nhận diện tiêu đề tiếng Việt/tiếng Anh không xung đột, xem trước giá trị mẫu, chỉnh sửa ngưỡng dung sai và chạy đối soát bằng Web Worker.
- **Bộ máy đối soát COD và vận đơn đa quy tắc**: Phát hiện sai lệch tiền COD thu hộ, hụt tiền đối soát thực nhận, chênh lệch cước vận chuyển (lỗi chặn so với trong ngưỡng dung sai), phụ phí ngoài dự kiến, sai lệch khối lượng tính cước (tự chuẩn hóa `kg` sang `gram`), lệch trạng thái giao hàng, đơn thiếu ở từng phía, dòng trùng lặp và khóa đối chiếu thiếu hoặc xung đột.
- **Không gian xử lý ngoại lệ và xuất báo cáo sạch**: Lọc ngoại lệ theo trạng thái xử lý (`Mở`, `Đang kiểm tra`, `Đã xử lý`), nhóm sai lệch, hãng vận chuyển hoặc từ khóa tìm kiếm (hỗ trợ tìm nhanh `Ctrl+K`). Hỗ trợ cập nhật trạng thái hàng loạt, lưu ghi chú kiểm toán từng đơn, xuất CSV có UTF-8 BOM chống chèn công thức bảng tính và xuất XLSX nhiều trang tính (`Tổng hợp`, `Ngoại lệ`, `Tất cả đơn`).

## Ảnh chụp màn hình

| Tổng quan đối soát (Tiếng Anh) | Màn hình ghép cột bảng kê |
| --- | --- |
| ![Giao diện tổng quan OpsFlow tiếng Anh](docs/screenshots/dashboard-en.png) | ![Màn hình tự động ghép cột bảng kê](docs/screenshots/wizard-mapping.png) |

| Không gian xử lý ngoại lệ và ghi chú kiểm toán |
| --- |
| ![Không gian xử lý ngoại lệ](docs/screenshots/exceptions-triage.png) |

## Kiến trúc tổng quan

```mermaid
flowchart LR
    Files["File nội bộ & Bảng kê hãng (CSV / XLSX) hoặc Bộ mẫu nhanh"] --> Worker["Web Worker Parser (PapaParse + SheetJS, hỗ trợ UTF-8 BOM)"]
    Worker --> Mapper["Tự động nhận diện cột (GHN / GHTK / ViettelPost / EN)"]
    Mapper --> Norm["Chuẩn hóa dữ liệu (Mã vận đơn, Tiền VND, Khối lượng g/kg, Trạng thái)"]
    Norm --> Recon["Bộ máy đối soát (COD, Cước phí, Phụ phí, Khối lượng, Trạng thái, Trùng lặp)"]
    Recon --> Store["Zustand Store & localStorage (Lịch sử chạy + Ghi chú + Quy tắc)"]
    Store --> Views["Giao diện song ngữ (Tổng quan, Đối soát mới, Ngoại lệ, Lịch sử & Quy tắc)"]
    Store --> Export["Xuất báo cáo (CSV UTF-8 an toàn + XLSX nhiều trang tính tải lười)"]
```

## Khởi chạy nhanh

### Yêu cầu môi trường

- Node.js `22+` (đã kiểm thử trên Node `24`)
- npm `10+`

### Cài đặt và chạy

```bash
git clone https://github.com/KinSred/OpsFlow.git
cd OpsFlow
cd frontend
npm install
cd ..
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

Để đóng gói và chạy thử bản production cục bộ:

```bash
npm run build
npm run preview
```

### Trải nghiệm một phiên đối soát trong 30 giây

1. **Dùng dữ liệu mẫu nhanh**: Tại màn hình `/`, nhấn **Tổng hợp 3 hãng (30 đơn)** (hoặc chọn riêng mẫu GHN, GHTK, ViettelPost) để nạp ngay dữ liệu cho Tổng quan và Bảng ngoại lệ.
2. **Thử tải tệp thật**: Mở **Đối soát mới** (`/wizard`), tải các file mẫu đi kèm (`internal_data_sample.xlsx` cùng `ghn_statement.csv`, `ghtk_statement.csv` hoặc `viettelpost_statement.xlsx`), tải lên cả hai phía, kiểm tra cột đã tự ghép và chạy đối soát.
3. **Xử lý và xuất báo cáo**: Mở **Xử lý ngoại lệ** (`/exceptions`), lọc theo loại sai lệch hoặc nhà vận chuyển, cập nhật trạng thái (`Mở` / `Đang kiểm tra` / `Đã xử lý`), lưu ghi chú đối chiếu và xuất báo cáo CSV hoặc XLSX nhiều trang tính.

## Quy tắc đối soát mặc định và cấu hình

OpsFlow chạy hoàn toàn phía trình duyệt, không cần máy chủ backend hay biến môi trường. Các ngưỡng dung sai mặc định được định nghĩa trong [`frontend/src/domain/reconciliation/engine.ts`](frontend/src/domain/reconciliation/engine.ts) và có thể tùy chỉnh trực tiếp tại mục **Lịch sử & Quy tắc** (`/history`) hoặc theo từng phiên ở màn hình Đối soát mới (`/wizard`).

### Ngưỡng dung sai mặc định

| Quy tắc | Giá trị mặc định | Cách xử lý |
| --- | --- | --- |
| `cod` | `0 ₫` | Yêu cầu khớp tuyệt đối tiền thu hộ COD và tiền đối soát thực nhận |
| `shippingFee` | `5.000 ₫` | Chênh lệch trong ngưỡng được xếp khớp trong dung sai; vượt ngưỡng sẽ báo lỗi lệch cước |
| `surcharge` | `0 ₫` | Mọi khoản phụ phí phát sinh hoặc sai lệch đều tạo ngoại lệ |
| `weightGrams` / `weightPercent` | `100 g` / `5%` | Cảnh báo sai lệch khối lượng tính cước sau khi quy đổi thống nhất đơn vị `kg` và `g` |
| `deliveryDateDays` | `1 ngày` | Khoảng chênh ngày giao hàng cho phép giữa nội bộ và hãng |

### Khóa lưu trữ trên trình duyệt

| Khóa `localStorage` | Mục đích |
| --- | --- |
| `opsflow:locale:v1` | Lưu ngôn ngữ giao diện đã chọn (`en` hoặc `vi`) |
| `opsflow:sessions:v1` | Lưu lịch sử các phiên đối soát (tối đa 15 phiên), ghi chú xử lý ngoại lệ và quy tắc dung sai mặc định |

## Kiểm thử và cổng chất lượng

Tất cả lệnh kiểm tra đều có thể chạy từ thư mục gốc (`package.json`) hoặc bên trong thư mục `frontend/`:

```bash
npm run lint       # Kiểm tra mã bằng Oxlint trên mã nguồn frontend
npm run typecheck  # Kiểm tra kiểu TypeScript nghiêm ngặt (tsc -b)
npm run test       # Bộ unit test Vitest (5 tệp kiểm thử, 26 bài test)
npm run build      # Kiểm tra TypeScript + đóng gói production bằng Vite
```

Chạy gộp toàn bộ 4 bước kiểm tra:

```bash
npm run check
```

Tạo lại các tệp bảng kê mẫu tất định trong `frontend/public/samples/`:

```bash
npm run samples
```

## Cấu trúc dự án

```text
OpsFlow/
├── .github/workflows/ci.yml      # GitHub Actions CI (Node 24: lint, typecheck, test, build)
├── docs/
│   └── screenshots/              # Ảnh chụp màn hình desktop EN & VI đã xác minh
├── frontend/
│   ├── public/samples/           # Các tệp mẫu nội bộ và bảng kê GHN/GHTK/ViettelPost đi kèm
│   ├── scripts/                  # Script sinh tệp mẫu tất định (generate-samples.mjs)
│   └── src/
│       ├── components/           # Bố cục (sidebar cố định, thanh trên, tìm nhanh) và thành phần UI
│       ├── domain/
│       │   ├── demo/             # Bộ dữ liệu mẫu tổng hợp 3 hãng và từng hãng
│       │   ├── export/           # Bộ xuất CSV an toàn công thức và XLSX nhiều trang tính tải lười
│       │   ├── import/           # Bộ đọc tệp, tự động nhận diện cột VI/EN và chuẩn hóa dữ liệu
│       │   └── reconciliation/   # Bộ máy đối soát COD, cước phí, khối lượng, trạng thái và trùng lặp
│       ├── i18n/                 # Bản dịch EN & VI có kiểm tra kiểu (en.ts, vi.ts, useI18n.ts)
│       ├── pages/                # Tổng quan, Đối soát mới, Ngoại lệ, Lịch sử & Quy tắc
│       ├── store/                # Trạng thái Zustand và lưu phiên cục bộ bằng localStorage
│       └── workers/              # Web Worker nhập tệp CSV/XLSX ngoài luồng chính
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json                  # Bộ lệnh chạy ở thư mục gốc trỏ tới frontend/
├── README.md
└── README.vi.md
```

## Quyền riêng tư và xử lý dữ liệu

- **Xử lý cục bộ hoàn toàn**: Toàn bộ quá trình đọc file, ghép cột, đối soát và tạo file xuất XLSX/CSV diễn ra ngay trên trình duyệt của bạn. Không có dữ liệu đơn hàng, tên người nhận hay số tiền nào được gửi ra máy chủ bên ngoài.
- **Bảo vệ tệp xuất bảng tính**: Tệp CSV xuất ra được gắn UTF-8 BOM để hiển thị đúng tiếng Việt trong Microsoft Excel và tự động vô hiệu hóa tiền tố công thức (`=`, `+`, `-`, `@`).
- **An toàn trên máy dùng chung**: Lịch sử phiên và ghi chú kiểm toán được lưu trong `localStorage` (`opsflow:sessions:v1`). Hãy nhấn **Xóa lịch sử** tại trang `/history` sau khi đối soát dữ liệu nhạy cảm trên máy tính dùng chung.

## Đóng góp và giấy phép

Hoan nghênh mọi đóng góp cho dự án. Đọc [`CONTRIBUTING.md`](CONTRIBUTING.md) trước khi tạo pull request và xem [`CHANGELOG.md`](CHANGELOG.md) để theo dõi ghi chú phát hành.

Phát hành theo [Giấy phép MIT](LICENSE).
