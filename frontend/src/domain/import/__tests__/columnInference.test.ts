import { describe, expect, it } from "vitest"
import { detectHeaderRow, inferColumns } from "../columnInference"

describe("columnInference", () => {
  it("infers GHN Vietnamese CSV headers cleanly with zero duplicate target assignments", () => {
    const columns = [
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
    const results = inferColumns(columns, [], "carrier")
    const mapped = Object.fromEntries(results.map((r) => [r.sourceColumn, r.inferredField]))

    expect(mapped).toEqual({
      "Mã Vận Đơn GHN": "tracking_code",
      "Mã Đơn Hàng Khách Hàng": "order_code",
      "Tiền Thu Hộ (COD)": "cod_amount",
      "Phí Giao Hàng": "shipping_fee",
      "Phụ Phí": "surcharge",
      "Tiền Đối Soát": "cod_remittance",
      "Trạng Thái Đơn Hàng": "status",
      "Cân Nặng (gram)": "weight",
      "Ngày Giao": "delivery_date",
    })
  })

  it("infers GHTK Vietnamese CSV headers cleanly", () => {
    const columns = [
      "Mã ĐH",
      "Mã KH",
      "Tiền COD",
      "Phí Ship",
      "Phụ phí",
      "Tiền thực nhận",
      "Trạng thái ĐH",
      "Cân nặng (kg)",
    ]
    const results = inferColumns(columns, [], "carrier")
    const mapped = Object.fromEntries(results.map((r) => [r.sourceColumn, r.inferredField]))

    expect(mapped).toEqual({
      "Mã ĐH": "tracking_code",
      "Mã KH": "order_code",
      "Tiền COD": "cod_amount",
      "Phí Ship": "shipping_fee",
      "Phụ phí": "surcharge",
      "Tiền thực nhận": "cod_remittance",
      "Trạng thái ĐH": "status",
      "Cân nặng (kg)": "weight",
    })
  })

  it("infers ViettelPost, J&T Express, and SPX Express headers cleanly", () => {
    const vtpCols = [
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
    const vtpMapped = Object.fromEntries(
      inferColumns(vtpCols, [], "carrier").map((r) => [r.sourceColumn, r.inferredField])
    )
    expect(vtpMapped["Mã bưu gửi"]).toBe("tracking_code")
    expect(vtpMapped["Ngày phát thành công"]).toBe("delivery_date")

    const jtCols = [
      "Mã vận đơn J&T",
      "Mã đơn hàng shop",
      "Tiền thu hộ COD",
      "Cước vận chuyển",
      "Phụ phí",
      "Tiền thực nhận",
      "Trạng thái giao hàng",
      "Ngày ký nhận",
    ]
    const jtMapped = Object.fromEntries(
      inferColumns(jtCols, [], "carrier").map((r) => [r.sourceColumn, r.inferredField])
    )
    expect(jtMapped).toEqual({
      "Mã vận đơn J&T": "tracking_code",
      "Mã đơn hàng shop": "order_code",
      "Tiền thu hộ COD": "cod_amount",
      "Cước vận chuyển": "shipping_fee",
      "Phụ phí": "surcharge",
      "Tiền thực nhận": "cod_remittance",
      "Trạng thái giao hàng": "status",
      "Ngày ký nhận": "delivery_date",
    })

    const spxCols = [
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
    const spxMapped = Object.fromEntries(
      inferColumns(spxCols, [], "carrier").map((r) => [r.sourceColumn, r.inferredField])
    )
    expect(spxMapped).toEqual({
      "SPX Tracking Number": "tracking_code",
      "Order SN": "order_code",
      "COD Amount": "cod_amount",
      "Actual Shipping Fee": "shipping_fee",
      "Extra Fee": "surcharge",
      "Net Payout": "cod_remittance",
      "Delivery Status": "status",
      "Billed Weight": "weight",
      "Completed Time": "delivery_date",
    })
  })

  it("infers internal Sapo/KiotViet/Shopee headers including surcharge and delivery_date", () => {
    const columns = [
      "Mã hóa đơn",
      "Mã vận chuyển",
      "Đối tác giao hàng",
      "Tên khách hàng",
      "Trạng thái giao hàng",
      "Thu hộ COD",
      "Phí trả ĐTGH",
      "Phụ phí dự kiến",
      "Ngày giao dự kiến",
      "Ghi chú nội bộ ngẫu nhiên",
    ]
    const sampleRows = [
      { "Mã hóa đơn": "SO-2401", "Thu hộ COD": 480000, "Ghi chú nội bộ ngẫu nhiên": "Gọi trước" },
    ]
    const results = inferColumns(columns, sampleRows, "internal")
    const mapped = Object.fromEntries(results.map((r) => [r.sourceColumn, r.inferredField]))

    expect(mapped["Mã hóa đơn"]).toBe("order_code")
    expect(mapped["Mã vận chuyển"]).toBe("tracking_code")
    expect(mapped["Đối tác giao hàng"]).toBe("carrier")
    expect(mapped["Tên khách hàng"]).toBe("recipient_name")
    expect(mapped["Trạng thái giao hàng"]).toBe("status")
    expect(mapped["Thu hộ COD"]).toBe("cod_amount")
    expect(mapped["Phí trả ĐTGH"]).toBe("shipping_fee")
    expect(mapped["Phụ phí dự kiến"]).toBe("surcharge")
    expect(mapped["Ngày giao dự kiến"]).toBe("delivery_date")
    expect(mapped["Ghi chú nội bộ ngẫu nhiên"]).toBeNull()
  })

  it("auto-detects the real header row when Vietnamese banner rows appear at the top", () => {
    const matrix: unknown[][] = [
      ["TỔNG CÔNG TY CỔ PHẦN BƯU CHÍNH VIETTEL (VIETTELPOST)"],
      ["BẢNG KÊ ĐỐI SOÁT TIỀN THU HỘ COD & CƯỚC VẬN CHUYỂN"],
      ["Khách hàng:", "Cửa hàng Minh Anh"],
      [],
      [
        "Mã bưu gửi",
        "Mã tham chiếu",
        "Số tiền thu hộ",
        "Cước phí",
        "Phụ phí",
        "Tiền chuyển khoản",
        "Trạng thái",
      ],
      ["VTP-551401", "SO-2421", 620000, 34000, 0, 586000, "Phát thành công"],
    ]

    const detected = detectHeaderRow(matrix, "carrier")
    expect(detected.headerRowIndex).toBe(4)
    expect(detected.confidence).toBeGreaterThanOrEqual(0.8)
  })

  it("returns row 0 when headers are already on the first row", () => {
    const matrix: unknown[][] = [
      ["tracking_code", "order_code", "cod_amount", "shipping_fee", "status"],
      ["GHN-1", "SO-1", 500000, 30000, "Delivered"],
    ]
    const detected = detectHeaderRow(matrix, "carrier")
    expect(detected.headerRowIndex).toBe(0)
    expect(detected.confidence).toBeGreaterThan(0.7)
  })
})
