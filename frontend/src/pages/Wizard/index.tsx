import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Check, ChevronRight, PlayCircle, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useImportStore } from "@/store/importStore"
import { UploadZone } from "@/components/import/UploadZone"
import { DataPreview } from "@/components/import/DataPreview"
import { ColumnMappingStudio } from "@/components/import/ColumnMappingStudio"
import { ClientImportAdapter } from "@/domain/import/ClientImportAdapter"
import { Button } from "@/components/ui/button"
import { ReconciliationPulse } from "@/components/dashboard/ReconciliationPulse"

const steps = [
  { id: 1, title: "Cấu hình" },
  { id: 2, title: "Tải dữ liệu nội bộ" },
  { id: 3, title: "Mapping cột" },
  { id: 4, title: "Chuẩn hóa & Địa chỉ" },
  { id: 5, title: "Bảng kê" },
  { id: 6, title: "Mapping bảng kê" },
  { id: 7, title: "Chạy đối soát" },
  { id: 8, title: "Kết quả" },
]

export function Wizard() {
  const [currentStep, setCurrentStep] = useState(0)
  const navigate = useNavigate()
  
  const store = useImportStore()

  // For Internal Data
  const handleInternalFileSelect = async (file: File) => {
    store.setFile("internal", file)
    store.setIsProcessing("internal", true)
    store.setError("internal", null)
    
    try {
      const adapter = new ClientImportAdapter()
      const result = await adapter.parsePreview(file, "internal", (p) => store.setProgress("internal", p))
      store.setParseResult("internal", result)
      store.autoMap("internal", result.schema.inferences)
      
      setTimeout(() => {
        store.setIsProcessing("internal", false)
        setCurrentStep(2) // Jump to mapping
      }, 500)
    } catch (err: any) {
      store.setError("internal", err.message)
    }
  }

  // For Carrier Data
  const handleCarrierFileSelect = async (file: File) => {
    store.setFile("carrier", file)
    store.setIsProcessing("carrier", true)
    store.setError("carrier", null)
    
    try {
      const adapter = new ClientImportAdapter()
      const result = await adapter.parsePreview(file, "carrier", (p) => store.setProgress("carrier", p))
      store.setParseResult("carrier", result)
      store.autoMap("carrier", result.schema.inferences)
      
      setTimeout(() => {
        store.setIsProcessing("carrier", false)
        setCurrentStep(5) // Jump to mapping carrier
      }, 500)
    } catch (err: any) {
      store.setError("carrier", err.message)
    }
  }

  const handleNext = async () => {
    if (currentStep === 5) { // From carrier mapping to reconcile
      setCurrentStep(6)
      try {
        const adapter = new ClientImportAdapter()
        const results = await adapter.runReconciliation(
          store.internal.file!,
          store.carrier.file!,
          store.internal.mappings,
          store.carrier.mappings
        )
        store.setReconResults(results)
        
        setTimeout(() => {
          setCurrentStep(7)
        }, 1500) // Fake delay for UX
      } catch (err: any) {
        alert("Lỗi đối soát: " + err.message)
      }
      return
    }

    if (currentStep === 7) {
      navigate("/exceptions")
      return
    }

    if (currentStep < steps.length - 1) {
      setCurrentStep(s => s + 1)
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(s => s - 1)
    }
  }

  return (
    <div className="h-[calc(100vh-64px)] overflow-hidden flex flex-col bg-background">
      <div className="flex-1 p-6 flex flex-col mx-auto w-full max-w-6xl overflow-hidden">
        
        {/* Top Header / Progress */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight mb-6">Tạo đối soát mới</h1>
          
          <div className="flex items-center justify-between relative">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-muted -z-10 -translate-y-1/2" />
            
            {steps.map((step, idx) => {
              const isActive = idx === currentStep
              const isCompleted = idx < currentStep

              return (
                <div key={step.id} className="flex flex-col items-center gap-2 bg-background px-2 relative z-0">
                  <div 
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors shadow-sm",
                      isActive ? "bg-primary text-primary-foreground ring-4 ring-primary/20" : 
                      isCompleted ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border-2 border-border"
                    )}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : step.id}
                  </div>
                  <span className={cn(
                    "text-xs font-medium max-w-[80px] text-center",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}>
                    {step.title}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-0 bg-card border rounded-lg shadow-sm flex flex-col overflow-hidden">
          <div className="flex-1 overflow-auto p-6 lg:p-10">
            {currentStep === 0 && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center space-y-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                  <PlayCircle className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Bắt đầu phiên đối soát</h2>
                <p className="text-muted-foreground">
                  OpsFlow sẽ hướng dẫn bạn qua từng bước từ việc tải dữ liệu nội bộ đến đối soát bảng kê của nhà vận chuyển.
                </p>
                <div className="grid grid-cols-2 gap-4 w-full mt-8">
                  <div className="p-4 border rounded-lg text-left bg-muted/30">
                    <h3 className="font-semibold mb-1">Dữ liệu nội bộ</h3>
                    <p className="text-xs text-muted-foreground">Excel từ phần mềm bán hàng/ERP</p>
                  </div>
                  <div className="p-4 border rounded-lg text-left bg-muted/30">
                    <h3 className="font-semibold mb-1">Dữ liệu đối tác</h3>
                    <p className="text-xs text-muted-foreground">Bảng kê từ GHN, GHTK, Viettel Post</p>
                  </div>
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold tracking-tight">Tải dữ liệu nội bộ</h2>
                  <p className="text-muted-foreground mt-2">
                    Kéo thả file Excel hoặc CSV xuất từ hệ thống bán hàng của bạn vào đây
                  </p>
                </div>
                <UploadZone 
                  file={store.internal.file}
                  isProcessing={store.internal.isProcessing}
                  progress={store.internal.progress}
                  error={store.internal.error}
                  onFileSelect={handleInternalFileSelect}
                  onReset={() => store.reset("internal")}
                />
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-8">
                <ColumnMappingStudio 
                  sourceType="internal"
                  parseResult={store.internal.parseResult}
                  mappings={store.internal.mappings}
                  onUpdateMapping={(col, target) => store.updateMapping("internal", col, target)}
                />
                
                {store.internal.parseResult && (
                  <div className="pt-6 border-t">
                    <h3 className="font-semibold text-lg mb-4">Dữ liệu xem trước ({store.internal.parseResult.totalRows.toLocaleString()} dòng)</h3>
                    <DataPreview parseResult={store.internal.parseResult} />
                  </div>
                )}
              </div>
            )}

            {currentStep === 3 && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center space-y-6">
                 <ReconciliationPulse state="normalizing" />
                 <h2 className="text-2xl font-bold tracking-tight">Chuẩn hóa dữ liệu nội bộ</h2>
                 <p className="text-muted-foreground">
                   Web Worker đang phân tích và làm sạch dữ liệu: loại bỏ dấu câu thừa, nhận diện chuẩn tiền tệ và trích xuất địa chỉ.
                 </p>
              </div>
            )}

            {currentStep === 4 && (
              <div className="max-w-3xl mx-auto space-y-6">
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold tracking-tight">Tải bảng kê vận chuyển</h2>
                  <p className="text-muted-foreground mt-2">
                    Kéo thả file bảng kê đối soát của đối tác (GHN, GHTK, ...)
                  </p>
                </div>
                <UploadZone 
                  file={store.carrier.file}
                  isProcessing={store.carrier.isProcessing}
                  progress={store.carrier.progress}
                  error={store.carrier.error}
                  onFileSelect={handleCarrierFileSelect}
                  onReset={() => store.reset("carrier")}
                />
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-8">
                <ColumnMappingStudio 
                  sourceType="carrier"
                  parseResult={store.carrier.parseResult}
                  mappings={store.carrier.mappings}
                  onUpdateMapping={(col, target) => store.updateMapping("carrier", col, target)}
                />
                
                {store.carrier.parseResult && (
                  <div className="pt-6 border-t">
                    <h3 className="font-semibold text-lg mb-4">Dữ liệu xem trước ({store.carrier.parseResult.totalRows.toLocaleString()} dòng)</h3>
                    <DataPreview parseResult={store.carrier.parseResult} />
                  </div>
                )}
              </div>
            )}

            {currentStep === 6 && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center space-y-6">
                 <ReconciliationPulse state="matching" />
                 <h2 className="text-2xl font-bold tracking-tight">Reconciliation Engine đang chạy</h2>
                 <p className="text-muted-foreground">
                   OpsFlow đang so khớp bằng thuật toán Heuristic, tìm ra những đơn hàng bị lệch COD, Phí ship, hoặc sai trạng thái...
                 </p>
              </div>
            )}

            {currentStep === 7 && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto text-center space-y-6">
                 <CheckCircle2 className="w-16 h-16 text-primary" />
                 <h2 className="text-2xl font-bold tracking-tight">Đối soát hoàn tất!</h2>
                 <p className="text-muted-foreground">
                   Quá trình đối soát đã hoàn thành. Nhấp vào nút "Xem chi tiết" để mở lưới dữ liệu ngoại lệ.
                 </p>
              </div>
            )}
          </div>
          
          {/* Bottom Actions */}
          <div className="p-4 border-t bg-muted/20 flex justify-between items-center">
            <Button 
              variant="outline" 
              onClick={handlePrev}
              disabled={currentStep === 0}
            >
              Quay lại
            </Button>
            
            <div className="flex gap-2">
              <Button 
                variant="default"
                onClick={handleNext}
                disabled={
                  (currentStep === 1 && !store.internal.file) ||
                  (currentStep === 4 && !store.carrier.file)
                }
              >
                {currentStep === steps.length - 1 ? (
                  "Xem Báo Cáo"
                ) : (
                  <>
                    Tiếp tục
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
