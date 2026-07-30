import { useState, useRef } from "react"
import { UploadCloud, FileSpreadsheet, FileText, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "../ui/button"
import { Progress } from "../ui/progress"
import { cn } from "@/lib/utils"

interface UploadZoneProps {
  file: File | null
  isProcessing: boolean
  progress: number
  error: string | null
  onFileSelect: (file: File) => void
  onReset: () => void
}

export function UploadZone({ file, isProcessing, progress, error, onFileSelect, onReset }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const validateAndSetFile = (selectedFile: File) => {
    // Demo validation
    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File quá lớn! Vui lòng chọn file dưới 10MB.")
      return
    }
    const ext = selectedFile.name.split('.').pop()?.toLowerCase()
    if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
      alert("Định dạng không hỗ trợ. Vui lòng chọn file Excel hoặc CSV.")
      return
    }
    
    onFileSelect(selectedFile)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0])
    }
  }

  if (file) {
    const isError = error !== null
    const isSuccess = !isProcessing && !isError && progress === 100

    return (
      <div className={cn(
        "border rounded-lg p-6 bg-card transition-all",
        isError ? "border-destructive/50" : isSuccess ? "border-primary/50" : "border-border"
      )}>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-4">
            <div className={cn(
              "p-3 rounded-full",
              isError ? "bg-destructive/10 text-destructive" : isSuccess ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
            )}>
              {file.name.endsWith('.csv') ? <FileText className="w-6 h-6" /> : <FileSpreadsheet className="w-6 h-6" />}
            </div>
            <div>
              <p className="font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          </div>
          
          <Button variant="ghost" size="sm" onClick={onReset} disabled={isProcessing}>
            Đổi file khác
          </Button>
        </div>

        <div className="mt-6 space-y-2">
          <div className="flex justify-between text-sm">
            <span>
              {isError ? "Lỗi xử lý file" : isSuccess ? "Phân tích thành công" : "Đang phân tích dữ liệu..."}
            </span>
            <span className={isError ? "text-destructive" : isSuccess ? "text-primary" : "text-muted-foreground"}>
              {progress}%
            </span>
          </div>
          <Progress value={progress} className={isError ? "bg-destructive/20" : ""} />
        </div>

        {isError && (
          <div className="mt-4 p-3 bg-destructive/10 text-destructive rounded-md text-sm flex items-center">
            <AlertCircle className="w-4 h-4 mr-2" />
            {error}
          </div>
        )}
        
        {isSuccess && (
          <div className="mt-4 p-3 bg-primary/10 text-primary rounded-md text-sm flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Sẵn sàng để tiếp tục ghép nối cột
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div 
        className={cn(
          "border-2 border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer",
          isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={inputRef}
          className="hidden" 
          accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
          onChange={handleFileChange}
        />
        
        <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <UploadCloud className="w-6 h-6 text-primary" />
        </div>
        
        <h3 className="text-lg font-semibold mb-1">Kéo thả file vào đây</h3>
        <p className="text-sm text-muted-foreground mb-6">
          hoặc click để chọn file từ máy tính
        </p>
        
        <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
          <span className="px-2 py-1 bg-muted rounded">.XLSX</span>
          <span className="px-2 py-1 bg-muted rounded">.CSV</span>
          <span className="px-2 py-1 bg-muted rounded">Tối đa 10MB</span>
        </div>
      </div>

      <div className="text-center text-sm text-muted-foreground p-4 bg-muted/30 rounded-lg flex flex-col items-center gap-2 mt-4">
        <div>
          Không có file thật? Thử ngay với dữ liệu mẫu
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button variant="link" className="h-auto p-0" asChild>
            <a href="/samples/internal_data_sample.xlsx" download>Mẫu Nội Bộ (Excel)</a>
          </Button>
          <span>|</span>
          <Button variant="link" className="h-auto p-0" asChild>
            <a href="/samples/ghn_statement.csv" download>Bảng Kê GHN (CSV)</a>
          </Button>
          <span>|</span>
          <Button variant="link" className="h-auto p-0" asChild>
            <a href="/samples/ghtk_statement.csv" download>Bảng Kê GHTK (CSV)</a>
          </Button>
          <span>|</span>
          <Button variant="link" className="h-auto p-0" asChild>
            <a href="/samples/viettelpost_statement.xlsx" download>Bảng Kê ViettelPost (Excel)</a>
          </Button>
        </div>
      </div>
    </div>
  )
}
