import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import ExcelJS from "exceljs"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const samplesDir = path.resolve(__dirname, "../public/samples")
fs.mkdirSync(samplesDir, { recursive: true })

function toCsv(headers, rows) {
  const escape = (val) => {
    if (val === null || val === undefined) return ""
    const s = String(val)
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n") + "\n"
}

const internalOrders = [
  // GHN (10 orders)
  { orderCode: "SO-2401", trackingCode: "GHN-240901", carrier: "GHN", recipient: "Nguyễn Minh Anh", phone: "0903112201", address: "128 Lê Lợi, Quận 1, TP.HCM", status: "Đã giao hàng", cod: 480000, weight: 650, fee: 28000, surcharge: 0, deliveryDate: "08/12/2026" },
  { orderCode: "SO-2402", trackingCode: "GHN-240902", carrier: "GHN", recipient: "Trần Quốc Bảo", phone: "0908223302", address: "45 Nguyễn Trãi, Quận 5, TP.HCM", status: "Đã giao hàng", cod: 720000, weight: 1200, fee: 35000, surcharge: 0, deliveryDate: "08/12/2026" },
  { orderCode: "SO-2403", trackingCode: "GHN-240903", carrier: "GHN", recipient: "Lê Thị Thu Hà", phone: "0912334403", address: "210 Điện Biên Phủ, Bình Thạnh, TP.HCM", status: "Hoàn hàng", cod: 0, weight: 450, fee: 24000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2404", trackingCode: "GHN-240904", carrier: "GHN", recipient: "Phạm Đức Huy", phone: "0934445504", address: "88 Võ Văn Tần, Quận 3, TP.HCM", status: "Đã giao hàng", cod: 1250000, weight: 900, fee: 32000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2405", trackingCode: "GHN-240905", carrier: "GHN", recipient: "Hoàng Ngọc Lan", phone: "0975556605", address: "14 Phan Xích Long, Phú Nhuận, TP.HCM", status: "Đã giao hàng", cod: 350000, weight: 500, fee: 25000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2406", trackingCode: "GHN-240906", carrier: "GHN", recipient: "Vũ Thanh Tùng", phone: "0986667706", address: "302 Cộng Hòa, Tân Bình, TP.HCM", status: "Đang giao", cod: 640000, weight: 800, fee: 29000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2407", trackingCode: "GHN-240907", carrier: "GHN", recipient: "Đặng Mỹ Linh", phone: "0909778807", address: "55 Nguyễn Văn Linh, Quận 7, TP.HCM", status: "Đã giao hàng", cod: 890000, weight: 1100, fee: 34000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2408", trackingCode: "GHN-240908", carrier: "GHN", recipient: "Bùi Gia Khang", phone: "0918889908", address: "19 Hai Bà Trưng, Hoàn Kiếm, Hà Nội", status: "Đã giao hàng", cod: 540000, weight: 700, fee: 36000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2409", trackingCode: "GHN-240909", carrier: "GHN", recipient: "Đỗ Khánh Vy", phone: "0949990009", address: "72 Cầu Giấy, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 410000, weight: 400, fee: 32000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2410", trackingCode: "GHN-240910", carrier: "GHN", recipient: "Ngô Hải Đăng", phone: "0961001110", address: "105 Láng Hạ, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 960000, weight: 1350, fee: 41000, surcharge: 0, deliveryDate: "11/12/2026" },

  // GHTK (10 orders)
  { orderCode: "SO-2411", trackingCode: "GHTK-882101", carrier: "GHTK", recipient: "Dương Thảo Nhi", phone: "0902112211", address: "64 Xã Đàn, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 315000, weight: 500, fee: 26000, surcharge: 0, deliveryDate: "08/12/2026" },
  { orderCode: "SO-2412", trackingCode: "GHTK-882102", carrier: "GHTK", recipient: "Lý Hoàng Nam", phone: "0913223312", address: "29 Nguyễn Chí Thanh, Ba Đình, Hà Nội", status: "Đã giao hàng", cod: 590000, weight: 850, fee: 30000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2413", trackingCode: "GHTK-882103", carrier: "GHTK", recipient: "Trịnh Phương Thảo", phone: "0924334413", address: "184 Thái Hà, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 1120000, weight: 800, fee: 32000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2414", trackingCode: "GHTK-882104", carrier: "GHTK", recipient: "Mai Văn Quân", phone: "0935445514", address: "42 Trần Duy Hưng, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 275000, weight: 400, fee: 24000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2415", trackingCode: "GHTK-882105", carrier: "GHTK", recipient: "Phan Kim Ngân", phone: "0946556615", address: "90 Bạch Mai, Hai Bà Trưng, Hà Nội", status: "Đã giao hàng", cod: 1450000, weight: 1500, fee: 42000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2416", trackingCode: "GHTK-882106", carrier: "GHTK", recipient: "Tô Minh Triết", phone: "0957667716", address: "12 Nguyễn Văn Cừ, Long Biên, Hà Nội", status: "Đang giao", cod: 430000, weight: 600, fee: 28000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2417", trackingCode: "GHTK-882107", carrier: "GHTK", recipient: "Hồ Bảo Trâm", phone: "0968778817", address: "77 Lê Duẩn, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 680000, weight: 950, fee: 36000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2418", trackingCode: "GHTK-882108", carrier: "GHTK", recipient: "Châu Tuấn Kiệt", phone: "0979889918", address: "215 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng", status: "Đã giao hàng", cod: 820000, weight: 1200, fee: 38000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2419", trackingCode: "GHTK-882109", carrier: "GHTK", recipient: "Lương Bích Ngọc", phone: "0981990019", address: "31 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", status: "Hoàn hàng", cod: 0, weight: 500, fee: 29000, surcharge: 0, deliveryDate: "12/12/2026" },
  { orderCode: "SO-2420", trackingCode: "GHTK-882110", carrier: "GHTK", recipient: "Cao Hữu Phước", phone: "0992001120", address: "58 Hùng Vương, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 510000, weight: 700, fee: 33000, surcharge: 0, deliveryDate: "12/12/2026" },

  // ViettelPost (10 orders)
  { orderCode: "SO-2421", trackingCode: "VTP-551401", carrier: "ViettelPost", recipient: "Nguyễn Tấn Phát", phone: "0901113321", address: "18 Đường 3/2, Ninh Kiều, Cần Thơ", status: "Đã giao hàng", cod: 620000, weight: 750, fee: 34000, surcharge: 0, deliveryDate: "08/12/2026" },
  { orderCode: "SO-2422", trackingCode: "VTP-551402", carrier: "ViettelPost", recipient: "Trần Thanh Hằng", phone: "0912224422", address: "94 Trần Hưng Đạo, Nha Trang, Khánh Hòa", status: "Đã giao hàng", cod: 945000, weight: 1100, fee: 39000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2423", trackingCode: "VTP-551403", carrier: "ViettelPost", recipient: "Lê Quốc Vinh", phone: "0923335523", address: "52 Lê Hồng Phong, Ngô Quyền, Hải Phòng", status: "Đã giao hàng", cod: 380000, weight: 500, fee: 31000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2424", trackingCode: "VTP-551404", carrier: "ViettelPost", recipient: "Phạm Thu Trang", phone: "0934446624", address: "140 Quang Trung, TP. Vinh, Nghệ An", status: "Đã giao hàng", cod: 760000, weight: 1000, fee: 37000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2425", trackingCode: "VTP-551405", carrier: "ViettelPost", recipient: "Võ Đình Khoa", phone: "0945557725", address: "27 Hùng Vương, TP. Huế, Thừa Thiên Huế", status: "Đã giao hàng", cod: 495000, weight: 650, fee: 33000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2426", trackingCode: "VTP-551406", carrier: "ViettelPost", recipient: "Đinh Quỳnh Anh", phone: "0956668826", address: "83 Yersin, Thủ Dầu Một, Bình Dương", status: "Đã giao hàng", cod: 530000, weight: 600, fee: 27000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2427", trackingCode: "VTP-551407", carrier: "ViettelPost", recipient: "Trương Công Minh", phone: "0967779927", address: "112 Đồng Khởi, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 410000, weight: 450, fee: 26000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2428", trackingCode: "VTP-551408", carrier: "ViettelPost", recipient: "Nguyễn Thị Hồng Nhung", phone: "0978880028", address: "66 Nguyễn Ái Quốc, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 1380000, weight: 1400, fee: 42000, surcharge: 0, deliveryDate: "12/12/2026" },
  { orderCode: "SO-2429", trackingCode: "VTP-551409", carrier: "ViettelPost", recipient: "Huỳnh Nhật Tân", phone: "0989991129", address: "15 Ba Cu, TP. Vũng Tàu, Bà Rịa - Vũng Tàu", status: "Đang giao", cod: 290000, weight: 400, fee: 28000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2430", trackingCode: "VTP-551410", carrier: "ViettelPost", recipient: "Đoàn Khánh Linh", phone: "0991002230", address: "102 Phan Đình Phùng, Đà Lạt, Lâm Đồng", status: "Đã giao hàng", cod: 840000, weight: 950, fee: 40000, surcharge: 0, deliveryDate: "12/12/2026" },

  // J&T Express (5 orders)
  { orderCode: "SO-2431", trackingCode: "JT-901201", carrier: "JT", recipient: "Nguyễn Hoàng Phúc", phone: "0904115531", address: "212 Pasteur, Quận 3, TP.HCM", status: "Đã giao hàng", cod: 460000, weight: 550, fee: 27000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2432", trackingCode: "JT-901202", carrier: "JT", recipient: "Trần Ngọc Bích", phone: "0915226632", address: "76 Cách Mạng Tháng 8, Quận 10, TP.HCM", status: "Đã giao hàng", cod: 710000, weight: 900, fee: 31000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2433", trackingCode: "JT-901203", carrier: "JT", recipient: "Lê Anh Tuấn", phone: "0926337733", address: "15 Trần Phú, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 580000, weight: 700, fee: 33000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2434", trackingCode: "JT-901204", carrier: "JT", recipient: "Phạm Minh Châu", phone: "0937448834", address: "108 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ", status: "Đã giao hàng", cod: 1180000, weight: 1250, fee: 38000, surcharge: 10000, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2435", trackingCode: "JT-901205", carrier: "JT", recipient: "Đặng Quốc Việt", phone: "0948559935", address: "39 Lê Lợi, TP. Huế, Thừa Thiên Huế", status: "Đã giao hàng", cod: 340000, weight: 450, fee: 26000, surcharge: 0, deliveryDate: "12/12/2026" },

  // SPX Express (5 orders)
  { orderCode: "SO-2436", trackingCode: "SPXVN-662101", carrier: "SPX", recipient: "Vũ Thị Mai Phương", phone: "0959661136", address: "402 Hoàng Diệu, Quận 4, TP.HCM", status: "Đã giao hàng", cod: 295000, weight: 400, fee: 22000, surcharge: 0, deliveryDate: "09/12/2026" },
  { orderCode: "SO-2437", trackingCode: "SPXVN-662102", carrier: "SPX", recipient: "Hoàng Gia Huy", phone: "0961772237", address: "89 Trương Định, Hai Bà Trưng, Hà Nội", status: "Đã giao hàng", cod: 865000, weight: 1050, fee: 30000, surcharge: 0, deliveryDate: "10/12/2026" },
  { orderCode: "SO-2438", trackingCode: "SPXVN-662103", carrier: "SPX", recipient: "Bùi Thanh Thảo", phone: "0972883338", address: "122 Nguyễn Thái Học, Ba Đình, Hà Nội", status: "Đã giao hàng", cod: 420000, weight: 500, fee: 24000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2439", trackingCode: "SPXVN-662104", carrier: "SPX", recipient: "Ngô Tấn Tài", phone: "0983994439", address: "51 Phan Châu Trinh, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 670000, weight: 850, fee: 29000, surcharge: 0, deliveryDate: "11/12/2026" },
  { orderCode: "SO-2440", trackingCode: "SPXVN-662105", carrier: "SPX", recipient: "Trịnh Ngọc Hân", phone: "0994005540", address: "204 Lý Thường Kiệt, Quận 11, TP.HCM", status: "Đã giao hàng", cod: 515000, weight: 650, fee: 25000, surcharge: 0, deliveryDate: "12/12/2026" },
]

function styleHeaderRow(row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } }
  row.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F5E7A" },
  }
  row.alignment = { vertical: "middle" }
}

async function generateSamples() {
  // 1. Write internal_data_sample.xlsx via ExcelJS
  const internalWb = new ExcelJS.Workbook()
  internalWb.creator = "OpsFlow"
  const internalWs = internalWb.addWorksheet("Đơn hàng nội bộ")
  const internalHeaders = [
    "Mã đơn hàng",
    "Mã vận đơn",
    "Đơn vị vận chuyển",
    "Tên người nhận",
    "Số điện thoại",
    "Địa chỉ giao",
    "Trạng thái",
    "Tiền thu hộ (COD)",
    "Khối lượng (gram)",
    "Phí vận chuyển dự kiến",
    "Phụ phí dự kiến",
    "Ngày giao dự kiến",
  ]
  const intHeaderRow = internalWs.addRow(internalHeaders)
  styleHeaderRow(intHeaderRow)

  for (const o of internalOrders) {
    internalWs.addRow([
      o.orderCode,
      o.trackingCode,
      o.carrier,
      o.recipient,
      o.phone,
      o.address,
      o.status,
      o.cod,
      o.weight,
      o.fee,
      o.surcharge,
      o.deliveryDate,
    ])
  }
  internalWs.columns.forEach((col, i) => {
    col.width = Math.max(16, (internalHeaders[i]?.length ?? 14) + 4)
  })
  await internalWb.xlsx.writeFile(path.join(samplesDir, "internal_data_sample.xlsx"))

  // 2. GHN statement CSV
  const ghnHeaders = [
    "Mã Vận Đơn GHN",
    "Mã Đơn Hàng Khách Hàng",
    "Tiền Thu Hộ (COD)",
    "Phí Giao Hàng",
    "Phụ Phí",
    "Tiền Đối Soát",
    "Trạng Thái Đơn Hàng",
    "Cân Nặng (gram)",
    "Ngày Giao",
  ]
  const ghnRows = internalOrders
    .filter((o) => o.carrier === "GHN" && o.orderCode !== "SO-2410")
    .map((o) => {
      let cod = o.cod
      let fee = o.fee
      let surcharge = o.surcharge
      let status = o.status === "Đã giao hàng" ? "Giao thành công" : o.status === "Hoàn hàng" ? "Trả hàng" : o.status
      let weight = o.weight

      if (o.orderCode === "SO-2402") fee = o.fee + 18000
      if (o.orderCode === "SO-2403") status = "Đang luân chuyển"
      if (o.orderCode === "SO-2404") cod = o.cod - 85000
      if (o.orderCode === "SO-2407") fee = o.fee + 3000

      const remittance = cod > 0 ? cod - fee - surcharge : 0
      return {
        "Mã Vận Đơn GHN": o.trackingCode,
        "Mã Đơn Hàng Khách Hàng": o.orderCode,
        "Tiền Thu Hộ (COD)": cod,
        "Phí Giao Hàng": fee,
        "Phụ Phí": surcharge,
        "Tiền Đối Soát": remittance,
        "Trạng Thái Đơn Hàng": status,
        "Cân Nặng (gram)": weight,
        "Ngày Giao": o.deliveryDate,
      }
    })

  ghnRows.push({
    "Mã Vận Đơn GHN": "GHN-249999",
    "Mã Đơn Hàng Khách Hàng": "SO-2499",
    "Tiền Thu Hộ (COD)": 450000,
    "Phí Giao Hàng": 31000,
    "Phụ Phí": 0,
    "Tiền Đối Soát": 419000,
    "Trạng Thái Đơn Hàng": "Giao thành công",
    "Cân Nặng (gram)": 600,
    "Ngày Giao": "11/12/2026",
  })
  fs.writeFileSync(path.join(samplesDir, "ghn_statement.csv"), "\uFEFF" + toCsv(ghnHeaders, ghnRows), "utf8")

  // 3. GHTK statement CSV (weight in kg)
  const ghtkHeaders = [
    "Mã ĐH",
    "Mã KH",
    "Tiền COD",
    "Phí Ship",
    "Phụ phí",
    "Tiền thực nhận",
    "Trạng thái ĐH",
    "Cân nặng (kg)",
    "Ngày giao",
  ]
  const ghtkRows = internalOrders
    .filter((o) => o.carrier === "GHTK" && o.orderCode !== "SO-2420")
    .map((o) => {
      let cod = o.cod
      let fee = o.fee
      let surcharge = o.surcharge
      let status = o.status === "Đã giao hàng" ? "Đã giao" : o.status
      let weightKg = o.weight / 1000

      if (o.orderCode === "SO-2412") fee = o.fee + 4000
      if (o.orderCode === "SO-2413") {
        surcharge = 22000
        weightKg = 1.4
      }
      if (o.orderCode === "SO-2415") cod = o.cod - 120000
      if (o.orderCode === "SO-2418") fee = o.fee + 16500

      const remittance = cod > 0 ? cod - fee - surcharge : 0
      return {
        "Mã ĐH": o.trackingCode,
        "Mã KH": o.orderCode,
        "Tiền COD": cod,
        "Phí Ship": fee,
        "Phụ phí": surcharge,
        "Tiền thực nhận": remittance,
        "Trạng thái ĐH": status,
        "Cân nặng (kg)": weightKg,
        "Ngày giao": o.deliveryDate,
      }
    })

  ghtkRows.push({
    "Mã ĐH": "GHTK-889901",
    "Mã KH": "SO-2498",
    "Tiền COD": 390000,
    "Phí Ship": 27000,
    "Phụ phí": 0,
    "Tiền thực nhận": 363000,
    "Trạng thái ĐH": "Đã giao",
    "Cân nặng (kg)": 0.55,
    "Ngày giao": "11/12/2026",
  })
  fs.writeFileSync(path.join(samplesDir, "ghtk_statement.csv"), "\uFEFF" + toCsv(ghtkHeaders, ghtkRows), "utf8")

  // 4. ViettelPost statement XLSX with realistic Vietnamese banner rows + multi-sheet workbook
  const vtpHeaders = [
    "Mã bưu gửi",
    "Mã tham chiếu",
    "Số tiền thu hộ",
    "Cước phí",
    "Phụ phí",
    "Tiền chuyển khoản",
    "Trạng thái",
    "Trọng lượng (gram)",
    "Ngày phát thành công",
  ]
  const vtpRows = internalOrders
    .filter((o) => o.carrier === "ViettelPost" && o.orderCode !== "SO-2430")
    .map((o) => {
      let cod = o.cod
      let fee = o.fee
      let surcharge = o.surcharge
      let status = o.status === "Đã giao hàng" ? "Phát thành công" : o.status
      let remittance = cod > 0 ? cod - fee - surcharge : 0

      if (o.orderCode === "SO-2422") {
        cod = o.cod - 45000
        remittance = cod - fee
      }
      if (o.orderCode === "SO-2424") {
        fee = o.fee + 14000
        remittance = cod - fee
      }
      if (o.orderCode === "SO-2426") status = "Giao thất bại"
      if (o.orderCode === "SO-2428") remittance = cod - fee - 35000

      return {
        "Mã bưu gửi": o.trackingCode,
        "Mã tham chiếu": o.orderCode,
        "Số tiền thu hộ": cod,
        "Cước phí": fee,
        "Phụ phí": surcharge,
        "Tiền chuyển khoản": remittance,
        "Trạng thái": status,
        "Trọng lượng (gram)": o.weight,
        "Ngày phát thành công": o.deliveryDate,
      }
    })

  const vtpWb = new ExcelJS.Workbook()
  vtpWb.creator = "ViettelPost Export (Sample)"

  // Sheet 1: Realistic Vietnamese banner rows on rows 1-4, real table header on row 5 (index 4)
  const vtpDetailWs = vtpWb.addWorksheet("Chi tiết đối soát")
  const titleRow = vtpDetailWs.addRow(["TỔNG CÔNG TY CỔ PHẦN BƯU CHÍNH VIETTEL (VIETTELPOST)"])
  titleRow.font = { bold: true, size: 13 }
  const subtitleRow = vtpDetailWs.addRow(["BẢNG KÊ ĐỐI SOÁT TIỀN THU HỘ COD & CƯỚC VẬN CHUYỂN"])
  subtitleRow.font = { bold: true, size: 11 }
  vtpDetailWs.addRow(["Khách hàng: Cửa hàng Minh Anh · Kỳ đối soát: 01/12/2026 - 15/12/2026"])
  vtpDetailWs.addRow([]) // blank separator row before real table header

  const vtpHeaderRow = vtpDetailWs.addRow(vtpHeaders)
  styleHeaderRow(vtpHeaderRow)
  for (const row of vtpRows) {
    vtpDetailWs.addRow(vtpHeaders.map((h) => row[h]))
  }
  vtpDetailWs.columns.forEach((col, i) => {
    col.width = Math.max(16, (vtpHeaders[i]?.length ?? 14) + 4)
  })

  // Sheet 2: Period summary sheet to demonstrate multi-sheet selection in Wizard
  const vtpSummaryWs = vtpWb.addWorksheet("Tổng hợp kỳ")
  const sumHead = vtpSummaryWs.addRow(["Chỉ tiêu", "Giá trị"])
  styleHeaderRow(sumHead)
  const totalVtpCod = vtpRows.reduce((s, r) => s + Number(r["Số tiền thu hộ"]), 0)
  const totalVtpFee = vtpRows.reduce((s, r) => s + Number(r["Cước phí"]), 0)
  const totalVtpRemit = vtpRows.reduce((s, r) => s + Number(r["Tiền chuyển khoản"]), 0)
  vtpSummaryWs.addRow(["Số vận đơn đối soát", vtpRows.length])
  vtpSummaryWs.addRow(["Tổng tiền thu hộ COD (VND)", totalVtpCod])
  vtpSummaryWs.addRow(["Tổng cước vận chuyển (VND)", totalVtpFee])
  vtpSummaryWs.addRow(["Tổng tiền chuyển khoản (VND)", totalVtpRemit])
  vtpSummaryWs.getColumn(1).width = 32
  vtpSummaryWs.getColumn(2).width = 20

  await vtpWb.xlsx.writeFile(path.join(samplesDir, "viettelpost_statement.xlsx"))

  // 5. J&T Express statement CSV
  const jtHeaders = [
    "Mã vận đơn J&T",
    "Mã đơn hàng shop",
    "Tiền thu hộ COD",
    "Cước vận chuyển",
    "Phụ phí",
    "Tiền thực nhận",
    "Trạng thái giao hàng",
    "Trọng lượng (gram)",
    "Ngày ký nhận",
  ]
  const jtRows = internalOrders
    .filter((o) => o.carrier === "JT")
    .map((o) => {
      let cod = o.cod
      let fee = o.fee
      let surcharge = o.surcharge
      let deliveryDate = o.deliveryDate
      if (o.orderCode === "SO-2432") cod = o.cod + 30000
      if (o.orderCode === "SO-2433") deliveryDate = "14/12/2026"
      if (o.orderCode === "SO-2434") surcharge = 28000
      const remittance = cod > 0 ? cod - fee - surcharge : 0
      return {
        "Mã vận đơn J&T": o.trackingCode,
        "Mã đơn hàng shop": o.orderCode,
        "Tiền thu hộ COD": cod,
        "Cước vận chuyển": fee,
        "Phụ phí": surcharge,
        "Tiền thực nhận": remittance,
        "Trạng thái giao hàng": "Ký nhận thành công",
        "Trọng lượng (gram)": o.weight,
        "Ngày ký nhận": deliveryDate,
      }
    })
  fs.writeFileSync(path.join(samplesDir, "jt_statement.csv"), "\uFEFF" + toCsv(jtHeaders, jtRows), "utf8")

  // 6. SPX Express statement CSV
  const spxHeaders = [
    "SPX Tracking Number",
    "Order SN",
    "COD Amount",
    "Actual Shipping Fee",
    "Extra Fee",
    "Net Payout",
    "Delivery Status",
    "Billed Weight",
    "Completed Time",
  ]
  const spxRows = internalOrders
    .filter((o) => o.carrier === "SPX" && o.orderCode !== "SO-2440")
    .map((o) => {
      let cod = o.cod
      let fee = o.fee
      const surcharge = o.surcharge
      if (o.orderCode === "SO-2437") cod = o.cod - 65000
      if (o.orderCode === "SO-2438") fee = o.fee + 2500
      if (o.orderCode === "SO-2439") fee = o.fee + 15000
      const remittance = cod > 0 ? cod - fee - surcharge : 0
      return {
        "SPX Tracking Number": o.trackingCode,
        "Order SN": o.orderCode,
        "COD Amount": cod,
        "Actual Shipping Fee": fee,
        "Extra Fee": surcharge,
        "Net Payout": remittance,
        "Delivery Status": "Delivered",
        "Billed Weight": o.weight,
        "Completed Time": o.deliveryDate,
      }
    })
  fs.writeFileSync(path.join(samplesDir, "spx_statement.csv"), "\uFEFF" + toCsv(spxHeaders, spxRows), "utf8")

  // 7. Combined multi-carrier English-header sample CSV
  const combinedHeaders = [
    "tracking_code",
    "order_code",
    "carrier",
    "status",
    "cod_amount",
    "shipping_fee",
    "surcharge",
    "cod_remittance",
    "weight",
    "delivery_date",
  ]
  const statusEn = (s) => {
    if (
      s === "Giao thành công" ||
      s === "Đã giao" ||
      s === "Phát thành công" ||
      s === "Đã giao hàng" ||
      s === "Ký nhận thành công" ||
      s === "Delivered"
    ) {
      return "Delivered"
    }
    if (s === "Đang giao" || s === "Đang luân chuyển") return "In Transit"
    if (s === "Trả hàng" || s === "Hoàn hàng") return "Returned"
    if (s === "Giao thất bại") return "Delivery Failed"
    return s
  }

  const combinedRows = [
    ...ghnRows.map((r) => ({
      tracking_code: r["Mã Vận Đơn GHN"],
      order_code: r["Mã Đơn Hàng Khách Hàng"],
      carrier: "GHN",
      status: statusEn(r["Trạng Thái Đơn Hàng"]),
      cod_amount: r["Tiền Thu Hộ (COD)"],
      shipping_fee: r["Phí Giao Hàng"],
      surcharge: r["Phụ Phí"],
      cod_remittance: r["Tiền Đối Soát"],
      weight: r["Cân Nặng (gram)"],
      delivery_date: r["Ngày Giao"],
    })),
    ...ghtkRows.map((r) => ({
      tracking_code: r["Mã ĐH"],
      order_code: r["Mã KH"],
      carrier: "GHTK",
      status: statusEn(r["Trạng thái ĐH"]),
      cod_amount: r["Tiền COD"],
      shipping_fee: r["Phí Ship"],
      surcharge: r["Phụ phí"],
      cod_remittance: r["Tiền thực nhận"],
      weight: Math.round(Number(r["Cân nặng (kg)"]) * 1000),
      delivery_date: r["Ngày giao"],
    })),
    ...vtpRows.map((r) => ({
      tracking_code: r["Mã bưu gửi"],
      order_code: r["Mã tham chiếu"],
      carrier: "ViettelPost",
      status: statusEn(r["Trạng thái"]),
      cod_amount: r["Số tiền thu hộ"],
      shipping_fee: r["Cước phí"],
      surcharge: r["Phụ phí"],
      cod_remittance: r["Tiền chuyển khoản"],
      weight: r["Trọng lượng (gram)"],
      delivery_date: r["Ngày phát thành công"],
    })),
    ...jtRows.map((r) => ({
      tracking_code: r["Mã vận đơn J&T"],
      order_code: r["Mã đơn hàng shop"],
      carrier: "JT",
      status: statusEn(r["Trạng thái giao hàng"]),
      cod_amount: r["Tiền thu hộ COD"],
      shipping_fee: r["Cước vận chuyển"],
      surcharge: r["Phụ phí"],
      cod_remittance: r["Tiền thực nhận"],
      weight: r["Trọng lượng (gram)"],
      delivery_date: r["Ngày ký nhận"],
    })),
    ...spxRows.map((r) => ({
      tracking_code: r["SPX Tracking Number"],
      order_code: r["Order SN"],
      carrier: "SPX",
      status: statusEn(r["Delivery Status"]),
      cod_amount: r["COD Amount"],
      shipping_fee: r["Actual Shipping Fee"],
      surcharge: r["Extra Fee"],
      cod_remittance: r["Net Payout"],
      weight: r["Billed Weight"],
      delivery_date: r["Completed Time"],
    })),
  ]

  fs.writeFileSync(
    path.join(samplesDir, "carrier_statement_sample.csv"),
    "\uFEFF" + toCsv(combinedHeaders, combinedRows),
    "utf8"
  )

  console.log(
    `Generated samples in ${samplesDir}: internal(${internalOrders.length}), ghn(${ghnRows.length}), ghtk(${ghtkRows.length}), vtp(${vtpRows.length}), jt(${jtRows.length}), spx(${spxRows.length}), combined(${combinedRows.length})`
  )
}

generateSamples().catch((err) => {
  console.error("Failed to generate sample files:", err)
  process.exit(1)
})
