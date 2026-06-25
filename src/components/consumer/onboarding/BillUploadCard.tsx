import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Upload, Loader2, CheckCircle2, XCircle, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ExtractedBillData {
  discom_name: string;
  voltage_level: string;
  sanctioned_load: string;
  consumer_number: string;
  meter_number: string;
  billing_address: string;
  state: string;
  district: string;
  pin_code: string;
  factory_name: string;
  tariff_code: string;
}

interface BillUploadCardProps {
  onDataExtracted: (data: ExtractedBillData) => void;
  isProcessing?: boolean;
}

const BillUploadCard = ({ onDataExtracted, isProcessing: externalProcessing }: BillUploadCardProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [extractionStatus, setExtractionStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const processing = isProcessing || externalProcessing;

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      processFile(files[0]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const processFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only');
      setExtractionStatus('error');
      setErrorMessage('Only PDF files are accepted');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      setExtractionStatus('error');
      setErrorMessage('File size exceeds 10MB limit');
      return;
    }

    setUploadedFile(file);
    setIsProcessing(true);
    setExtractionStatus('idle');
    setErrorMessage('');

    try {
      const base64 = await fileToBase64(file);
      
      const { data: result, error } = await supabase.functions.invoke('parse-utility-bill', {
        body: { pdf_base64: base64 }
      });

      if (error) throw error;

      if (result.success && result.data) {
        setExtractionStatus('success');
        onDataExtracted(result.data);
        toast.success('Bill data extracted successfully!');
      } else {
        throw new Error(result.message || 'Failed to extract bill data');
      }
    } catch (error) {
      console.error('Bill parsing error:', error);
      setExtractionStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to process bill');
      toast.error('Failed to extract bill data. You can fill in the details manually.');
    } finally {
      setIsProcessing(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
    });
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setExtractionStatus('idle');
    setErrorMessage('');
  };

  // Compact layout - inline display
  return (
    <Card className="border-dashed border bg-gradient-to-r from-primary/5 to-transparent">
      <CardContent className="p-4">
        {!uploadedFile ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`
              relative rounded-lg border border-dashed p-4 text-center transition-all cursor-pointer
              ${isDragging 
                ? 'border-primary bg-primary/10' 
                : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
              }
            `}
          >
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left flex-1">
                <p className="font-medium text-sm">Auto-fill with Utility Bill</p>
                <p className="text-xs text-muted-foreground">
                  Drop PDF here or click to browse (Max 10MB)
                </p>
              </div>
              <Upload className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            {/* File Info */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <FileText className="w-6 h-6 text-primary shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm truncate">{uploadedFile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(uploadedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>

            {/* Status */}
            {processing && (
              <div className="flex items-center gap-2 text-primary">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-xs">Extracting...</span>
              </div>
            )}

            {extractionStatus === 'success' && (
              <div className="flex items-center gap-2 text-emerald-500">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs">Extracted</span>
              </div>
            )}

            {extractionStatus === 'error' && (
              <div className="flex items-center gap-2 text-destructive">
                <XCircle className="w-4 h-4" />
                <span className="text-xs">Failed</span>
              </div>
            )}

            {!processing && (
              <Button variant="ghost" size="sm" onClick={resetUpload} className="h-7 text-xs">
                Change
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BillUploadCard;
