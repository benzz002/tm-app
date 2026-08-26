import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FileText,
  Image as ImageIcon,
  Download,
  Trash2,
  Eye,
  File,
} from "lucide-react";
import { toast } from "sonner";

interface Document {
  id: number;
  documentType: string;
  documentName: string;
  fileUrl: string;
  fileSize: number | null;
  mimeType: string | null;
  createdAt: Date;
}

interface DocumentGalleryProps {
  documents: Document[];
  onDelete: (id: number) => void;
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  national_id_front: "هوية وطنية (أمامي)",
  national_id_back: "هوية وطنية (خلفي)",
  driving_license: "رخصة قيادة",
  financing_contract: "عقد تمويل",
  vehicle_invoice: "فاتورة سيارة",
  customs_card: "بطاقة جمركية",
  approval_letter: "خطاب موافقة",
  bank_statement: "كشف حساب",
  salary_certificate: "تعريف راتب",
  other: "أخرى",
};

export default function DocumentGallery({ documents, onDelete }: DocumentGalleryProps) {
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const getDocumentIcon = (mimeType: string | null) => {
    if (!mimeType) return <File className="w-6 h-6" />;
    if (mimeType.startsWith('image/')) return <ImageIcon className="w-6 h-6 text-blue-500" />;
    if (mimeType === 'application/pdf') return <FileText className="w-6 h-6 text-red-500" />;
    return <File className="w-6 h-6 text-gray-500" />;
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return 'غير معروف';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handlePreview = (doc: Document) => {
    setSelectedDoc(doc);
    setIsPreviewOpen(true);
  };

  const handleDownload = (doc: Document) => {
    window.open(doc.fileUrl, '_blank');
    toast.success("جاري تحميل الملف...");
  };

  const handleDelete = (doc: Document) => {
    if (confirm(`هل أنت متأكد من حذف "${doc.documentName}"؟`)) {
      onDelete(doc.id);
    }
  };

  const groupedDocuments = documents.reduce((acc, doc) => {
    const type = doc.documentType;
    if (!acc[type]) acc[type] = [];
    acc[type].push(doc);
    return acc;
  }, {} as Record<string, Document[]>);

  if (documents.length === 0) {
    return (
      <Card className="card-elegant">
        <CardContent className="py-12 text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <p className="text-lg font-medium text-muted-foreground">لا توجد مستندات مرفقة</p>
          <p className="text-sm text-muted-foreground mt-2">قم برفع المستندات الخاصة بهذه المعاملة</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {Object.entries(groupedDocuments).map(([type, docs]) => (
          <Card key={type} className="card-elegant">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {getDocumentIcon(docs[0].mimeType)}
                {DOCUMENT_TYPE_LABELS[type] || type}
                <Badge variant="secondary">{docs.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {docs.map(doc => (
                  <div
                    key={doc.id}
                    className="border border-border rounded-lg p-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="flex items-start gap-3 mb-3">
                      {getDocumentIcon(doc.mimeType)}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{doc.documentName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(doc.fileSize)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(doc.createdAt).toLocaleDateString('ar-SA')}
                        </p>
                      </div>
                    </div>

                    {/* Thumbnail for images */}
                    {doc.mimeType?.startsWith('image/') && (
                      <div className="mb-3 rounded-lg overflow-hidden bg-muted">
                        <img
                          src={doc.fileUrl}
                          alt={doc.documentName}
                          className="w-full h-32 object-cover cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => handlePreview(doc)}
                        />
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handlePreview(doc)}
                      >
                        <Eye className="w-4 h-4 ml-2" />
                        معاينة
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(doc)}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(doc)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>{selectedDoc?.documentName}</DialogTitle>
          </DialogHeader>
          <div className="overflow-auto">
            {selectedDoc?.mimeType?.startsWith('image/') ? (
              <img
                src={selectedDoc.fileUrl}
                alt={selectedDoc.documentName}
                className="w-full h-auto"
              />
            ) : selectedDoc?.mimeType === 'application/pdf' ? (
              <iframe
                src={selectedDoc.fileUrl}
                className="w-full h-[70vh]"
                title={selectedDoc.documentName}
              />
            ) : (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">لا يمكن معاينة هذا النوع من الملفات</p>
                <Button className="mt-4" onClick={() => handleDownload(selectedDoc!)}>
                  <Download className="w-4 h-4 ml-2" />
                  تحميل الملف
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
