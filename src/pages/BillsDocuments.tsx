import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  ArrowLeft, FileText, Download, Upload, AlertCircle, 
  Building2, Zap, Calendar, Loader2, Trash2, Eye, FolderOpen
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths, eachMonthOfInterval, startOfMonth } from "date-fns";
import { toast } from "sonner";

interface BillRecord {
  id: string;
  bill_type: string;
  bill_month: string | null;
  bill_date: string | null;
  file_url: string;
  file_name: string | null;
  file_size: number | null;
  trade_breakdown: Record<string, number> | null;
  uploaded_at: string;
}

const BillsDocuments = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'discom' | 'oa_settlement' | 'daily_reports'>('discom');
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [previewBill, setPreviewBill] = useState<BillRecord | null>(null);

  // Last 12 months (including current)
  const last12Months = useMemo(() => {
    const now = new Date();
    return eachMonthOfInterval({
      start: subMonths(startOfMonth(now), 11),
      end: startOfMonth(now)
    });
  }, []);

  // Calculate missing months for DISCOM bills
  const missingMonths = useMemo(() => {
    const discomBills = bills.filter(b => b.bill_type === 'discom');
    return last12Months.filter(month => {
      const monthStr = format(month, 'yyyy-MM');
      return !discomBills.some(b => b.bill_month?.startsWith(monthStr));
    });
  }, [bills, last12Months]);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login", { replace: true });
      return;
    }

    const loadData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: profileData } = await supabase
            .from("consumer_profiles")
            .select("id")
            .eq("user_id", user.id)
            .maybeSingle();

          if (profileData) {
            setProfileId(profileData.id);
            
            const { data: billsData, error } = await supabase
              .from('consumer_bills')
              .select('*')
              .eq('profile_id', profileData.id)
              .order('uploaded_at', { ascending: false });

            if (!error && billsData) {
              setBills(billsData.map(b => ({
                id: b.id,
                bill_type: b.bill_type,
                bill_month: b.bill_month,
                bill_date: b.bill_date,
                file_url: b.file_url,
                file_name: b.file_name,
                file_size: b.file_size,
                trade_breakdown: b.trade_breakdown as Record<string, number> | null,
                uploaded_at: b.uploaded_at
              })));
            }
          }
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  const discomBills = bills.filter(b => b.bill_type === 'discom');
  const oaSettlementBills = bills.filter(b => b.bill_type === 'oa_settlement');
  const dailyReportsBills = bills.filter(b => b.bill_type === 'daily_obligation');

  const handleDownload = (bill: BillRecord) => {
    if (bill.file_url) {
      window.open(bill.file_url, '_blank');
    }
  };

  const handleDelete = async (billId: string) => {
    try {
      const { error } = await supabase
        .from('consumer_bills')
        .delete()
        .eq('id', billId);

      if (error) throw error;

      setBills(prev => prev.filter(b => b.id !== billId));
      toast.success('Bill deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete bill');
    }
  };

  const handleFileUpload = async (
    file: File, 
    billType: 'discom' | 'oa_settlement' | 'daily_obligation',
    billMonth?: Date,
    billDate?: Date
  ) => {
    if (!profileId) {
      toast.error('Profile not found');
      return;
    }

    // Validate file type for DISCOM bills
    if (billType === 'discom') {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        toast.error('Please upload a PDF file for DISCOM bills');
        return;
      }
    }

    // Check for duplicates (same month for DISCOM bills)
    if (billType === 'discom' && billMonth) {
      const monthStr = format(billMonth, 'yyyy-MM');
      const existingBill = bills.find(b => 
        b.bill_type === 'discom' && b.bill_month?.startsWith(monthStr)
      );
      if (existingBill) {
        toast.error(`A bill for ${format(billMonth, 'MMMM yyyy')} has already been uploaded`);
        return;
      }
    }

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${billType}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('consumer-bills')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('consumer-bills')
        .getPublicUrl(filePath);

      const { data: billRecord, error: insertError } = await supabase
        .from('consumer_bills')
        .insert({
          profile_id: profileId,
          bill_type: billType,
          bill_month: billMonth ? format(billMonth, 'yyyy-MM-dd') : null,
          bill_date: billDate ? format(billDate, 'yyyy-MM-dd') : null,
          file_url: urlData.publicUrl,
          file_name: file.name,
          file_size: file.size,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      if (billRecord) {
        setBills(prev => [{
          id: billRecord.id,
          bill_type: billRecord.bill_type,
          bill_month: billRecord.bill_month,
          bill_date: billRecord.bill_date,
          file_url: billRecord.file_url,
          file_name: billRecord.file_name,
          file_size: billRecord.file_size,
          trade_breakdown: billRecord.trade_breakdown as Record<string, number> | null,
          uploaded_at: billRecord.uploaded_at
        }, ...prev]);
      }
      toast.success('Bill uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload bill');
    } finally {
      setIsUploading(false);
    }
  };

  const uploadedMonthsCount = (type: string) => {
    return bills.filter(b => b.bill_type === type && b.bill_month).length;
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '--';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="bg-background/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/consumer-home")}
            className="h-8 w-8"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <span className="text-muted-foreground hidden sm:inline">|</span>
          <h1 className="text-base font-medium text-foreground hidden sm:block">Bills & Documents</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Bills & Documents</h1>
            <p className="text-muted-foreground text-sm">View, upload, and track your electricity bills</p>
          </div>
          <Button 
            variant="outline" 
            className="gap-2 border-primary/50 bg-primary/5 hover:bg-primary/10"
            onClick={() => navigate('/document-repository')}
          >
            <FolderOpen className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Document Repository</span>
          </Button>
        </div>

        {/* Prototype Feature Showcase Banner */}
        <Card className="border-2 border-dashed border-primary/40 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Zap className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">📁 Bills Repository Feature</h3>
                  <p className="text-sm text-muted-foreground">
                    Centralized storage for all electricity bills • Auto-categorized by type • Secure cloud storage
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="bg-primary text-primary-foreground">
                  {bills.length} Bills Stored
                </Badge>
                <Badge variant="secondary">
                  3 Categories
                </Badge>
                <Button size="sm" variant="outline" className="gap-2">
                  <Download className="w-4 h-4" />
                  Export All
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)}>
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="discom" className="text-xs gap-1">
              <Building2 className="w-3 h-3" />
              DISCOM Bills
            </TabsTrigger>
            <TabsTrigger value="oa_settlement" className="text-xs gap-1">
              <Zap className="w-3 h-3" />
              OA Settlement
            </TabsTrigger>
            <TabsTrigger value="daily_reports" className="text-xs gap-1">
              <Calendar className="w-3 h-3" />
              Daily Reports
            </TabsTrigger>
          </TabsList>

          {/* DISCOM Tab */}
          <TabsContent value="discom" className="space-y-6">
            {/* Pending Bills Notifications */}
            {missingMonths.length > 0 && (
              <Alert className="border-amber-500/30 bg-amber-500/10">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                <AlertTitle className="text-amber-600 dark:text-amber-400">Pending Bills</AlertTitle>
                <AlertDescription className="text-muted-foreground">
                  <div className="flex flex-wrap gap-2 mt-2">
                    {missingMonths.slice(0, 6).map((month) => (
                      <Badge key={month.toISOString()} variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400">
                        {format(month, 'MMM yyyy')} pending
                      </Badge>
                    ))}
                    {missingMonths.length > 6 && (
                      <Badge variant="outline" className="border-muted">
                        +{missingMonths.length - 6} more
                      </Badge>
                    )}
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Total Uploaded</p>
                  <p className="text-2xl font-bold">{discomBills.length}</p>
                </CardContent>
              </Card>
              <Card className="bg-emerald-500/10 border-emerald-500/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Months Covered</p>
                  <p className="text-2xl font-bold text-emerald-600">{uploadedMonthsCount('discom')}</p>
                </CardContent>
              </Card>
              <Card className="bg-amber-500/10 border-amber-500/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Pending Months</p>
                  <p className="text-2xl font-bold text-amber-600">{missingMonths.length}</p>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Last Upload</p>
                  <p className="text-sm font-medium">
                    {discomBills[0]?.uploaded_at 
                      ? format(new Date(discomBills[0].uploaded_at), 'dd MMM yyyy')
                      : 'N/A'
                    }
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Upload Zone */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Upload DISCOM Bills</CardTitle>
                <CardDescription>Upload your last 12 months of DISCOM bills (PDF format only)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed rounded-lg p-6 text-center bg-muted/20">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="application/pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          Array.from(e.target.files).forEach(file => {
                            handleFileUpload(file, 'discom');
                          });
                        }
                      }}
                      disabled={isUploading}
                    />
                    <div className="flex flex-col items-center gap-2">
                      {isUploading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      ) : (
                        <Upload className="w-8 h-8 text-muted-foreground" />
                      )}
                      <p className="text-sm font-medium">
                        {isUploading ? 'Uploading...' : 'Drop your DISCOM bills here or click to upload'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PDF files only • Name files with month (e.g., Jan_2025.pdf)
                      </p>
                    </div>
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* Upload History Table */}
            {discomBills.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Upload History</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Bill Month</TableHead>
                        <TableHead>Upload Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {discomBills.map((bill) => (
                        <TableRow key={bill.id}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            {bill.file_name || 'Unnamed'}
                          </TableCell>
                          <TableCell>
                            {bill.bill_month 
                              ? format(new Date(bill.bill_month), 'MMMM yyyy')
                              : 'Not specified'
                            }
                          </TableCell>
                          <TableCell>{format(new Date(bill.uploaded_at), 'dd MMM yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => setPreviewBill(bill)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => handleDownload(bill)}
                              >
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={() => handleDelete(bill.id)}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* OA Settlement Tab */}
          <TabsContent value="oa_settlement" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Total Uploaded</p>
                  <p className="text-2xl font-bold">{oaSettlementBills.length}</p>
                </CardContent>
              </Card>
              <Card className="bg-emerald-500/10 border-emerald-500/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Months Covered</p>
                  <p className="text-2xl font-bold text-emerald-600">{uploadedMonthsCount('oa_settlement')}</p>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Last Upload</p>
                  <p className="text-sm font-medium">
                    {oaSettlementBills[0]?.uploaded_at 
                      ? format(new Date(oaSettlementBills[0].uploaded_at), 'dd MMM yyyy')
                      : 'N/A'
                    }
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Upload OA Settlement Bills</CardTitle>
                <CardDescription>Upload your Open Access settlement statements</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed rounded-lg p-6 text-center bg-muted/20">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'oa_settlement');
                      }}
                      disabled={isUploading}
                    />
                    <div className="flex flex-col items-center gap-2">
                      {isUploading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      ) : (
                        <Upload className="w-8 h-8 text-muted-foreground" />
                      )}
                      <p className="text-sm font-medium">Upload Settlement Bill</p>
                      <p className="text-xs text-muted-foreground">PDF format</p>
                    </div>
                  </label>
                </div>
              </CardContent>
            </Card>

            {oaSettlementBills.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Upload History</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Bill Month</TableHead>
                        <TableHead>Upload Date</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {oaSettlementBills.map((bill) => (
                        <TableRow key={bill.id}>
                          <TableCell className="font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            {bill.file_name || 'Unnamed'}
                          </TableCell>
                          <TableCell>
                            {bill.bill_month 
                              ? format(new Date(bill.bill_month), 'MMMM yyyy')
                              : 'Not specified'
                            }
                          </TableCell>
                          <TableCell>{format(new Date(bill.uploaded_at), 'dd MMM yyyy')}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Button variant="ghost" size="icon" onClick={() => setPreviewBill(bill)}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDownload(bill)}>
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(bill.id)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Daily Reports Tab */}
          <TabsContent value="daily_reports" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Total Uploaded</p>
                  <p className="text-2xl font-bold">{dailyReportsBills.length}</p>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold">
                    {dailyReportsBills.filter(b => 
                      b.bill_date && new Date(b.bill_date).getMonth() === new Date().getMonth()
                    ).length}
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-muted/30">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground">Last Upload</p>
                  <p className="text-sm font-medium">
                    {dailyReportsBills[0]?.uploaded_at 
                      ? format(new Date(dailyReportsBills[0].uploaded_at), 'dd MMM yyyy')
                      : 'N/A'
                    }
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Upload Daily Reports</CardTitle>
                <CardDescription>Upload daily obligation summary reports (DAM, G-DAM, RTM)</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed rounded-lg p-6 text-center bg-muted/20">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".csv,.pdf,.xlsx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'daily_obligation', undefined, new Date());
                      }}
                      disabled={isUploading}
                    />
                    <div className="flex flex-col items-center gap-2">
                      {isUploading ? (
                        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                      ) : (
                        <Upload className="w-8 h-8 text-muted-foreground" />
                      )}
                      <p className="text-sm font-medium">Upload Daily Report</p>
                      <p className="text-xs text-muted-foreground">CSV, PDF, or Excel format</p>
                    </div>
                  </label>
                </div>
              </CardContent>
            </Card>

            {dailyReportsBills.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Upload History</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Market Type</TableHead>
                        <TableHead>File Name</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dailyReportsBills.map((bill) => (
                        <TableRow key={bill.id}>
                          <TableCell>
                            {bill.bill_date 
                              ? format(new Date(bill.bill_date), 'dd MMM yyyy')
                              : 'Not specified'
                            }
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {bill.trade_breakdown?.DAM && bill.trade_breakdown.DAM > 0 && (
                                <Badge variant="default" className="text-xs">DAM</Badge>
                              )}
                              {bill.trade_breakdown?.['G-DAM'] && bill.trade_breakdown['G-DAM'] > 0 && (
                                <Badge variant="secondary" className="text-xs">G-DAM</Badge>
                              )}
                              {bill.trade_breakdown?.RTM && bill.trade_breakdown.RTM > 0 && (
                                <Badge variant="outline" className="text-xs">RTM</Badge>
                              )}
                              {!bill.trade_breakdown && <Badge variant="outline" className="text-xs">Unknown</Badge>}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            {bill.file_name || 'Unnamed'}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Button variant="ghost" size="icon" onClick={() => setPreviewBill(bill)}>
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDownload(bill)}>
                                <Download className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" onClick={() => handleDelete(bill.id)}>
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Document Preview Modal */}
      <Dialog open={!!previewBill} onOpenChange={(open) => !open && setPreviewBill(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-primary" />
                <div>
                  <DialogTitle className="text-base">{previewBill?.file_name || 'Document Preview'}</DialogTitle>
                  <DialogDescription className="text-xs">
                    {previewBill?.bill_type.replace('_', ' ')} • Uploaded {previewBill?.uploaded_at ? format(new Date(previewBill.uploaded_at), 'dd MMM yyyy') : ''} • {formatFileSize(previewBill?.file_size ?? null)}
                  </DialogDescription>
                </div>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                className="gap-2"
                onClick={() => previewBill && handleDownload(previewBill)}
              >
                <Download className="w-4 h-4" />
                Download
              </Button>
            </div>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden bg-muted/30">
            {previewBill?.file_url && (
              <iframe
                src={previewBill.file_url}
                className="w-full h-[70vh]"
                title="Document Preview"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BillsDocuments;
