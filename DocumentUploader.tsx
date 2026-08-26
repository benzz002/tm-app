import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, FileText, Image as ImageIcon, File } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

interface DocumentUploaderProps {
  transactionId: number;
  onUploadComplete: () => void;
}

const DOCUMENT_TYPES = [
  { value: "national_id_front", label: "هوية وطنية (الوجه الأمامي)" },
  { value: "national_id_back", label: "هوية وطنية (الوجه الخلفي)" },
  { value: "driving_license", label: "رخصة القيادة" },
  { value: "financing_contract", label: "عقد التمويل" },
  { value: "vehicle_invoice", label: "فاتورة السيارة" },
  { value: "customs_card", label: "البطاقة الجمركية" },
  { value: "approval_letter", label: "خطاب الموافقة" },
  { value: "bank_statement", label: "كشف حساب بنكي" },
  { value: "salary_certificate", label: "تعريف راتب" },
  { value: "other", label: "أخرى" },
];

export default function DocumentUploader({ transactionId, onUploadComplete }: DocumentUploaderProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [documentType, setDocumentType] = useState<string>("");
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const uploadMutation = trpc.documents.upload.useMutation();

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  };

  const handleFiles = (files: File[]) => {
    // Filter valid files (images and PDFs, max 10MB each)
    const validFiles = files.filter(file => {
      const isValidType = file.type.startsWith('image/') || file.type === 'application/pdf';
      const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB
      
      if (!isValidType) {
        toast.error(`الملف ${file.name} غير مدعوم. يرجى رفع صور أو ملفات PDF فقط.`);
        return false;
      }
      
      if (!isValidSize) {
        toast.error(`الملف ${file.name} كبير جداً. الحد الأقصى 10 ميجابايت.`);
        return false;
      }
      
      return true;
    });

    setSelectedFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      toast.error("يرجى اختيار ملف واحد على الأقل");
      return;
    }

    if (!documentType) {
      toast.error("يرجى اختيار نوع المستند");
      return;
    }

    setIsUploading(true);

    try {
      // Upload files one by one
      for (const file of selectedFiles) {
        // Convert file to base64
        const base64 = await fileToBase64(file);
        
        // Call upload API
        await uploadMutation.mutateAsync({
          transactionId,
          documentType: documentType as any,
          documentName: file.name,
          fileData: base64.split(',')[1], // Remove data:image/... prefix
          mimeType: file.type,
        });
      }

      toast.success(`تم رفع ${selectedFiles.length} ملف بنجاح`);
      setSelectedFiles([]);
      setDocumentType("");
      onUploadComplete();
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("فشل رفع الملفات. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsUploading(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return <ImageIcon className="w-8 h-8 text-blue-500" />;
    if (file.type === 'application/pdf') return <FileText className="w-8 h-8 text-red-500" />;
    return <File className="w-8 h-8 text-gray-500" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <Card className="card-elegant">
      <CardContent className="py-6">
        <div className="space-y-4">
          {/* Document Type Selector */}
          <div>
            <Label>نوع المستند *</Label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger>
                <SelectValue placeholder="اختر نوع المستند" />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Drag & Drop Area */}
          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              isDragging ? 'border-primary bg-primary/5' : 'border-border'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">اسحب وأفلت الملفات هنا</p>
            <p className="text-sm text-muted-foreground mb-4">أو</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              اختر الملفات
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,application/pdf"
              className="hidden"
              onChange={handleFileSelect}
            />
            <p className="text-xs text-muted-foreground mt-4">
              الملفات المدعومة: صور (JPG, PNG) و PDF | الحد الأقصى: 10 ميجابايت لكل ملف
            </p>
          </div>

          {/* Selected Files List */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <Label>الملفات المحددة ({selectedFiles.length})</Label>
              <div className="space-y-2">
                {selectedFiles.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
                  >
                    {getFileIcon(file)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{file.name}</p>
                      <p className="text-sm text-muted-foreground">{formatFileSize(file.size)}</p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFile(index)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload Button */}
          <Button
            className="w-full"
            onClick={handleUpload}
            disabled={isUploading || selectedFiles.length === 0 || !documentType}
          >
            {isUploading ? "جاري الرفع..." : `رفع ${selectedFiles.length} ملف`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
