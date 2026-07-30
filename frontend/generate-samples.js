import fs from 'fs'
import path from 'path'
import * as XLSX from 'xlsx'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const samplesDir = path.join(__dirname, 'public', 'samples')
if (!fs.existsSync(samplesDir)) {
  fs.mkdirSync(samplesDir, { recursive: true })
}

// 1. Tạo file Excel nội bộ (internal_data_sample.xlsx)
const internalData = [
  { "mã đơn": "SO-001", "người nhận": "Nguyen Van A", "sđt": "0901234567", "địa chỉ giao": "123 Le Loi Q1 HCM", "trạng thái": "Đã giao hàng", "thu hộ": 150000, "khối lượng": 500, "phí ship": 25000 },
  { "mã đơn": "SO-002", "người nhận": "Tran Thi B", "sđt": "0987654321", "địa chỉ giao": "456 Nguyen Trai Q5 HCM", "trạng thái": "Đang giao", "thu hộ": 0, "khối lượng": 1000, "phí ship": 35000 },
  { "mã đơn": "SO-003", "người nhận": "Le Van C", "sđt": "0912345678", "địa chỉ giao": "789 Dien Bien Phu Binh Thanh HCM", "trạng thái": "Hoàn hàng", "thu hộ": 500000, "khối lượng": 200, "phí ship": 20000 },
  { "mã đơn": "SO-004", "người nhận": "Pham Thi D", "sđt": "0923456789", "địa chỉ giao": "111 Vo Van Tan Q3 HCM", "trạng thái": "Đã giao hàng", "thu hộ": 320000, "khối lượng": 700, "phí ship": 30000 }
]

const ws = XLSX.utils.json_to_sheet(internalData)
const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, ws, "Dữ liệu nội bộ")
XLSX.writeFile(wb, path.join(samplesDir, 'internal_data_sample.xlsx'))

// 2. Tạo file CSV của nhà vận chuyển (carrier_statement_sample.csv)
const csvContent = `tracking,order_id,status,cod,weight,fee
GHN-99901,SO-001,Delivered,150000,500,25000
GHN-99902,SO-002,Delivering,0,1100,37000
GHN-99903,SO-003,Returned,0,200,40000
GHN-99904,SO-004,Delivered,320000,700,30000
`
fs.writeFileSync(path.join(samplesDir, 'carrier_statement_sample.csv'), csvContent, 'utf-8')

console.log("Đã tạo xong các file mẫu trong public/samples!")
