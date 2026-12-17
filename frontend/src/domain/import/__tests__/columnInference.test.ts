import { describe, expect, it } from "vitest"
import { inferColumns } from "../columnInference"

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

  it("infers ViettelPost Vietnamese Excel headers cleanly", () => {
    const columns = [
      "Mã bưu gửi",
      "Mã tham chiếu",
      "Số tiền thu hộ",
      "Cước phí",
      "Phụ phí",
      "Tiền chuyển khoản",
      "Trạng thái",
      "Trọng lượng (gram)",
    ]
    const results = inferColumns(columns, [], "carrier")
    const mapped = Object.fromEntries(results.map((r) => [r.sourceColumn, r.inferredField]))

    expect(mapped).toEqual({
      "Mã bưu gửi": "tracking_code",
      "Mã tham chiếu": "order_code",
      "Số tiền thu hộ": "cod_amount",
      "Cước phí": "shipping_fee",
      "Phụ phí": "surcharge",
      "Tiền chuyển khoản": "cod_remittance",
      "Trạng thái": "status",
      "Trọng lượng (gram)": "weight",
    })
  })

  it("infers internal shipment headers including Vietnamese đ/Đ and leaves unknown columns unmapped", () => {
    const columns = [
      "Mã đơn hàng",
      "Mã vận đơn",
      "Đơn vị vận chuyển",
      "Tên người nhận",
      "Trạng thái",
      "Tiền thu hộ (COD)",
      "Phí vận chuyển dự kiến",
      "Ghi chú nội bộ ngẫu nhiên",
    ]
    const sampleRows = [
      { "Mã đơn hàng": "SO-2401", "Tiền thu hộ (COD)": 480000, "Ghi chú nội bộ ngẫu nhiên": "Gọi trước" },
    ]
    const results = inferColumns(columns, sampleRows, "internal")
    const mapped = Object.fromEntries(results.map((r) => [r.sourceColumn, r.inferredField]))

    expect(mapped["Mã đơn hàng"]).toBe("order_code")
    expect(mapped["Mã vận đơn"]).toBe("tracking_code")
    expect(mapped["Đơn vị vận chuyển"]).toBe("carrier")
    expect(mapped["Tên người nhận"]).toBe("recipient_name")
    expect(mapped["Trạng thái"]).toBe("status")
    expect(mapped["Tiền thu hộ (COD)"]).toBe("cod_amount")
    expect(mapped["Phí vận chuyển dự kiến"]).toBe("shipping_fee")
    expect(mapped["Ghi chú nội bộ ngẫu nhiên"]).toBeNull()

    const orderResult = results.find((r) => r.sourceColumn === "Mã đơn hàng")
    expect(orderResult?.confidence).toBe("high")
    expect(orderResult?.sampleValues).toEqual(["SO-2401"])
  })
})
