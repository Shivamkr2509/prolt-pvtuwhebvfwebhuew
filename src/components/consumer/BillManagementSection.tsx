import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  FileText, Upload, CheckCircle2, Calendar, 
  Trash2, ArrowLeft, ArrowRight, Check, XCircle, Copy, Info, Lock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, eachMonthOfInterval } from "date-fns";

interface BillRecord {
  id: string;
  bill_type: string;
  bill_month: string | null;
  bill_date: string | null;
  file_url: string;
  file_name: string | null;
  trade_breakdown: Record<string, number> | null;
  uploaded_at: string;
}

interface BulkUploadResult {
  uploaded: { month: string; fileName: string }[];
  duplicates: { month: string; fileName: string }[];
  errors: { fileName: string; reason: string }[];
}

interface BillManagementSectionProps {
  profileId: string;
  usesOpenAccess: boolean;
  oaStartDate?: string | null;
  onBack?: () => void;
  onComplete?: () => void;
}

export const BillManagementSection = ({ 
  profileId, 
  usesOpenAccess, 
  oaStartDate, 
  onBack, 
  onComplete 
}: BillManagementSectionProps) => {
  const navigate = useNavigate();
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [bulkUploadResult, setBulkUploadResult] = useState<BulkUploadResult | null>(null);

  // Previous calendar year
  const previousYear = new Date().getFullYear() - 1;
  const previousYearMonths = eachMonthOfInterval({
    start: new Date(previousYear, 0, 1),
    end: new Date(previousYear, 11, 1)
  });

  // Fetch bills on mount
  useEffect(() => {
    const fetchBills = async () => {
      try {
        const { data, error } = await supabase
          .from('consumer_bills')
          .select('*')
          .eq('profile_id', profileId)
          .order('uploaded_at', { ascending: false });

        if (error) throw error;
        setBills((data || []).map(bill => ({
          ...bill,
          trade_breakdown: bill.trade_breakdown as Record<string, number> | null
        })));
      } catch (error) {
        console.error('Error fetching bills:', error);
        toast.error('Failed to load bills');
      } finally {
        setIsLoading(false);
      }
    };

    if (profileId && profileId !== 'demo') {
      fetchBills();
    } else {
      setIsLoading(false);
    }
  }, [profileId]);

  // Get DISCOM bills for previous year only
  const discomBillsForYear = bills.filter(bill => {
    if (bill.bill_type !== 'discom' || !bill.bill_month) return false;
    const billDate = new Date(bill.bill_month);
    return billDate.getFullYear() === previousYear;
  });

  const uploadedMonths = new Set(
    discomBillsForYear.map(bill => format(new Date(bill.bill_month!), 'MMM'))
  );

  const missingMonths = previousYearMonths.filter(
    month => !uploadedMonths.has(format(month, 'MMM'))
  );

  const uploadProgress = ((12 - missingMonths.length) / 12) * 100;

  // Extract month from filename
  const extractMonthFromFilename = (filename: string): string | null => {
    const monthPatterns = [
      /jan(?:uary)?/i, /feb(?:ruary)?/i, /mar(?:ch)?/i, /apr(?:il)?/i,
      /may/i, /jun(?:e)?/i, /jul(?:y)?/i, /aug(?:ust)?/i,
      /sep(?:t(?:ember)?)?/i, /oct(?:ober)?/i, /nov(?:ember)?/i, /dec(?:ember)?/i
    ];
    
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 0; i < monthPatterns.length; i++) {
      if (monthPatterns[i].test(filename)) {
        return monthNames[i];
      }
    }

    // Try YYYY-MM or MM-YYYY patterns
    const datePatterns = [
      /(\d{4})[_-](\d{2})/,
      /(\d{2})[_-](\d{4})/,
      /(\d{2})[_-](\d{2})[_-](\d{4})/
    ];

    for (const pattern of datePatterns) {
      const match = filename.match(pattern);
      if (match) {
        let monthNum: number;
        if (match.length === 3) {
          monthNum = parseInt(match[1].length === 4 ? match[2] : match[1]);
        } else if (match.length === 4) {
          monthNum = parseInt(match[2]);
        } else {
          continue;
        }
        if (monthNum >= 1 && monthNum <= 12) {
          return monthNames[monthNum - 1];
        }
      }
    }

    return null;
  };

  const handleFileUpload = async (
    file: File,
    billType: 'discom' | 'oa_settlement' | 'daily_obligation',
    billMonth?: Date
  ) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${profileId}/${billType}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('consumer-bills')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('consumer-bills')
      .getPublicUrl(fileName);

    const { error: dbError } = await supabase
      .from('consumer_bills')
      .insert({
        profile_id: profileId,
        bill_type: billType,
        bill_month: billMonth ? format(billMonth, 'yyyy-MM-dd') : null,
        file_url: publicUrl,
        file_name: file.name,
        uploaded_at: new Date().toISOString()
      });

    if (dbError) throw dbError;
  };

  const handleBulkUpload = async (files: FileList) => {
    setIsUploading(true);
    const result: BulkUploadResult = {
      uploaded: [],
      duplicates: [],
      errors: []
    };

    // Get existing bills for duplicate check
    const existingMonths = new Set(
      discomBillsForYear.map(bill => format(new Date(bill.bill_month!), 'MMM'))
    );

    // Track months being uploaded in this batch
    const batchMonths = new Set<string>();

    for (const file of Array.from(files)) {
      try {
        const extractedMonth = extractMonthFromFilename(file.name);
        
        if (!extractedMonth) {
          result.errors.push({
            fileName: file.name,
            reason: 'Could not determine month from filename'
          });
          continue;
        }

        // Check for duplicates in existing bills
        if (existingMonths.has(extractedMonth)) {
          result.duplicates.push({
            month: extractedMonth,
            fileName: file.name
          });
          continue;
        }

        // Check for duplicates within current batch
        if (batchMonths.has(extractedMonth)) {
          result.duplicates.push({
            month: extractedMonth,
            fileName: file.name
          });
          continue;
        }

        // Find the matching month date for previous year
        const monthIndex = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(extractedMonth);
        const billMonth = new Date(previousYear, monthIndex, 1);

        await handleFileUpload(file, 'discom', billMonth);
        result.uploaded.push({
          month: extractedMonth,
          fileName: file.name
        });
        
        batchMonths.add(extractedMonth);
        existingMonths.add(extractedMonth);

      } catch (error) {
        result.errors.push({
          fileName: file.name,
          reason: 'Upload failed'
        });
      }
    }

    setBulkUploadResult(result);
    
    // Reload bills
    const { data } = await supabase
      .from('consumer_bills')
      .select('*')
      .eq('profile_id', profileId)
      .order('uploaded_at', { ascending: false });
    
    if (data) {
      setBills(data.map(bill => ({
        ...bill,
        trade_breakdown: bill.trade_breakdown as Record<string, number> | null
      })));
    }

    setIsUploading(false);

    if (result.uploaded.length > 0) {
      toast.success(`${result.uploaded.length} bill(s) uploaded successfully`);
    }
    if (result.duplicates.length > 0) {
      toast.info(`${result.duplicates.length} duplicate(s) skipped`);
    }
    if (result.errors.length > 0) {
      toast.error(`${result.errors.length} file(s) failed to upload`);
    }
  };

  const handleDelete = async (billId: string) => {
    try {
      const { error } = await supabase
        .from('consumer_bills')
        .delete()
        .eq('id', billId);

      if (error) throw error;
      
      toast.success('Bill deleted');
      setBills(prev => prev.filter(b => b.id !== billId));
    } catch (error) {
      toast.error('Failed to delete bill');
    }
  };

  const handleContinue = () => {
    navigate('/consumer-home');
  };

  // Always allow continue - no missing months gate
  const canContinue = true;
  const allMonthsUploaded = missingMonths.length === 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Bill Upload
              </CardTitle>
              <CardDescription className="mt-1">
                Upload all DISCOM bills of previous year
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Tabs defaultValue="discom" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-4">
              <TabsTrigger value="discom" className="text-xs">Monthly DISCOM Bills</TabsTrigger>
              <TabsTrigger value="daily" disabled={!usesOpenAccess} className="text-xs">
                Daily OA Reports
              </TabsTrigger>
              <TabsTrigger value="oa" disabled={!usesOpenAccess} className="text-xs">
                Monthly OA Settlement
              </TabsTrigger>
              <TabsTrigger value="noc" disabled={!usesOpenAccess} className="text-xs flex items-center gap-1">
                {!usesOpenAccess && <Lock className="h-3 w-3" />}
                NOC
              </TabsTrigger>
            </TabsList>

            <TabsContent value="discom" className="space-y-4">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Upload Progress</span>
                  <span className="font-medium">{12 - missingMonths.length}/12 months</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>

              {/* Acknowledgement Banner */}
              {discomBillsForYear.length > 0 && discomBillsForYear.length < 12 && (
                <Alert className="border-amber-500/50 bg-amber-500/10">
                  <CheckCircle2 className="h-4 w-4 text-amber-500" />
                  <AlertDescription className="text-amber-700 dark:text-amber-300">
                    You have uploaded {discomBillsForYear.length} bill{discomBillsForYear.length > 1 ? 's' : ''} out of 12
                  </AlertDescription>
                </Alert>
              )}

              {/* Success Banner when all uploaded */}
              {allMonthsUploaded && (
                <Alert className="border-green-500/50 bg-green-500/10">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <AlertDescription className="text-green-700 dark:text-green-300">
                    All 12 bills have been uploaded successfully!
                  </AlertDescription>
                </Alert>
              )}

              {/* Info about uploading later */}
              {discomBillsForYear.length > 0 && discomBillsForYear.length < 12 && (
                <Alert className="border-blue-500/30 bg-blue-500/5">
                  <Info className="h-4 w-4 text-blue-500" />
                  <AlertDescription className="text-blue-700 dark:text-blue-300 text-xs">
                    You can upload the remaining bills later from your Dashboard
                  </AlertDescription>
                </Alert>
              )}

              {/* Bulk Upload Zone */}
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                  isUploading ? 'border-primary/50 bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files.length > 0) {
                    handleBulkUpload(e.dataTransfer.files);
                  }
                }}
              >
                <input
                  type="file"
                  id="bulk-upload"
                  className="hidden"
                  multiple
                  accept=".pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleBulkUpload(e.target.files);
                    }
                  }}
                />
                <label
                  htmlFor="bulk-upload"
                  className="cursor-pointer flex flex-col items-center gap-3"
                >
                  {isUploading ? (
                    <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
                  ) : (
                    <Upload className="h-8 w-8 text-muted-foreground" />
                  )}
                  <div>
                    <p className="font-medium text-sm">
                      {isUploading ? 'Uploading...' : 'Upload all DISCOM bills of previous year'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Drop PDF files here or click to browse
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Name files with month (e.g., jan_bill.pdf, february.pdf)
                    </p>
                  </div>
                </label>
              </div>

              {/* Upload Summary */}
              {bulkUploadResult && (
                <Card className="border-border/50 bg-muted/30">
                  <CardHeader className="pb-2 pt-4">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Upload Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 pb-4">
                    {bulkUploadResult.uploaded.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Check className="h-3 w-3 text-green-500" />
                          Uploaded ({bulkUploadResult.uploaded.length})
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {bulkUploadResult.uploaded.map((item, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-300">
                              {item.month}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {bulkUploadResult.duplicates.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Copy className="h-3 w-3 text-amber-500" />
                          Duplicates Skipped ({bulkUploadResult.duplicates.length})
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {bulkUploadResult.duplicates.map((item, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300">
                              {item.month}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {bulkUploadResult.errors.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <XCircle className="h-3 w-3 text-destructive" />
                          Errors ({bulkUploadResult.errors.length})
                        </p>
                        <div className="space-y-1">
                          {bulkUploadResult.errors.map((item, idx) => (
                            <p key={idx} className="text-xs text-destructive">
                              {item.fileName}: {item.reason}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Recent Uploads */}
              {discomBillsForYear.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Recent Uploads</p>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {discomBillsForYear.slice(0, 5).map((bill) => (
                      <div
                        key={bill.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/30"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {bill.file_name || 'Bill'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {bill.bill_month ? format(new Date(bill.bill_month), 'MMMM yyyy') : 'Unknown month'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(bill.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="daily" className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">Daily OA Report uploads available in Bills & Documents</p>
              </div>
            </TabsContent>

            <TabsContent value="oa" className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">Monthly OA Settlement uploads available in Bills & Documents</p>
              </div>
            </TabsContent>

            <TabsContent value="noc" className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">NOC document uploads available in Bills & Documents</p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-border/50">
            <Button
              variant="outline"
              onClick={onBack}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button
              onClick={handleContinue}
              disabled={!canContinue}
              className="gap-2"
            >
              Continue to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BillManagementSection;
