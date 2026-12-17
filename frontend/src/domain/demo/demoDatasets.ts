import type { CarrierCode, ColumnMappingInput } from "../import/normalization"
import { normalizeRecord } from "../import/normalization"
import { DEFAULT_RULE_CONFIG, runReconciliation, type ReconRecord, type RuleConfig } from "../reconciliation/engine"

export type DemoPresetId = "multi" | "ghn" | "ghtk" | "viettelpost" | "jt" | "spx"

export interface DemoPresetMeta {
  id: DemoPresetId
  carrierLabel: string
  defaultCarrier?: CarrierCode
  internalFileName: string
  carrierFileName: string
  orderCount: number
}

interface RawOrderSeed {
  orderCode: string
  trackingCode: string
  carrier: CarrierCode
  recipient: string
  phone: string
  address: string
  status: string
  cod: number
  weight: number
  fee: number
  surcharge: number
  deliveryDate: string
}

const INTERNAL_SEED: RawOrderSeed[] = [
  // GHN (10)
  { orderCode: "SO-2401", trackingCode: "GHN-240901", carrier: "GHN", recipient: "Nguyễn Minh Anh", phone: "0903112201", address: "128 Lê Lợi, Quận 1, TP.HCM", status: "Đã giao hàng", cod: 480000, weight: 650, fee: 28000, surcharge: 0, deliveryDate: "2026-12-08" },
  { orderCode: "SO-2402", trackingCode: "GHN-240902", carrier: "GHN", recipient: "Trần Quốc Bảo", phone: "0908223302", address: "45 Nguyễn Trãi, Quận 5, TP.HCM", status: "Đã giao hàng", cod: 720000, weight: 1200, fee: 35000, surcharge: 0, deliveryDate: "2026-12-08" },
  { orderCode: "SO-2403", trackingCode: "GHN-240903", carrier: "GHN", recipient: "Lê Thị Thu Hà", phone: "0912334403", address: "210 Điện Biên Phủ, Bình Thạnh, TP.HCM", status: "Hoàn hàng", cod: 0, weight: 450, fee: 24000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2404", trackingCode: "GHN-240904", carrier: "GHN", recipient: "Phạm Đức Huy", phone: "0934445504", address: "88 Võ Văn Tần, Quận 3, TP.HCM", status: "Đã giao hàng", cod: 1250000, weight: 900, fee: 32000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2405", trackingCode: "GHN-240905", carrier: "GHN", recipient: "Hoàng Ngọc Lan", phone: "0975556605", address: "14 Phan Xích Long, Phú Nhuận, TP.HCM", status: "Đã giao hàng", cod: 350000, weight: 500, fee: 25000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2406", trackingCode: "GHN-240906", carrier: "GHN", recipient: "Vũ Thanh Tùng", phone: "0986667706", address: "302 Cộng Hòa, Tân Bình, TP.HCM", status: "Đang giao", cod: 640000, weight: 800, fee: 29000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2407", trackingCode: "GHN-240907", carrier: "GHN", recipient: "Đặng Mỹ Linh", phone: "0909778807", address: "55 Nguyễn Văn Linh, Quận 7, TP.HCM", status: "Đã giao hàng", cod: 890000, weight: 1100, fee: 34000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2408", trackingCode: "GHN-240908", carrier: "GHN", recipient: "Bùi Gia Khang", phone: "0918889908", address: "19 Hai Bà Trưng, Hoàn Kiếm, Hà Nội", status: "Đã giao hàng", cod: 540000, weight: 700, fee: 36000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2409", trackingCode: "GHN-240909", carrier: "GHN", recipient: "Đỗ Khánh Vy", phone: "0949990009", address: "72 Cầu Giấy, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 410000, weight: 400, fee: 32000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2410", trackingCode: "GHN-240910", carrier: "GHN", recipient: "Ngô Hải Đăng", phone: "0961001110", address: "105 Láng Hạ, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 960000, weight: 1350, fee: 41000, surcharge: 0, deliveryDate: "2026-12-11" },

  // GHTK (10)
  { orderCode: "SO-2411", trackingCode: "GHTK-882101", carrier: "GHTK", recipient: "Dương Thảo Nhi", phone: "0902112211", address: "64 Xã Đàn, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 315000, weight: 500, fee: 26000, surcharge: 0, deliveryDate: "2026-12-08" },
  { orderCode: "SO-2412", trackingCode: "GHTK-882102", carrier: "GHTK", recipient: "Lý Hoàng Nam", phone: "0913223312", address: "29 Nguyễn Chí Thanh, Ba Đình, Hà Nội", status: "Đã giao hàng", cod: 590000, weight: 850, fee: 30000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2413", trackingCode: "GHTK-882103", carrier: "GHTK", recipient: "Trịnh Phương Thảo", phone: "0924334413", address: "184 Thái Hà, Đống Đa, Hà Nội", status: "Đã giao hàng", cod: 1120000, weight: 800, fee: 32000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2414", trackingCode: "GHTK-882104", carrier: "GHTK", recipient: "Mai Văn Quân", phone: "0935445514", address: "42 Trần Duy Hưng, Cầu Giấy, Hà Nội", status: "Đã giao hàng", cod: 275000, weight: 400, fee: 24000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2415", trackingCode: "GHTK-882105", carrier: "GHTK", recipient: "Phan Kim Ngân", phone: "0946556615", address: "90 Bạch Mai, Hai Bà Trưng, Hà Nội", status: "Đã giao hàng", cod: 1450000, weight: 1500, fee: 42000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2416", trackingCode: "GHTK-882106", carrier: "GHTK", recipient: "Tô Minh Triết", phone: "0957667716", address: "12 Nguyễn Văn Cừ, Long Biên, Hà Nội", status: "Đang giao", cod: 430000, weight: 600, fee: 28000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2417", trackingCode: "GHTK-882107", carrier: "GHTK", recipient: "Hồ Bảo Trâm", phone: "0968778817", address: "77 Lê Duẩn, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 680000, weight: 950, fee: 36000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2418", trackingCode: "GHTK-882108", carrier: "GHTK", recipient: "Châu Tuấn Kiệt", phone: "0979889918", address: "215 Nguyễn Văn Linh, Thanh Khê, Đà Nẵng", status: "Đã giao hàng", cod: 820000, weight: 1200, fee: 38000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2419", trackingCode: "GHTK-882109", carrier: "GHTK", recipient: "Lương Bích Ngọc", phone: "0981990019", address: "31 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng", status: "Hoàn hàng", cod: 0, weight: 500, fee: 29000, surcharge: 0, deliveryDate: "2026-12-12" },
  { orderCode: "SO-2420", trackingCode: "GHTK-882110", carrier: "GHTK", recipient: "Cao Hữu Phước", phone: "0992001120", address: "58 Hùng Vương, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 510000, weight: 700, fee: 33000, surcharge: 0, deliveryDate: "2026-12-12" },

  // ViettelPost (10)
  { orderCode: "SO-2421", trackingCode: "VTP-551401", carrier: "ViettelPost", recipient: "Nguyễn Tấn Phát", phone: "0901113321", address: "18 Đường 3/2, Ninh Kiều, Cần Thơ", status: "Đã giao hàng", cod: 620000, weight: 750, fee: 34000, surcharge: 0, deliveryDate: "2026-12-08" },
  { orderCode: "SO-2422", trackingCode: "VTP-551402", carrier: "ViettelPost", recipient: "Trần Thanh Hằng", phone: "0912224422", address: "94 Trần Hưng Đạo, Nha Trang, Khánh Hòa", status: "Đã giao hàng", cod: 945000, weight: 1100, fee: 39000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2423", trackingCode: "VTP-551403", carrier: "ViettelPost", recipient: "Lê Quốc Vinh", phone: "0923335523", address: "52 Lê Hồng Phong, Ngô Quyền, Hải Phòng", status: "Đã giao hàng", cod: 380000, weight: 500, fee: 31000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2424", trackingCode: "VTP-551404", carrier: "ViettelPost", recipient: "Phạm Thu Trang", phone: "0934446624", address: "140 Quang Trung, TP. Vinh, Nghệ An", status: "Đã giao hàng", cod: 760000, weight: 1000, fee: 37000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2425", trackingCode: "VTP-551405", carrier: "ViettelPost", recipient: "Võ Đình Khoa", phone: "0945557725", address: "27 Hùng Vương, TP. Huế, Thừa Thiên Huế", status: "Đã giao hàng", cod: 495000, weight: 650, fee: 33000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2426", trackingCode: "VTP-551406", carrier: "ViettelPost", recipient: "Đinh Quỳnh Anh", phone: "0956668826", address: "83 Yersin, Thủ Dầu Một, Bình Dương", status: "Đã giao hàng", cod: 530000, weight: 600, fee: 27000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2427", trackingCode: "VTP-551407", carrier: "ViettelPost", recipient: "Trương Công Minh", phone: "0967779927", address: "112 Đồng Khởi, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 410000, weight: 450, fee: 26000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2428", trackingCode: "VTP-551408", carrier: "ViettelPost", recipient: "Nguyễn Thị Hồng Nhung", phone: "0978880028", address: "66 Nguyễn Ái Quốc, Biên Hòa, Đồng Nai", status: "Đã giao hàng", cod: 1380000, weight: 1400, fee: 42000, surcharge: 0, deliveryDate: "2026-12-12" },
  { orderCode: "SO-2429", trackingCode: "VTP-551409", carrier: "ViettelPost", recipient: "Huỳnh Nhật Tân", phone: "0989991129", address: "15 Ba Cu, TP. Vũng Tàu, Bà Rịa - Vũng Tàu", status: "Đang giao", cod: 290000, weight: 400, fee: 28000, surcharge: 0, deliveryDate: "" },
  { orderCode: "SO-2430", trackingCode: "VTP-551410", carrier: "ViettelPost", recipient: "Đoàn Khánh Linh", phone: "0991002230", address: "102 Phan Đình Phùng, Đà Lạt, Lâm Đồng", status: "Đã giao hàng", cod: 840000, weight: 950, fee: 40000, surcharge: 0, deliveryDate: "2026-12-12" },

  // J&T Express (5)
  { orderCode: "SO-2431", trackingCode: "JT-901201", carrier: "JT", recipient: "Nguyễn Hoàng Phúc", phone: "0904115531", address: "212 Pasteur, Quận 3, TP.HCM", status: "Đã giao hàng", cod: 460000, weight: 550, fee: 27000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2432", trackingCode: "JT-901202", carrier: "JT", recipient: "Trần Ngọc Bích", phone: "0915226632", address: "76 Cách Mạng Tháng 8, Quận 10, TP.HCM", status: "Đã giao hàng", cod: 710000, weight: 900, fee: 31000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2433", trackingCode: "JT-901203", carrier: "JT", recipient: "Lê Anh Tuấn", phone: "0926337733", address: "15 Trần Phú, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 580000, weight: 700, fee: 33000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2434", trackingCode: "JT-901204", carrier: "JT", recipient: "Phạm Minh Châu", phone: "0937448834", address: "108 Nguyễn Văn Cừ, Ninh Kiều, Cần Thơ", status: "Đã giao hàng", cod: 1180000, weight: 1250, fee: 38000, surcharge: 10000, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2435", trackingCode: "JT-901205", carrier: "JT", recipient: "Đặng Quốc Việt", phone: "0948559935", address: "39 Lê Lợi, TP. Huế, Thừa Thiên Huế", status: "Đã giao hàng", cod: 340000, weight: 450, fee: 26000, surcharge: 0, deliveryDate: "2026-12-12" },

  // SPX Express (5)
  { orderCode: "SO-2436", trackingCode: "SPXVN-662101", carrier: "SPX", recipient: "Vũ Thị Mai Phương", phone: "0959661136", address: "402 Hoàng Diệu, Quận 4, TP.HCM", status: "Đã giao hàng", cod: 295000, weight: 400, fee: 22000, surcharge: 0, deliveryDate: "2026-12-09" },
  { orderCode: "SO-2437", trackingCode: "SPXVN-662102", carrier: "SPX", recipient: "Hoàng Gia Huy", phone: "0961772237", address: "89 Trương Định, Hai Bà Trưng, Hà Nội", status: "Đã giao hàng", cod: 865000, weight: 1050, fee: 30000, surcharge: 0, deliveryDate: "2026-12-10" },
  { orderCode: "SO-2438", trackingCode: "SPXVN-662103", carrier: "SPX", recipient: "Bùi Thanh Thảo", phone: "0972883338", address: "122 Nguyễn Thái Học, Ba Đình, Hà Nội", status: "Đã giao hàng", cod: 420000, weight: 500, fee: 24000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2439", trackingCode: "SPXVN-662104", carrier: "SPX", recipient: "Ngô Tấn Tài", phone: "0983994439", address: "51 Phan Châu Trinh, Hải Châu, Đà Nẵng", status: "Đã giao hàng", cod: 670000, weight: 850, fee: 29000, surcharge: 0, deliveryDate: "2026-12-11" },
  { orderCode: "SO-2440", trackingCode: "SPXVN-662105", carrier: "SPX", recipient: "Trịnh Ngọc Hân", phone: "0994005540", address: "204 Lý Thường Kiệt, Quận 11, TP.HCM", status: "Đã giao hàng", cod: 515000, weight: 650, fee: 25000, surcharge: 0, deliveryDate: "2026-12-12" },
]

export const DEMO_PRESETS: Record<DemoPresetId, DemoPresetMeta> = {
  multi: {
    id: "multi",
    carrierLabel: "GHN + GHTK + ViettelPost + J&T + SPX",
    internalFileName: "internal_data_sample.xlsx",
    carrierFileName: "carrier_statement_sample.csv",
    orderCount: 40,
  },
  ghn: {
    id: "ghn",
    carrierLabel: "GHN",
    defaultCarrier: "GHN",
    internalFileName: "internal_ghn_orders.xlsx",
    carrierFileName: "ghn_statement.csv",
    orderCount: 10,
  },
  ghtk: {
    id: "ghtk",
    carrierLabel: "GHTK",
    defaultCarrier: "GHTK",
    internalFileName: "internal_ghtk_orders.xlsx",
    carrierFileName: "ghtk_statement.csv",
    orderCount: 10,
  },
  viettelpost: {
    id: "viettelpost",
    carrierLabel: "ViettelPost",
    defaultCarrier: "ViettelPost",
    internalFileName: "internal_vtp_orders.xlsx",
    carrierFileName: "viettelpost_statement.xlsx",
    orderCount: 10,
  },
  jt: {
    id: "jt",
    carrierLabel: "J&T Express",
    defaultCarrier: "JT",
    internalFileName: "internal_jt_orders.xlsx",
    carrierFileName: "jt_statement.csv",
    orderCount: 5,
  },
  spx: {
    id: "spx",
    carrierLabel: "SPX Express",
    defaultCarrier: "SPX",
    internalFileName: "internal_spx_orders.xlsx",
    carrierFileName: "spx_statement.csv",
    orderCount: 5,
  },
}

const INTERNAL_MAPPINGS: ColumnMappingInput[] = [
  { sourceColumn: "Mã đơn hàng", targetField: "order_code" },
  { sourceColumn: "Mã vận đơn", targetField: "tracking_code" },
  { sourceColumn: "Đơn vị vận chuyển", targetField: "carrier" },
  { sourceColumn: "Tên người nhận", targetField: "recipient_name" },
  { sourceColumn: "Số điện thoại", targetField: "recipient_phone" },
  { sourceColumn: "Địa chỉ giao", targetField: "raw_address" },
  { sourceColumn: "Trạng thái", targetField: "status" },
  { sourceColumn: "Tiền thu hộ (COD)", targetField: "cod_amount" },
  { sourceColumn: "Khối lượng (gram)", targetField: "weight" },
  { sourceColumn: "Phí vận chuyển dự kiến", targetField: "shipping_fee" },
  { sourceColumn: "Phụ phí dự kiến", targetField: "surcharge" },
  { sourceColumn: "Ngày giao dự kiến", targetField: "delivery_date" },
]

const CARRIER_MAPPINGS: ColumnMappingInput[] = [
  { sourceColumn: "tracking_code", targetField: "tracking_code" },
  { sourceColumn: "order_code", targetField: "order_code" },
  { sourceColumn: "carrier", targetField: "carrier" },
  { sourceColumn: "status", targetField: "status" },
  { sourceColumn: "cod_amount", targetField: "cod_amount" },
  { sourceColumn: "shipping_fee", targetField: "shipping_fee" },
  { sourceColumn: "surcharge", targetField: "surcharge" },
  { sourceColumn: "cod_remittance", targetField: "cod_remittance" },
  { sourceColumn: "weight", targetField: "weight" },
  { sourceColumn: "delivery_date", targetField: "delivery_date" },
]

function buildCarrierRowsForOrders(orders: RawOrderSeed[], preset: DemoPresetId): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = []

  for (const o of orders) {
    // Missing in carrier statement scenarios
    if (
      o.orderCode === "SO-2410" ||
      o.orderCode === "SO-2420" ||
      o.orderCode === "SO-2430" ||
      o.orderCode === "SO-2440"
    ) {
      continue
    }

    let cod = o.cod
    let fee = o.fee
    let surcharge = o.surcharge
    let status = o.status
    let weight = o.weight
    let deliveryDate = o.deliveryDate
    let remittance = cod > 0 ? cod - fee - surcharge : 0

    // GHN discrepancies
    if (o.orderCode === "SO-2402") {
      fee = o.fee + 18000
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2403") {
      status = "Đang luân chuyển"
    } else if (o.orderCode === "SO-2404") {
      cod = o.cod - 85000 // shortfall (-85,000)
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2407") {
      fee = o.fee + 3000 // within tolerance (+3,000 <= 5,000)
      remittance = cod - fee - surcharge
    }

    // GHTK discrepancies
    if (o.orderCode === "SO-2412") {
      fee = o.fee + 4000 // within tolerance
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2413") {
      surcharge = 22000
      weight = 1400
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2415") {
      cod = o.cod - 120000 // shortfall (-120,000)
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2418") {
      fee = o.fee + 16500
      remittance = cod - fee - surcharge
    }

    // ViettelPost discrepancies
    if (o.orderCode === "SO-2422") {
      cod = o.cod - 45000 // shortfall (-45,000)
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2424") {
      fee = o.fee + 14000
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2426") {
      status = "Giao thất bại"
    } else if (o.orderCode === "SO-2428") {
      remittance = cod - fee - surcharge - 35000 // hidden remittance deduction (-35,000)
    }

    // J&T Express discrepancies
    if (o.orderCode === "SO-2432") {
      cod = o.cod + 30000 // positive excess (+30,000)
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2433") {
      deliveryDate = "2026-12-14" // +4 days > 1d tolerance
    } else if (o.orderCode === "SO-2434") {
      surcharge = 28000 // internal estimate was 10,000 -> +18,000 delta
      remittance = cod - fee - surcharge
    }

    // SPX Express discrepancies
    if (o.orderCode === "SO-2437") {
      cod = o.cod - 65000 // shortfall (-65,000)
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2438") {
      fee = o.fee + 2500 // within tolerance
      remittance = cod - fee - surcharge
    } else if (o.orderCode === "SO-2439") {
      fee = o.fee + 15000 // blocking overcharge
      remittance = cod - fee - surcharge
    }

    rows.push({
      tracking_code: o.trackingCode,
      order_code: o.orderCode,
      carrier: o.carrier,
      status,
      cod_amount: cod,
      shipping_fee: fee,
      surcharge,
      cod_remittance: remittance,
      weight,
      delivery_date: deliveryDate,
    })
  }

  // Extra carrier-only rows (missing in internal)
  if (preset === "multi" || preset === "ghn") {
    rows.push({
      tracking_code: "GHN-249999",
      order_code: "SO-2499",
      carrier: "GHN",
      status: "Giao thành công",
      cod_amount: 450000,
      shipping_fee: 31000,
      surcharge: 0,
      cod_remittance: 419000,
      weight: 600,
      delivery_date: "2026-12-11",
    })
  }
  if (preset === "multi" || preset === "ghtk") {
    rows.push({
      tracking_code: "GHTK-889901",
      order_code: "SO-2498",
      carrier: "GHTK",
      status: "Đã giao",
      cod_amount: 390000,
      shipping_fee: 27000,
      surcharge: 0,
      cod_remittance: 363000,
      weight: 550,
      delivery_date: "2026-12-11",
    })
  }

  return rows
}

export function buildDemoReconciliation(
  preset: DemoPresetId,
  ruleConfig: RuleConfig = DEFAULT_RULE_CONFIG
): {
  meta: DemoPresetMeta
  records: ReconRecord[]
} {
  const meta = DEMO_PRESETS[preset]
  const filteredOrders =
    preset === "multi"
      ? INTERNAL_SEED
      : INTERNAL_SEED.filter((o) => o.carrier === meta.defaultCarrier)

  const internalRaw = filteredOrders.map((o) => ({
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
    "Phụ phí dự kiến": o.surcharge,
    "Ngày giao dự kiến": o.deliveryDate,
  }))

  const carrierRaw = buildCarrierRowsForOrders(filteredOrders, preset)

  const normInternal = internalRaw.map((row) =>
    normalizeRecord(row, INTERNAL_MAPPINGS, meta.defaultCarrier)
  )
  const normCarrier = carrierRaw.map((row) =>
    normalizeRecord(row, CARRIER_MAPPINGS, meta.defaultCarrier)
  )

  const records = runReconciliation(normInternal, normCarrier, {
    ...ruleConfig,
    defaultCarrier: meta.defaultCarrier ?? ruleConfig.defaultCarrier,
  })

  return { meta, records }
}
