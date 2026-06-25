import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowRight,
  ArrowLeft,
  FileText,
  Upload,
  X,
  Check,
  Zap,
  FileSpreadsheet,
  FileCheck,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface BillUploadStepProps {
  usesOpenAccess: boolean;
  onNext: () => void;
  onBack: () => void;
}

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  month?: string;
  type: "discom" | "oa_obligation" | "oa_settlement" | "noc";
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const BillUploadStep = ({ usesOpenAccess, onNext, onBack }: BillUploadStepProps) => {
  const [discomBills, setDiscomBills] = useState<UploadedFile[]>([]);
  const [oaObligationReports, setOaObligationReports] = useState<UploadedFile[]>([]);
  const [oaSettlementReports, setOaSettlementReports] = useState<UploadedFile[]>([]);
  const [nocDocuments, setNocDocuments] = useState<UploadedFile[]>([]);
  
  const discomInputRef = useRef<HTMLInputElement>(null);
  const oaObligationInputRef = useRef<HTMLInputElement>(null);
  const oaSettlementInputRef = useRef<HTMLInputElement>(null);
  const nocInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (
    files: FileList | null,
    type: "discom" | "oa_obligation" | "oa_settlement" | "noc",
    setter: React.Dispatch<React.SetStateAction<UploadedFile[]>>
  ) => {
    if (!files) return;

    const newFiles: UploadedFile[] = Array.from(files).map((file, index) => ({
      id: `${Date.now()}-${index}`,
      name: file.name,
      size: file.size,
      type,
    }));

    setter((prev) => [...prev, ...newFiles]);
    toast.success(`${newFiles.length} file(s) added`);
  };

  const removeFile = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<UploadedFile[]>>
  ) => {
    setter((prev) => prev.filter((f) => f.id !== id));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const discomProgress = Math.min((discomBills.length / 12) * 100, 100);

  const FileUploadZone = ({
    title,
    description,
    files,
    inputRef,
    onUpload,
    onRemove,
    icon: Icon,
    maxFiles,
    acceptedTypes = ".pdf,.jpg,.jpeg,.png",
  }: {
    title: string;
    description: string;
    files: UploadedFile[];
    inputRef: React.RefObject<HTMLInputElement>;
    onUpload: (files: FileList | null) => void;
    onRemove: (id: string) => void;
    icon: React.ElementType;
    maxFiles?: number;
    acceptedTypes?: string;
  }) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">{title}</span>
        </div>
        {maxFiles && (
          <Badge variant="outline" className="text-xs">
            {files.length}/{maxFiles}
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>

      {/* Upload Zone */}
      <div
        onClick={() => inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors",
          "hover:border-primary/50 hover:bg-primary/5",
          "border-border bg-muted/30"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={acceptedTypes}
          multiple
          className="hidden"
          onChange={(e) => onUpload(e.target.files)}
        />
        <Upload className="w-6 h-6 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          Click to upload or drag & drop
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          PDF, JPG, PNG (max 10MB each)
        </p>
      </div>

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center justify-between p-2 bg-background rounded-lg border"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(file.id);
                  }}
                >
                  <X className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* DISCOM Bills Section */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="w-4 h-4" />
            DISCOM Bills
            <Badge variant="secondary" className="ml-auto text-xs">Required</Badge>
          </CardTitle>
          <CardDescription className="text-xs">
            Upload your previous 12 months of DISCOM electricity bills for better analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Progress Indicator */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Upload Progress</span>
              <span className="font-medium">{discomBills.length}/12 months</span>
            </div>
            <Progress value={discomProgress} className="h-2" />
          </div>

          <FileUploadZone
            title="Monthly Bills"
            description="Upload PDF copies of your monthly DISCOM bills"
            files={discomBills}
            inputRef={discomInputRef}
            onUpload={(files) =>
              handleFileUpload(files, "discom", setDiscomBills)
            }
            onRemove={(id) => removeFile(id, setDiscomBills)}
            icon={FileText}
            maxFiles={12}
          />

          {discomBills.length === 0 && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5" />
              <p className="text-xs text-destructive">
                Upload at least a few months of bills for better savings analysis
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* OA Documents Section - Only show if user has Open Access */}
      {usesOpenAccess && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="w-4 h-4" />
              Open Access Documents
              <Badge variant="outline" className="ml-auto text-xs">Optional</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Upload your Open Access related documents for comprehensive analysis
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* OA Daily Obligation Reports */}
            <FileUploadZone
              title="Daily OA Obligation Reports"
              description="Upload your daily obligation reports from SLDC"
              files={oaObligationReports}
              inputRef={oaObligationInputRef}
              onUpload={(files) =>
                handleFileUpload(files, "oa_obligation", setOaObligationReports)
              }
              onRemove={(id) => removeFile(id, setOaObligationReports)}
              icon={FileSpreadsheet}
              acceptedTypes=".pdf,.csv,.xlsx,.xls"
            />

            {/* OA Settlement Reports */}
            <FileUploadZone
              title="OA Settlement Reports"
              description="Upload your monthly settlement reports"
              files={oaSettlementReports}
              inputRef={oaSettlementInputRef}
              onUpload={(files) =>
                handleFileUpload(files, "oa_settlement", setOaSettlementReports)
              }
              onRemove={(id) => removeFile(id, setOaSettlementReports)}
              icon={FileCheck}
              acceptedTypes=".pdf,.csv,.xlsx,.xls"
            />

            {/* NOC Documents */}
            <FileUploadZone
              title="NOC Documents"
              description="Upload your No Objection Certificates"
              files={nocDocuments}
              inputRef={nocInputRef}
              onUpload={(files) =>
                handleFileUpload(files, "noc", setNocDocuments)
              }
              onRemove={(id) => removeFile(id, setNocDocuments)}
              icon={FileCheck}
            />
          </CardContent>
        </Card>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <Button onClick={onNext} className="gap-2">
          Complete Setup
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

export default BillUploadStep;
