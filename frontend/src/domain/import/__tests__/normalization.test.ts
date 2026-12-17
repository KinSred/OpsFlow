import { describe, expect, it } from "vitest"
import {
  normalizeCarrier,
  normalizeNumber,
  normalizeRecord,
  normalizeStatus,
  normalizeString,
  normalizeWeight,
  stripDiacritics,
} from "../normalization"

describe("normalization", () => {
  describe("stripDiacritics", () => {
    it("strips Vietnamese diacritics including đ and Đ", () => {
      expect(stripDiacritics("Mã đơn hàng")).toBe("Ma don hang")
      expect(stripDiacritics("Đơn vị vận chuyển")).toBe("Don vi van chuyen")
      expect(stripDiacritics("Tiền thu hộ (COD)")).toBe("Tien thu ho (COD)")
    })
  })

  describe("normalizeString", () => {
    it("trims whitespace and safely coerces nullish values", () => {
      expect(normalizeString("  GHN-001  ")).toBe("GHN-001")
      expect(normalizeString(null)).toBe("")
      expect(normalizeString(undefined)).toBe("")
      expect(normalizeString(12345)).toBe("12345")
    })
  })

  describe("normalizeNumber", () => {
    it("parses Vietnamese thousands dot notation and currency labels", () => {
      expect(normalizeNumber("150.000 ₫")).toBe(150000)
      expect(normalizeNumber("1.250.000 VND")).toBe(1250000)
      expect(normalizeNumber("25.000 đ")).toBe(25000)
      expect(normalizeNumber("1.250.000,50")).toBe(1250000.5)
    })

    it("parses comma thousands, US decimals, and decimal kg values", () => {
      expect(normalizeNumber("150,000")).toBe(150000)
      expect(normalizeNumber("1,250,000.50")).toBe(1250000.5)
      expect(normalizeNumber("0.85")).toBe(0.85)
      expect(normalizeNumber("1.4")).toBe(1.4)
      expect(normalizeNumber("1,5")).toBe(1.5)
    })

    it("handles negative numbers, parentheses, and empty values", () => {
      expect(normalizeNumber("-45,000")).toBe(-45000)
      expect(normalizeNumber("(30.000)")).toBe(-30000)
      expect(normalizeNumber("")).toBe(0)
      expect(normalizeNumber(null)).toBe(0)
      expect(normalizeNumber(Number.NaN)).toBe(0)
    })
  })

  describe("normalizeWeight", () => {
    it("converts kg headers to grams and keeps gram headers as grams", () => {
      expect(normalizeWeight("0.85", "Cân nặng (kg)")).toBe(850)
      expect(normalizeWeight("1,4", "Weight kg")).toBe(1400)
      expect(normalizeWeight("750", "Cân Nặng (gram)")).toBe(750)
      expect(normalizeWeight("", "Cân nặng (kg)")).toBe(0)
    })
  })

  describe("normalizeStatus", () => {
    it("maps Vietnamese and English carrier statuses canonically", () => {
      expect(normalizeStatus("Đã giao hàng")).toBe("delivered")
      expect(normalizeStatus("Giao thành công")).toBe("delivered")
      expect(normalizeStatus("Phát thành công")).toBe("delivered")
      expect(normalizeStatus("Hoàn thành")).toBe("delivered")
      expect(normalizeStatus("Delivered")).toBe("delivered")

      expect(normalizeStatus("Đang luân chuyển")).toBe("in_transit")
      expect(normalizeStatus("Delivering")).toBe("in_transit")

      expect(normalizeStatus("Hoàn hàng")).toBe("returned")
      expect(normalizeStatus("Chuyển hoàn")).toBe("returned")
      expect(normalizeStatus("Trả hàng")).toBe("returned")

      expect(normalizeStatus("Giao thất bại")).toBe("delivery_failed")
      expect(normalizeStatus("Delivery Failed")).toBe("delivery_failed")

      expect(normalizeStatus("Đã hủy")).toBe("cancelled")
      expect(normalizeStatus("Chờ lấy hàng")).toBe("pending")
      expect(normalizeStatus("Other random text")).toBe("unknown")
    })
  })

  describe("normalizeCarrier", () => {
    it("detects carrier from raw column or tracking prefix", () => {
      expect(normalizeCarrier("Giao Hàng Nhanh")).toBe("GHN")
      expect(normalizeCarrier(undefined, "GHTK-882101")).toBe("GHTK")
      expect(normalizeCarrier(undefined, "VTP-551401")).toBe("ViettelPost")
      expect(normalizeCarrier(undefined, "VT-0001")).toBe("ViettelPost")
      expect(normalizeCarrier(undefined, "CUSTOM-001", "GHN")).toBe("GHN")
    })
  })

  describe("normalizeRecord", () => {
    it("normalizes all mapped fields including kg weight conversion and carrier fallback", () => {
      const normalized = normalizeRecord(
        {
          "Mã ĐH": "GHTK-882103",
          "Mã KH": "SO-2413",
          "Tiền COD": "1.120.000 ₫",
          "Phí Ship": "32.000",
          "Phụ phí": "22.000",
          "Tiền thực nhận": "1.066.000",
          "Trạng thái ĐH": "Đã giao",
          "Cân nặng (kg)": "1.4",
        },
        [
          { sourceColumn: "Mã ĐH", targetField: "tracking_code" },
          { sourceColumn: "Mã KH", targetField: "order_code" },
          { sourceColumn: "Tiền COD", targetField: "cod_amount" },
          { sourceColumn: "Phí Ship", targetField: "shipping_fee" },
          { sourceColumn: "Phụ phí", targetField: "surcharge" },
          { sourceColumn: "Tiền thực nhận", targetField: "cod_remittance" },
          { sourceColumn: "Trạng thái ĐH", targetField: "status" },
          { sourceColumn: "Cân nặng (kg)", targetField: "weight" },
        ]
      )

      expect(normalized).toEqual({
        tracking_code: "GHTK-882103",
        order_code: "SO-2413",
        cod_amount: 1120000,
        shipping_fee: 32000,
        surcharge: 22000,
        cod_remittance: 1066000,
        status: "delivered",
        raw_status: "Đã giao",
        weight: 1400,
        carrier: "GHTK",
      })
    })
  })
})
