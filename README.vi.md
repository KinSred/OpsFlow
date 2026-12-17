[English](README.md) | [Tiếng Việt](README.vi.md)

# EzRecon
*(Thuộc hệ sinh thái [EzManager](https://ezmanager.info.vn/) · trước đây là OpsFlow)*

[![Phiên bản](https://img.shields.io/badge/phi%C3%AAn%20b%E1%BA%A3n-v1.2.0-4338ca)](CHANGELOG.md)
[![Hệ sinh thái](https://img.shields.io/badge/EzManager-Ecosystem-1d4ed8)](https://ezmanager.info.vn/)
[![Bản chạy thử](https://img.shields.io/badge/ch%E1%BA%A1y%20th%E1%BB%AD-GitHub%20Pages-0284c7)](https://kinsred.github.io/ez-recon/)
[![Giấy phép: MIT](https://img.shields.io/badge/gi%E1%BA%A5y%20ph%C3%A9p-MIT-047857)](LICENSE)
[![React 19 + TypeScript](https://img.shields.io/badge/React%2019-TypeScript%206-1d4ed8)](frontend/package.json)
[![Vite 8.4](https://img.shields.io/badge/Vite-8.4-646cff)](frontend/vite.config.ts)
[![CI](https://github.com/KinSred/ez-recon/actions/workflows/ci.yml/badge.svg)](https://github.com/KinSred/ez-recon/actions/workflows/ci.yml)

Công cụ đối soát vận đơn và tiền thu hộ COD chạy hoàn toàn trên trình duyệt cho đội ngũ vận hành thương mại điện tử.

**Trải nghiệm bản demo trực tuyến:** [https://kinsred.github.io/ez-recon/](https://kinsred.github.io/ez-recon/) (xử lý hoàn toàn trên trình duyệt của bạn; tệp bảng kê không bao giờ rời khỏi máy).

Tải lên file xuất đơn hàng nội bộ cùng một hoặc nhiều bảng kê từ **GHN**, **GHTK**, **ViettelPost**, **J&T Express** hoặc **SPX Express** ở định dạng `.csv` hoặc `.xlsx`. **EzRecon** tự động bỏ qua các dòng tiêu đề banner của nhà vận chuyển, nhận diện cột tiếng Việt và tiếng Anh, đối soát tiền COD, tiền đối soát thực nhận, cước vận chuyển, phụ phí, khối lượng tính cước, ngày giao hàng và trạng thái trong Web Worker, lưu phiên làm việc cùng hồ sơ ghép cột trong IndexedDB, tạo mẫu khiếu nại theo hãng chỉ bằng một lần bấm và xuất báo cáo CSV an toàn công thức cùng XLSX nhiều trang tính bằng ExcelJS theo ngôn ngữ tiếng Việt hoặc tiếng Anh (`EN | VI`).

![Màn hình tổng quan đối soát EzRecon bằng tiếng Việt](docs/screenshots/dashboard-vi.png)

## Tính năng chính

- **Chuỗi xử lý ExcelJS không lỗ hổng CVE & Web Worker**: Đọc tệp `.csv` và `.xlsx` dung lượng tới 15 MB ngoài luồng giao diện chính bằng PapaParse và `exceljs` (`0 High / 0 Critical` theo `npm audit --audit-level=high`). Tệp nhị phân cũ `.xls` (Excel 97-2003) bị chặn kèm thông báo bảo mật rõ ràng hướng dẫn dùng `.xlsx` hoặc `.csv`. Tệp không bao giờ rời khỏi trình duyệt.
- **Tự động phát hiện dòng tiêu đề & chọn trang tính**: Quét tối đa 20 dòng đầu của tệp `.xlsx` và `.csv` qua `detectHeaderRow()` để tự động bỏ qua dòng tiêu đề/banner trên bảng kê nhà vận chuyển Việt Nam, đồng thời cho phép chọn trang tính hoặc chỉnh dòng tiêu đề ngay trong quy trình nhập tệp.
- **Tải gộp nhiều bảng kê vận chuyển (5 hãng lớn tại Việt Nam)**: Đưa vào hàng đợi, ghép cột và gộp đồng thời nhiều tệp từ **GHN**, **GHTK**, **ViettelPost**, **J&T Express (`JT`)** và **SPX Express (`SPX`)** trong một phiên đối soát duy nhất, bổ sung bộ bí danh tên cột của Sapo, KiotViet, Haravan và Shopee.
- **Giao diện song ngữ tức thì (`EN | VI`) & bộ mẫu 5 hãng**: Chuyển đồng bộ mọi trang, thẻ KPI, biểu đồ, bước tải file, danh sách ghép cột, giải thích sai lệch, mẫu khiếu nại, thông báo và tiêu đề báo cáo xuất giữa tiếng Việt và tiếng Anh (`ezrecon:locale:v1`, tự đọc tương thích khóa cũ `opsflow:locale:v1`). Tích hợp bộ mẫu nhanh 5 hãng (`40` đơn nội bộ + `2` dòng chỉ có trên bảng kê hãng = `42` bản ghi đối soát: `18` khớp tuyệt đối, `3` trong dung sai được tách riêng, `21` đơn ngoại lệ / `22` lỗi chặn) cùng 7 tệp mẫu tải về trong `frontend/public/samples/`.
- **Bộ máy đối soát chuẩn kế toán**: Tính chênh lệch có dấu (`hãng - nội bộ`: số âm = thiếu tiền / hãng nợ shop, số dương = thu thừa / tính cước cao hơn), tách riêng ghi chú trong dung sai (`isWithinTolerance: true`) khỏi số lỗi chặn và tổng lệch tài chính, tách `COD_REMITTANCE_MISMATCH` khỏi `COD_MISMATCH` để tránh cộng trùng, so sánh phụ phí nội bộ, chuẩn hóa khối lượng `kg`/`g` và ngày đa định dạng (`DD/MM/YYYY`, `YYYY-MM-DD`, ISO, số serial Excel) cho quy tắc `DELIVERY_DATE_MISMATCH`, đồng thời phát hiện đơn thiếu và dòng trùng.
- **Lưu trữ IndexedDB & Hồ sơ ghép cột tái sử dụng**: Lưu tối đa 30 phiên đối soát, ghi chú xử lý ngoại lệ, quy tắc dung sai tùy chỉnh và Hồ sơ ghép cột (`lưu`, `áp dụng`, `xóa`) trong IndexedDB (`opsflow-db`, giữ nguyên tên kho để bảo toàn dữ liệu cũ), tự động di chuyển phiên v1.0 cũ từ `localStorage` (`opsflow:sessions:v1`) và hiện cảnh báo rõ ràng nếu lưu trữ trình duyệt gặp lỗi.
- **Xử lý ngoại lệ, phân trang, mẫu khiếu nại 1 chạm & xuất ExcelJS định dạng sẵn**: Phân trang bảng Tổng hợp đơn và bảng Ngoại lệ (`25 / 50 / 100` dòng/trang), bật/tắt ghi chú trong dung sai mà không làm sai lệch số lỗi chặn, sao chép nội dung khiếu nại gom theo từng hãng chỉ bằng một lần bấm, và xuất CSV UTF-8 BOM an toàn công thức hoặc tệp XLSX 3 trang tính bằng ExcelJS tải lười (`Tổng hợp`, `Ngoại lệ`, `Tất cả đơn` có tiêu đề `#4338CA`, cố định dòng đầu, bộ lọc tự động và định dạng VND / `+/-`).

## Ảnh chụp màn hình

| Tổng quan đối soát (Tiếng Anh) | Ghép cột đa hãng & tự nhận diện dòng tiêu đề |
| --- | --- |
| ![Giao diện tổng quan EzRecon tiếng Anh](docs/screenshots/dashboard-en.png) | ![Màn hình ghép cột đa hãng và chọn trang tính của EzRecon](docs/screenshots/wizard-mapping.png) |

| Không gian xử lý ngoại lệ & chênh lệch có dấu | Tạo mẫu khiếu nại hãng vận chuyển 1 chạm |
| --- | --- |
| ![Không gian xử lý ngoại lệ EzRecon](docs/screenshots/exceptions-triage.png) | ![Hộp thoại mẫu khiếu nại hãng vận chuyển EzRecon](docs/screenshots/claim-draft.png) |

## Kiến trúc tổng quan

```mermaid
flowchart LR
    Files["File nội bộ + Nhiều bảng kê hãng (CSV / XLSX) hoặc Mẫu 5 hãng"] --> Worker["Web Worker Parser (PapaParse + ExcelJS, Chặn .xls cũ)"]
    Worker --> Detect["Chọn trang tính & Tự nhận diện dòng tiêu đề (20 dòng đầu)"]
    Detect --> Mapper["Tự ghép cột & Hồ sơ ghép cột đã lưu (GHN/GHTK/VTP/JT/SPX)"]
    Mapper --> Norm["Chuẩn hóa dữ liệu (Mã vận đơn, VND, Khối lượng g/kg, Ngày đa định dạng, Trạng thái)"]
    Norm --> Recon["Bộ máy đối soát (COD/Đối soát/Cước có dấu, Phụ phí, Ngày giao, Tách dung sai)"]
    Recon --> Store["Zustand Store & IndexedDB opsflow-db (30 phiên, Ghi chú, Hồ sơ, Quy tắc)"]
    Store --> Views["Giao diện song ngữ + Phân trang (Tổng quan, Đối soát mới, Ngoại lệ, Lịch sử & Quy tắc)"]
    Store --> Export["Mẫu khiếu nại + CSV an toàn công thức + XLSX 3 trang tính ExcelJS"]
```

## Khởi chạy nhanh

### Dùng ngay trên trình duyệt (Không cần cài đặt)

Mở trực tiếp bản triển khai tĩnh trên GitHub Pages tại [https://kinsred.github.io/ez-recon/](https://kinsred.github.io/ez-recon/).

### Yêu cầu môi trường (Phát triển cục bộ)

- Node.js `22+` (đã kiểm thử trên Node `24`)
- npm `10+`

### Cài đặt và chạy cục bộ

```bash
git clone https://github.com/KinSred/ez-recon.git
cd ez-recon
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

Để đóng gói cho đường dẫn con như GitHub Pages:

```bash
VITE_BASE_PATH=/ez-recon/ VITE_SITE_URL=https://kinsred.github.io/ez-recon npm run build
```

### Trải nghiệm một phiên đối soát trong 30 giây

1. **Dùng dữ liệu mẫu 5 hãng**: Tại màn hình `/`, nhấn **Tổng hợp 5 hãng (40 đơn)** (hoặc chọn riêng GHN, GHTK, ViettelPost, J&T Express, SPX Express) để nạp ngay KPI tổng quan, bảng chênh lệch có dấu theo hãng và danh sách ngoại lệ.
2. **Thử tải gộp nhiều bảng kê thật**: Mở **Đối soát mới** (`/wizard`), tải các tệp mẫu đi kèm (`internal_data_sample.xlsx` cùng `ghn_statement.csv`, `viettelpost_statement.xlsx`, `jt_statement.csv`, `spx_statement.csv`), kéo thả nhiều bảng kê cùng lúc, xem EzRecon tự nhận diện tiêu đề ở Dòng 5 và chuyển 2 trang tính trên `viettelpost_statement.xlsx`, lưu một Hồ sơ ghép cột rồi chạy gộp trên Web Worker.
3. **Xử lý, tạo khiếu nại và xuất báo cáo**: Mở **Xử lý ngoại lệ** (`/exceptions`), kiểm tra chênh lệch có dấu và tùy chọn hiển thị ghi chú dung sai, cập nhật trạng thái (`Mở` / `Đang kiểm tra` / `Đã xử lý`) kèm ghi chú kiểm toán, nhấn **Mẫu khiếu nại** để sao chép nội dung gửi hãng, và xuất báo cáo CSV hoặc XLSX ExcelJS định dạng sẵn.

## Quy tắc đối soát mặc định và cấu hình

EzRecon chạy hoàn toàn phía trình duyệt, không cần máy chủ backend hay biến môi trường. Các ngưỡng dung sai mặc định được định nghĩa trong [`frontend/src/domain/reconciliation/engine.ts`](frontend/src/domain/reconciliation/engine.ts) và có thể chỉnh sửa tại mục **Lịch sử & Quy tắc** (`/history`) hoặc theo từng phiên ở màn hình Đối soát mới (`/wizard`).

### Ngưỡng dung sai mặc định

| Quy tắc | Giá trị mặc định | Cách xử lý |
| --- | --- | --- |
| `cod` | `0 ₫` | Yêu cầu khớp tuyệt đối tiền thu hộ COD và tiền đối soát thực nhận (`totalRemittanceVariance` theo dõi tách biệt) |
| `shippingFee` | `5.000 ₫` | Chênh lệch trong ngưỡng tạo ghi chú dung sai tách riêng; vượt ngưỡng sẽ tạo lỗi lệch cước chặn |
| `surcharge` | `0 ₫` | So sánh phụ phí của hãng với cột `surcharge` nội bộ và báo ngoại lệ khi có chênh lệch |
| `weightGrams` / `weightPercent` | `100 g` / `5%` | Cảnh báo sai lệch khối lượng tính cước sau khi quy đổi thống nhất đơn vị `kg` và `g` |
| `deliveryDateDays` | `1 ngày` | Chuẩn hóa ngày `DD/MM/YYYY`, `YYYY-MM-DD`, ISO, số Excel và báo `DELIVERY_DATE_MISMATCH` khi vượt ngưỡng |

### Kiến trúc lưu trữ trên trình duyệt

| Kho lưu trữ / Khóa | Mục đích |
| --- | --- |
| IndexedDB `opsflow-db` (bảng `kv`) | Lưu tối đa 30 phiên đối soát, phiên đang mở, ghi chú xử lý ngoại lệ, quy tắc dung sai và Hồ sơ ghép cột đã lưu (giữ nguyên tên kho để nâng cấp mượt không mất dữ liệu) |
| `localStorage` `ezrecon:locale:v1` | Lưu ngôn ngữ giao diện đã chọn (`en` hoặc `vi`), tự đọc tương thích từ khóa cũ `opsflow:locale:v1` |
| `localStorage` `opsflow:sessions:v1` | Khóa cũ của bản v1.0, tự động di chuyển sang IndexedDB `opsflow-db` ngay lần mở đầu tiên |

## Kiểm thử và cổng chất lượng

GitHub Actions CI (`.github/workflows/ci.yml`) chạy kiểm tra lỗ hổng bảo mật, lint, kiểu nghiêm ngặt, unit test và build production trên mọi lượt push và pull request. Quy trình `.github/workflows/pages.yml` đóng gói với `VITE_BASE_PATH=/ez-recon/` và triển khai lên GitHub Pages.

Chạy toàn bộ kiểm tra cục bộ từ thư mục gốc (`package.json`) hoặc bên trong `frontend/`:

```bash
npm --prefix frontend audit --audit-level=high  # 0 lỗ hổng mức Cao / Nghiêm trọng
npm run lint                                    # Kiểm tra mã bằng Oxlint trên mã nguồn frontend
npm run typecheck                               # Kiểm tra kiểu TypeScript nghiêm ngặt (tsc -b)
npm run test                                    # Bộ unit test Vitest (7 tệp kiểm thử, 43 bài test)
npm run build                                   # Kiểm tra TypeScript + đóng gói production bằng Vite
```

Chạy gộp lint, typecheck, unit test và build:

```bash
npm run check
```

Tạo lại cả 7 tệp bảng kê mẫu tất định trong `frontend/public/samples/` bằng ExcelJS:

```bash
npm run samples
```

## Cấu trúc dự án

```text
ez-recon/
├── .github/
│   ├── ISSUE_TEMPLATE/           # Mẫu báo lỗi và đề xuất tính năng
│   ├── workflows/
│   │   ├── ci.yml                # GitHub Actions CI (Node 24: audit, lint, typecheck, test, build)
│   │   └── pages.yml             # Tự động đóng gói và triển khai GitHub Pages (/ez-recon/)
│   ├── dependabot.yml            # Tự động gom nhóm cập nhật gói npm và GitHub Actions hằng tuần
│   └── pull_request_template.md
├── docs/
│   └── screenshots/              # Ảnh chụp màn hình desktop EN & VI đã xác minh (EzRecon R1 Deep Indigo)
├── frontend/
│   ├── public/
│   │   ├── 404.html              # Chuyển hướng đường dẫn sâu SPA cho GitHub Pages
│   │   ├── manifest.webmanifest  # PWA manifest, favicon, bộ biểu tượng ứng dụng & thẻ OG 1200x630
│   │   └── samples/              # 7 tệp mẫu đi kèm (nội bộ + GHN/GHTK/VTP/JT/SPX/tổng hợp)
│   ├── scripts/                  # Script sinh tệp mẫu tất định bằng ExcelJS (generate-samples.mjs)
│   └── src/
│       ├── components/           # Bố cục (sidebar, thanh trên, tìm nhanh), phân trang, tải đa tệp, UI
│       ├── domain/
│       │   ├── demo/             # Bộ dữ liệu mẫu tổng hợp 5 hãng và từng hãng riêng
│       │   ├── export/           # Bộ xuất CSV an toàn, XLSX ExcelJS định dạng sẵn và Mẫu khiếu nại
│       │   ├── import/           # Bộ đọc ExcelJS/CSV, tự nhận diện tiêu đề, bí danh hãng và chuẩn hóa
│       │   └── reconciliation/   # Bộ máy đối soát lệch có dấu, tách dung sai, ngày giao và trùng lặp
│       ├── i18n/                 # Bản dịch EN & VI có kiểm tra kiểu (en.ts, vi.ts, useI18n.ts)
│       ├── pages/                # Tổng quan, Đối soát mới, Ngoại lệ, Lịch sử & Quy tắc
│       ├── store/                # Trạng thái Zustand, IndexedDB opsflow-db và Hồ sơ ghép cột
│       └── workers/              # Web Worker nhập đa tệp CSV/XLSX ngoài luồng chính
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── package.json                  # Bộ lệnh chạy ở thư mục gốc trỏ tới frontend/
├── README.md
└── README.vi.md
```

## Quyền riêng tư và xử lý dữ liệu

- **Xử lý cục bộ hoàn toàn**: Toàn bộ quá trình đọc file, phát hiện dòng tiêu đề, ghép cột, đối soát, tạo mẫu khiếu nại và xuất ExcelJS/CSV diễn ra ngay trên trình duyệt của bạn. Không có dữ liệu đơn hàng, tên người nhận hay số tiền nào được gửi ra máy chủ bên ngoài.
- **Bảo mật bảng tính và tệp xuất**: EzRecon dùng `exceljs` không lỗ hổng CVE thay cho `xlsx`, chặn tệp nhị phân cũ `.xls`, gắn UTF-8 BOM cho tệp CSV để hiển thị đúng tiếng Việt trong Microsoft Excel và vô hiệu hóa tiền tố công thức (`=`, `+`, `-`, `@`) trên cả ô CSV và XLSX.
- **An toàn trên máy dùng chung**: Lịch sử phiên, ghi chú kiểm toán và hồ sơ ghép cột được lưu cục bộ trong IndexedDB (`opsflow-db`). Hãy nhấn **Xóa lịch sử** tại trang `/history` sau khi đối soát dữ liệu nhạy cảm trên máy tính dùng chung.

## Đóng góp và giấy phép

Hoan nghênh mọi đóng góp cho dự án. Đọc [`CONTRIBUTING.md`](CONTRIBUTING.md) trước khi tạo pull request và xem [`CHANGELOG.md`](CHANGELOG.md) để theo dõi ghi chú phát hành.

Phát hành theo [Giấy phép MIT](LICENSE).

## Hệ sinh thái EzManager

| Sản phẩm | Mô tả | Liên kết |
| --- | --- | --- |
| **EzManager Hub** | Cổng thông tin chính thức và tổng quan hệ sinh thái phần mềm | [ezmanager.info.vn](https://ezmanager.info.vn/) |
| **EzResort** | Nền tảng vận hành khu nghỉ dưỡng, khách sạn và lưu trú | [ezresort.info.vn](https://ezresort.info.vn/) |
| **EzPOS** | Phần mềm bán hàng desktop hoạt động ưu tiên ngoại tuyến | [github.com/KinSred/ezpos-app](https://github.com/KinSred/ezpos-app) |
| **EzArrivals** | Tiện ích theo dõi chuyến bay đến sân bay | [arrivals.io.vn](https://arrivals.io.vn/) |
| **EzDistribution** | Giải pháp vận hành bán sỉ B2B và quản lý kho hàng | Hệ sinh thái EzManager (triển khai trực tiếp) |
| **EzBook** | Nền tảng vận hành đặt sân và lịch hẹn | [github.com/KinSred/ez-book](https://github.com/KinSred/ez-book) |
| **EzRecon** | Công cụ đối soát vận đơn & tiền COD cục bộ trên trình duyệt *(kho mã này)* | [github.com/KinSred/ez-recon](https://github.com/KinSred/ez-recon) · [Bản chạy thử](https://kinsred.github.io/ez-recon/) |
| **EzQuant** | Hệ thống giao dịch thuật toán, kiểm thử lịch sử và quản trị rủi ro | [github.com/KinSred/ez-quant](https://github.com/KinSred/ez-quant) |
