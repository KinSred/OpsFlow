import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import * as XLSX from "xlsx"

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
  { orderCode: "SO-2401", trackingCode: "GHN-240901", carrier: "GHN", recipient: "Nguyễn Minh Anh", phone: "0903112201", address: "128 Lê Lợi, Quận 1, TP.HCM", status: "Đã giao hàng", cod: 480000, weight: 650, fee: 28000 },
  { orderCode: "SO-2402", trackingCode: "GHN-240902", carrier: "GHN", recipient: "Trần Quốc Bảo", phone: "0908223302", address: "45 Nguyễn Trãi, Quận 5, TP.HCM", status: "Đã giao hàng", cod: 720000, weight: 1200, fee: 35000 },
  { orderCode: "SO-2403", trackingCode: "GHN-240903", carrier: "GHN", recipient: "Lê Thị Thu Hà", phone: "0912334403", address: "210 Điện Biên Phủ, Bình Thạnh, TP.HCM", status: "Hoàn hàng", cod: 0, weight: 450, fee: 24000 },
  { orderCode: "SO-2404", trackingCode: "GHN-240904", carrier: "GHN", recipient: "Phạm Đức Huy", phone: "0934445504", address: "88 Võ Văn Tần, Quận 3, TP.HCM", status: "Đã giao hàng", cod: 1250000, weight: 900, fee: 32000 },
  { orderCode: "SO-2405", trackingCode: "GHN-240905", carrier: "GHN", recipient: "Hoàng Ngọc Lan", phone: "0975556605", address: "14 Phan Xích Long, Phú Nhuận, TP.HCM", status: "Đã giao hàng", cod: 350000, weight: 500, fee: 25000 },
  { orderCode: "SO-2406", trackingCode: "GHN-240906", carrier: "GHN", recipient: "Vũ Thanh Tùng", phone: "0986667706", address: "302 Cộng Hòa, Tân Bình, TP.HCM", status: "Đang giao", cod: 640000, weight: 800, fee: 29000 },
  { orderCode: "SO-2407", trackingCode: "GHN-240907", carrier: "GHN", recipient: "Đặng Mỹ Linh", phone: "0909778807", address: "55 Nguyễn Văn Linh, Quận 7, TP.HCM", status: "Đã giao hàng", cod: 890000, weight: 1100, fee: 34000 },
  { orderCode: "SO-2408", trackingCode: "GHN-240908", carrier: "GHN", recipient: "Bùi Gia Khang", phone: "0918889908", address: "19 Hai Bà Trưng, Hoàn Kiếm, Hà Nội", status: "Đã giao hàng", cod: 540000, weight: 700, fee: 36000 },
  { orderCode: "SO-2409", trackingCode: "GHN-240909", carrier: "GHN", recipient: "Đỗ Khánh Vy", phone: "0949990009", address: "72 Cầu Giấy, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 410000, weight: 400, fee: 32000 },
  { orderCode: "SO-2410", trackingCode: "GHN-240910", carrier: "GHN", recipient: "Ngô Hải Đăng", phone: "0961001110", address: "105 Láng Hạ, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 960000, weight: 1350, fee: 41000 },

  // GHTK (10 orders)
  { orderCode: "SO-2411", trackingCode: "GHTK-882101", carrier: "GHTK", recipient: "Dương Thảo Nhi", phone: "0902112211", address: "64 Xã Đàn, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 315000, weight: 500, fee: 26000 },
  { orderCode: "SO-2412", trackingCode: "GHTK-882102", carrier: "GHTK", recipient: "Lý Hoàng Nam", phone: "0913223312", address: "29 Nguyễn Chí Thanh, Ba Đình, Hà Nội", status: "Đã giao hàng", cod: 590000, weight: 850, fee: 30000 },
  { orderCode: "SO-2413", trackingCode: "GHTK-882103", carrier: "GHTK", recipient: "Trịnh Phương Thảo", phone: "0924334413", address: "184 Thái Hà, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 1120000, weight: 800, fee: 32000 },
  { orderCode: "SO-2414", trackingCode: "GHTK-882104", carrier: "GHTK", recipient: "Mai Văn Quân", phone: "0935445514", address: "42 Trần Duy Hưng, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 275000, weight: 400, fee: 24000 },
  { orderCode: "SO-2415", trackingCode: "GHTK-882105", carrier: "GHTK", recipient: "Phan Kim Ngân", phone: "0946556615", address: "90 Bạch Mai, Hai Bà Trưng, Hà Nội", status: "Đã giao hàng", cod: 1450000, weight: 1500, fee: 42000 },
  { orderCode: "SO-2416", trackingCode: "GHTK-882106", carrier: "GHTK", recipient: "Tô Minh Triết", phone: "0957667716", address: "12 Nguyễn Văn Cừ, Long Biên, Hà Nội", status: "Đang giao", cod: 430000, weight: 600, fee: 28000 },
  { orderCode: "SO-2417", trackingCode: "GHTK-882107", carrier: "GHTK", recipient: "Hồ Bảo Trâm", phone: "0968778817", address: "77 Lê Duẩn, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 680000, weight: 950, fee: 36000 },
  { orderCode: "SO-2418", trackingCode: "GHTK-882108", carrier: "GHTK", recipient: "Châu Tuấn Kiệt", phone: "0979889918", address: "215 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng", status: "Đã giao hàng", cod: 820000, weight: 1200, fee: 38000 },
  { orderCode: "SO-2419", trackingCode: "GHTK-882109", carrier: "GHTK", recipient: "Lương Bích Ngọc", phone: "0981990019", address: "31 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", status: "Hoàn hàng", cod: 0, weight: 500, fee: 29000 },
  { orderCode: "SO-2420", trackingCode: "GHTK-882110", carrier: "GHTK", recipient: "Cao Hữu Phước", phone: "0992001120", address: "58 Hùng Vương, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 510000, weight: 700, fee: 33000 },

  // ViettelPost (10 orders)
  { orderCode: "SO-2421", trackingCode: "VTP-551401", carrier: "ViettelPost", recipient: "Nguyễn Tấn Phát", phone: "0901113321", address: "18 Đường 3/2, Ninh Kiều, Cần Thơ", status: "Đã giao hàng", cod: 620000, weight: 750, fee: 34000 },
  { orderCode: "SO-2422", trackingCode: "VTP-551402", carrier: "ViettelPost", recipient: "Trần Thanh Hằng", phone: "0912224422", address: "94 Trần Hưng Đạo, Nha Trang, Khánh Hòa", status: "Đã giao hàng", cod: 945000, weight: 1100, fee: 39000 },
  { orderCode: "SO-2423", trackingCode: "VTP-551403", carrier: "ViettelPost", recipient: "Lê Quốc Vinh", phone: "0923335523", address: "52 Lê Hồng Phong, Ngô Quyền, Hải Phòng", status: "Đã giao hàng", cod: 380000, weight: 500, fee: 31000 },
  { orderCode: "SO-2424", trackingCode: "VTP-551404", carrier: "ViettelPost", recipient: "Phạm Thu Trang", phone: "0934446624", address: "140 Quang Trung, TP. Vinh, Nghệ An", status: "Đã giao hàng", cod: 760000, weight: 1000, fee: 37000 },
  { orderCode: "SO-2425", trackingCode: "VTP-551405", carrier: "ViettelPost", recipient: "Võ Đình Khoa", phone: "0945557725", address: "27 Hùng Vương, TP. Huế, Thừa Thiên Huế", status: "Đã giao hàng", cod: 495000, weight: 650, fee: 33000 },
  { orderCode: "SO-2426", trackingCode: "VTP-551406", carrier: "ViettelPost", recipient: "Đinh Quỳnh Anh", phone: "0956668826", address: "83 Yersin, Thủ Dầu Một, Bình Dương", status: "Đã giao hàng", cod: 530000, weight: 600, fee: 27000 },
  { orderCode: "SO-2427", trackingCode: "VTP-551407", carrier: "ViettelPost", recipient: "Trương Công Minh", phone: "0967779927", address: "112 Đồng Khởi, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 410000, weight: 450, fee: 26000 },
  { orderCode: "SO-2428", trackingCode: "VTP-551408", carrier: "ViettelPost", recipient: "Nguyễn Thị Hồng Nhung", phone: "0978880028", address: "66 Nguyễn Ái Quốc, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 1380000, weight: 1400, fee: 42000 },
  { orderCode: "SO-2429", trackingCode: "VTP-551409", carrier: "ViettelPost", recipient: "Huỳnh Nhật Tân", phone: "0989991129", address: "15 Ba Cu, TP. Vũng Tàu, Bà Rịa - Vũng Tàu", status: "Đang giao", cod: 290000, weight: 400, fee: 28000 },
  { orderCode: "SO-2430", trackingCode: "VTP-551410", carrier: "ViettelPost", recipient: "Đoàn Khánh Linh", phone: "0991002230", address: "102 Phan Đình Phùng, Đà Lạt, Lâm Đồng", status: "Đã giao hàng", cod: 840000, weight: 950, fee: 40000 },
]

// 1. Write internal_data_sample.xlsx
const internalSheetRows = internalOrders.map((o) => ({
  "Mã đơn hàng": o.orderCode,
  "Mã vận đơn": o.trackingCode,
  "Đơn vị vận chuyển": o.carrier,
  "Tên người nhận": o.recipient,
  "Số điện thoại": o.phone,
  "Địa chỉ giao": o.address,
  "Trạng thái": o.status,
  "Tiền thu hộ (COD)": o.cod,
  "Khối lượng (gram)": o.weight,
  "Phí vận chuyển dự kiến": o.fee,
}))

const internalWb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(internalWb, XLSX.utils.json_to_sheet(internalSheetRows), "Đơn hàng nội bộ")
XLSX.writeFile(internalWb, path.join(samplesDir, "internal_data_sample.xlsx"))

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
]
const ghnRows = internalOrders
  .filter((o) => o.carrier === "GHN" && o.orderCode !== "SO-2410") // SO-2410 missing in carrier
  .map((o) => {
    let cod = o.cod
    let fee = o.fee
    let surcharge = 0
    let status = o.status === "Đã giao hàng" ? "Giao thành công" : o.status === "Hoàn hàng" ? "Trả hàng" : o.status
    let weight = o.weight

    if (o.orderCode === "SO-2402") fee = o.fee + 18000 // Fee variance > tolerance
    if (o.orderCode === "SO-2403") status = "Đang luân chuyển" // Status mismatch
    if (o.orderCode === "SO-2404") cod = o.cod - 85000 // COD mismatch
    if (o.orderCode === "SO-2407") fee = o.fee + 3000 // Within tolerance (<= 5,000)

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
]
const ghtkRows = internalOrders
  .filter((o) => o.carrier === "GHTK" && o.orderCode !== "SO-2420") // SO-2420 missing in carrier
  .map((o) => {
    let cod = o.cod
    let fee = o.fee
    let surcharge = 0
    let status = o.status === "Đã giao hàng" ? "Đã giao" : o.status
    let weightKg = o.weight / 1000

    if (o.orderCode === "SO-2412") fee = o.fee + 4000 // Within tolerance
    if (o.orderCode === "SO-2413") {
      surcharge = 22000 // Surcharge mismatch
      weightKg = 1.4 // Weight mismatch (1400g vs 800g)
    }
    if (o.orderCode === "SO-2415") cod = o.cod - 120000 // COD mismatch
    if (o.orderCode === "SO-2418") fee = o.fee + 16500 // Fee mismatch > tolerance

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
})
fs.writeFileSync(path.join(samplesDir, "ghtk_statement.csv"), "\uFEFF" + toCsv(ghtkHeaders, ghtkRows), "utf8")

// 4. ViettelPost statement XLSX
const vtpRows = internalOrders
  .filter((o) => o.carrier === "ViettelPost" && o.orderCode !== "SO-2430") // SO-2430 missing in carrier
  .map((o) => {
    let cod = o.cod
    let fee = o.fee
    let surcharge = 0
    let status = o.status === "Đã giao hàng" ? "Phát thành công" : o.status
    let remittance = cod > 0 ? cod - fee - surcharge : 0

    if (o.orderCode === "SO-2422") {
      cod = o.cod - 45000 // COD mismatch
      remittance = cod - fee
    }
    if (o.orderCode === "SO-2424") {
      fee = o.fee + 14000 // Fee variance > tolerance
      remittance = cod - fee
    }
    if (o.orderCode === "SO-2426") status = "Giao thất bại" // Status mismatch
    if (o.orderCode === "SO-2428") remittance = cod - fee - 35000 // COD remittance shortfall

    return {
      "Mã bưu gửi": o.trackingCode,
      "Mã tham chiếu": o.orderCode,
      "Số tiền thu hộ": cod,
      "Cước phí": fee,
      "Phụ phí": surcharge,
      "Tiền chuyển khoản": remittance,
      "Trạng thái": status,
      "Trọng lượng (gram)": o.weight,
    }
  })

const vtpWb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(vtpWb, XLSX.utils.json_to_sheet(vtpRows), "ViettelPost Statement")
XLSX.writeFile(vtpWb, path.join(samplesDir, "viettelpost_statement.xlsx"))

// 5. Combined multi-carrier English-header sample CSV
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
]
const statusEn = (s) => {
  if (s === "Giao thành công" || s === "Đã giao" || s === "Phát thành công" || s === "Đã giao hàng") return "Delivered"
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
  })),
]

fs.writeFileSync(
  path.join(samplesDir, "carrier_statement_sample.csv"),
  "\uFEFF" + toCsv(combinedHeaders, combinedRows),
  "utf8"
)

console.log(
  `Generated samples in ${samplesDir}: internal(${internalOrders.length}), ghn(${ghnRows.length}), ghtk(${ghtkRows.length}), vtp(${vtpRows.length}), combined(${combinedRows.length})`
)
