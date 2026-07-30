const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');

const samplesDir = path.join(__dirname, '../public/samples');
const internalFilePath = path.join(samplesDir, 'internal_data_sample.xlsx');

// Read internal data
const wb = XLSX.readFile(internalFilePath);
const ws = wb.Sheets[wb.SheetNames[0]];
const internalData = XLSX.utils.sheet_to_json(ws);

// Helper function to create CSV string
function toCSV(headers, data) {
  const escapeCSV = (str) => {
    if (str === null || str === undefined) return '';
    const s = String(str);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  
  const headerRow = headers.join(',');
  const rows = data.map(row => headers.map(h => escapeCSV(row[h])).join(','));
  return [headerRow, ...rows].join('\n');
}

// 1. Generate GHN Sample
// GHN Header: Mã Vận Đơn GHN, Mã Đơn Hàng Khách Hàng, Tiền Thu Hộ (COD), Phí Giao Hàng, Trạng Thái Đơn Hàng, Cân Nặng (gram)
const ghnHeaders = ['Mã Vận Đơn GHN', 'Mã Đơn Hàng Khách Hàng', 'Tiền Thu Hộ (COD)', 'Phí Giao Hàng', 'Trạng Thái Đơn Hàng', 'Cân Nặng (gram)'];
const ghnData = internalData.slice(0, 5).map((row, index) => {
  let cod = row['thu hộ'];
  let fee = row['phí ship'];
  let status = row['trạng thái'];
  
  // Introduce errors
  if (index === 1) { // SO-002
    fee = fee + 15000; // SHIPPING_FEE_MISMATCH
  }
  if (index === 2) { // SO-003
    status = 'Đang luân chuyển'; // STATUS_MISMATCH
  }
  if (index === 3) { // SO-004
    cod = cod - 50000; // COD_MISMATCH
  }
  
  return {
    'Mã Vận Đơn GHN': `GHN-000${index + 1}`,
    'Mã Đơn Hàng Khách Hàng': row['mã đơn'],
    'Tiền Thu Hộ (COD)': cod,
    'Phí Giao Hàng': fee,
    'Trạng Thái Đơn Hàng': status === 'Đã giao hàng' ? 'Giao thành công' : status === 'Hoàn hàng' ? 'Trả hàng' : status,
    'Cân Nặng (gram)': row['khối lượng']
  };
});
// Thêm 1 dòng không có trong nội bộ
ghnData.push({
  'Mã Vận Đơn GHN': 'GHN-9999',
  'Mã Đơn Hàng Khách Hàng': 'SO-999',
  'Tiền Thu Hộ (COD)': 500000,
  'Phí Giao Hàng': 30000,
  'Trạng Thái Đơn Hàng': 'Giao thành công',
  'Cân Nặng (gram)': 500
});
fs.writeFileSync(path.join(samplesDir, 'ghn_statement.csv'), "\uFEFF" + toCSV(ghnHeaders, ghnData), 'utf8');

// 2. Generate GHTK Sample
// GHTK Header: Mã ĐH, Mã KH, Tiền COD, Phí Ship, Trạng thái ĐH, Cân nặng (kg)
const ghtkHeaders = ['Mã ĐH', 'Mã KH', 'Tiền COD', 'Phí Ship', 'Trạng thái ĐH', 'Cân nặng (kg)'];
const ghtkData = internalData.slice(5, 10).map((row, index) => {
  let cod = row['thu hộ'];
  let fee = row['phí ship'];
  let status = row['trạng thái'];
  let weight = row['khối lượng'] / 1000;
  
  if (index === 0) { // SO-006
    fee = fee + 5000; // MATCHED_WITH_TOLERANCE (<= 5k)
  }
  if (index === 1) { // SO-007
    weight = weight + 1.5; // Weight error
  }
  
  return {
    'Mã ĐH': `GHTK-000${index + 1}`,
    'Mã KH': row['mã đơn'],
    'Tiền COD': cod,
    'Phí Ship': fee,
    'Trạng thái ĐH': status === 'Đã giao hàng' ? 'Đã giao' : status,
    'Cân nặng (kg)': weight
  };
});
fs.writeFileSync(path.join(samplesDir, 'ghtk_statement.csv'), "\uFEFF" + toCSV(ghtkHeaders, ghtkData), 'utf8');

// 3. Generate ViettelPost Sample (Excel format for variety)
// Header: Mã bưu gửi, Mã tham chiếu, Số tiền thu hộ, Cước phí, Trạng thái, Trọng lượng (gram)
const vpData = internalData.slice(10, 15).map((row, index) => {
  return {
    'Mã bưu gửi': `VT-000${index + 1}`,
    'Mã tham chiếu': row['mã đơn'],
    'Số tiền thu hộ': row['thu hộ'],
    'Cước phí': row['phí ship'],
    'Trạng thái': row['trạng thái'] === 'Đã giao hàng' ? 'Phát thành công' : row['trạng thái'],
    'Trọng lượng (gram)': row['khối lượng']
  };
});

// Write to XLSX
const vpWs = XLSX.utils.json_to_sheet(vpData);
const vpWb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(vpWb, vpWs, 'Statement');
XLSX.writeFile(vpWb, path.join(samplesDir, 'viettelpost_statement.xlsx'));

console.log("Carrier samples generated successfully in public/samples/");
