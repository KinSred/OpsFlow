import { BarChart, Clock, CheckCircle2, AlertCircle, FileSpreadsheet } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ReconciliationPulse } from "@/components/dashboard/ReconciliationPulse"
import { useImportStore } from "@/store/importStore"
import { Link } from "react-router-dom"
import type { ReconciliationIssue, ReconRecord } from "@/domain/reconciliation/engine"

export function Dashboard() {
  const reconResults = useImportStore(state => state.reconResults) as ReconRecord[]
  const resolutionMap = useImportStore(state => state.resolutionMap)

  // Calculating stats based on real data if available
  const hasData = reconResults && reconResults.length > 0
  
  const totalOrders = hasData ? reconResults.length : 12450
  
  const exceptions = hasData ? reconResults.filter(r => !r.isMatch).length : 342
  
  let totalDiff = 0
  if (hasData) {
    reconResults.forEach(r => {
      if (!r.isMatch) {
        r.issues.forEach((issue: ReconciliationIssue) => {
          if (typeof issue.difference === "number") {
            totalDiff += issue.difference
          }
        })
      }
    })
  }
  
  const formattedDiff = hasData 
    ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalDiff)
    : "12,500,000 ₫"

  // Count resolved issues
  let totalIssues = 0
  let resolvedCount = 0
  if (hasData) {
    reconResults.forEach(r => {
      r.issues.forEach(i => {
        totalIssues++
        const key = `${r.trackingCode || r.orderCode || 'unknown'}_${i.issueType}`
        if (resolutionMap[key]) resolvedCount++
      })
    })
  }

  const resolutionRate = totalIssues > 0 ? Math.round((resolvedCount / totalIssues) * 100) : (hasData ? 100 : 45)

  return (
    <div className="flex-1 p-6 space-y-6 overflow-auto">
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tổng quan Đối soát</h1>
          <p className="text-muted-foreground mt-1">
            {hasData ? "Kết quả từ lần đối soát gần nhất" : "Đây là dữ liệu mẫu. Hãy tạo phiên đối soát mới để thấy số liệu thực tế."}
          </p>
        </div>
        <div className="flex gap-2">
          {!hasData && (
            <Button variant="default" asChild>
              <Link to="/wizard">
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Đối soát mới
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng đơn hàng</CardTitle>
            <BarChart className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOrders.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">Trong kỳ đối soát hiện tại</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn có ngoại lệ</CardTitle>
            <AlertCircle className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{exceptions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">Lệch phí, COD, hoặc trạng thái</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng tiền chênh lệch</CardTitle>
            <Clock className="w-4 h-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">{formattedDiff}</div>
            <p className="text-xs text-muted-foreground mt-1">Cần xác minh với đối tác</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tỷ lệ xử lý lỗi</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{resolutionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">{resolvedCount}/{totalIssues} lỗi đã được xử lý</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Luồng dữ liệu thời gian thực</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Reuse our pulse component here */}
              <div className="h-[300px] w-full border rounded-md overflow-hidden bg-muted/20">
                <ReconciliationPulse state={hasData ? "completed" : "idle"} />
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-6">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Ngoại lệ hàng đầu</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { title: "Lệch phí vận chuyển (Ghép nối sai tuyến)", value: "34%" },
                  { title: "Không tìm thấy mã đơn hàng đối ứng", value: "28%" },
                  { title: "Sai lệch tiền COD", value: "22%" },
                  { title: "Cân nặng vượt mức", value: "16%" }
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm">{item.title}</span>
                    <span className="text-sm font-medium">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
