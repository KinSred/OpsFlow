import { useState } from "react"
import { useImportStore } from "@/store/importStore"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileWarning, Download, CheckCircle2, MessageSquareWarning } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ReconciliationIssue } from "@/domain/reconciliation/engine"
import * as XLSX from "xlsx"

type FilterTab = "all" | "pending" | "accepted" | "disputed"

export function Exceptions() {
  const { reconResults, resolutionMap, acceptIssue, disputeIssue } = useImportStore()
  const [activeTab, setActiveTab] = useState<FilterTab>("all")
  
  if (!reconResults || reconResults.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8">
        <FileWarning className="w-16 h-16 mb-4 opacity-50" />
        <h2 className="text-xl font-semibold mb-2">Chưa có kết quả đối soát</h2>
        <p>Vui lòng chạy luồng Wizard "Đối soát mới" để xem danh sách ngoại lệ.</p>
      </div>
    )
  }

  // Flatten issues for display
  const allIssues = reconResults.flatMap(record => 
    record.issues.map((issue: ReconciliationIssue) => {
      const key = `${record.trackingCode || record.orderCode || 'unknown'}_${issue.issueType}`
      return {
        record,
        issue,
        key,
        resolution: resolutionMap[key] || "pending"
      }
    })
  )

  const filteredIssues = allIssues.filter(item => {
    if (activeTab === "all") return true
    return item.resolution === activeTab
  })
  
  const handleExport = () => {
    const summaryData = [
      { "Chỉ số": "Tổng số đơn xử lý", "Giá trị": reconResults.length },
      { "Chỉ số": "Số đơn khớp hoàn toàn", "Giá trị": reconResults.filter(r => r.isMatch).length },
      { "Chỉ số": "Số đơn có ngoại lệ", "Giá trị": reconResults.filter(r => !r.isMatch).length },
    ]

    const exceptionsData = allIssues.map(item => ({
      "Mã Vận Đơn": item.record.trackingCode || "",
      "Mã Đơn Hàng": item.record.orderCode || "",
      "Loại Lỗi": item.issue.issueType,
      "Trường Dữ Liệu": item.issue.fieldName,
      "Giá Trị Nội Bộ": item.issue.internalValue,
      "Giá Trị Đối Tác": item.issue.carrierValue,
      "Chênh Lệch": item.issue.difference || "",
      "Trạng Thái Xử Lý": item.resolution === "accepted" ? "Đã chấp nhận" : item.resolution === "disputed" ? "Khiếu nại" : "Chưa xử lý"
    }))

    const wb = XLSX.utils.book_new()
    const wsSummary = XLSX.utils.json_to_sheet(summaryData)
    const wsExceptions = XLSX.utils.json_to_sheet(exceptionsData)

    XLSX.utils.book_append_sheet(wb, wsSummary, "Tổng hợp")
    XLSX.utils.book_append_sheet(wb, wsExceptions, "Ngoại lệ")

    XLSX.writeFile(wb, "OpsFlow_Reconciliation_Report.xlsx")
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-background">
      <div className="flex items-center justify-between p-6 pb-4 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Xử lý Ngoại lệ</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Phát hiện {allIssues.length} trường hợp cần xử lý.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Xuất Excel
          </Button>
        </div>
      </div>

      <div className="px-6 pt-4 flex gap-4 border-b">
        {(["all", "pending", "accepted", "disputed"] as FilterTab[]).map(tab => {
          const count = tab === "all" ? allIssues.length : allIssues.filter(i => i.resolution === tab).length
          const labels = {
            "all": "Tất cả",
            "pending": "Chưa xử lý",
            "accepted": "Đã chấp nhận",
            "disputed": "Đang khiếu nại"
          }
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {labels[tab]} ({count})
            </button>
          )
        })}
      </div>

      <div className="flex-1 p-6 overflow-auto">
        <div className="border rounded-md shadow-sm bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              <TableRow>
                <TableHead className="w-[15%]">Tham chiếu</TableHead>
                <TableHead className="w-[20%]">Lỗi phát hiện</TableHead>
                <TableHead className="w-[25%]">Chi tiết chênh lệch</TableHead>
                <TableHead className="w-[20%]">Đề xuất xử lý</TableHead>
                <TableHead className="w-[20%] text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredIssues.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                    Không có dữ liệu trong mục này
                  </TableCell>
                </TableRow>
              ) : filteredIssues.map(({ record, issue, key, resolution }) => (
                <TableRow key={key}>
                  <TableCell className="font-medium align-top">
                    <div className="space-y-1">
                      <div>{record.trackingCode || "N/A"}</div>
                      <div className="text-xs text-muted-foreground">MĐ: {record.orderCode || "N/A"}</div>
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="space-y-2">
                      <Badge variant={issue.severity === "high" ? "destructive" : "warning"} className="font-medium">
                        {issue.issueType}
                      </Badge>
                      <div className="text-sm text-muted-foreground">{issue.explanation}</div>
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="text-sm space-y-1">
                      <div><span className="text-muted-foreground">Trường:</span> {issue.fieldName}</div>
                      <div><span className="text-muted-foreground">Nội bộ:</span> <span className="font-medium">{String(issue.internalValue)}</span></div>
                      <div><span className="text-muted-foreground">Đối tác:</span> <span className="font-medium">{String(issue.carrierValue)}</span></div>
                      {issue.difference !== null && (
                        <div className="text-destructive font-medium mt-1">Lệch: {issue.difference} (Dung sai: {issue.tolerance})</div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="text-sm">
                      {issue.recommendedAction}
                    </div>
                  </TableCell>
                  <TableCell className="text-right align-top">
                    {resolution === "pending" ? (
                      <div className="flex gap-2 justify-end">
                         <Button variant="outline" size="sm" onClick={() => disputeIssue(key)}>
                           Khiếu nại
                         </Button>
                         <Button variant="default" size="sm" onClick={() => acceptIssue(key)}>
                           Chấp nhận
                         </Button>
                      </div>
                    ) : resolution === "accepted" ? (
                      <Badge variant="success" className="bg-green-500/10 text-green-600 border-green-200">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Đã chấp nhận
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="bg-red-500/10 text-red-600 border-red-200">
                        <MessageSquareWarning className="w-3 h-3 mr-1" /> Đang khiếu nại
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
