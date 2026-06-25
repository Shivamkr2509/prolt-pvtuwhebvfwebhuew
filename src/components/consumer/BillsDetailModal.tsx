import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  FileText, Upload, CheckCircle2, Calendar, AlertCircle,
  Loader2, Trash2, Download, Zap, Building2, ExternalLink
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, subMonths, eachMonthOfInterval, endOfMonth, isAfter } from "date-fns";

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

interface BillsDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string | null;
  usesOpenAccess: boolean;
  oaStartDate?: string | null;
}

export function BillsDetailModal({
  open,
  onOpenChange,
  profileId,
  usesOpenAccess,
  oaStartDate
}: BillsDetailModalProps) {
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'discom' | 'oa_settlement' | 'daily_obligation'>('discom');

  const last12Months = eachMonthOfInterval({
    start: subMonths(new Date(), 11),
    end: new Date()
  });

  useEffect(() => {
    if (!open) return;

    const fetchBills = async () => {
      if (!profileId || profileId === 'demo') {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await (supabase
          .from('consumer_bills' as any)
          .select('*')
          .eq('profile_id', profileId)
          .order('bill_month', { ascending: false }) as any);

        if (error) throw error;
        setBills((data as BillRecord[]) || []);
      } catch (error) {
        console.error('Error fetching bills:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBills();
  }, [profileId, open]);

  const handleFileUpload = async (
    file: File,
    billType: 'discom' | 'oa_settlement' | 'daily_obligation',
    billMonth?: Date,
    billDate?: Date
  ) => {
    if (!profileId || profileId === 'demo') {
      toast.error('Please complete your profile first');
      return;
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

      const { data: billRecord, error: insertError } = await (supabase
        .from('consumer_bills' as any)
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
        .single() as any);

      if (insertError) throw insertError;

      setBills(prev => [billRecord as BillRecord, ...prev]);
      toast.success('Bill uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload bill');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (billId: string) => {
    try {
      const { error } = await (supabase
        .from('consumer_bills' as any)
        .delete()
        .eq('id', billId) as any);

      if (error) throw error;

      setBills(prev => prev.filter(b => b.id !== billId));
      toast.success('Bill deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete bill');
    }
  };

  const getMonthBill = (month: Date, type: string) => {
    const monthStr = format(month, 'yyyy-MM');
    return bills.find(b =>
      b.bill_type === type &&
      b.bill_month?.startsWith(monthStr)
    );
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const discomBills = bills.filter(b => b.bill_type === 'discom');
  const oaSettlementBills = bills.filter(b => b.bill_type === 'oa_settlement');
  const dailyObligationBills = bills.filter(b => b.bill_type === 'daily_obligation');

  const uploadedDiscomMonths = discomBills.filter(b => b.bill_month).length;
  const pendingDiscomMonths = last12Months.filter(month => {
    const isPast = isAfter(new Date(), endOfMonth(month));
    if (!isPast) return false;
    const monthStr = format(month, 'yyyy-MM');
    return !discomBills.some(b => b.bill_month?.startsWith(monthStr));
  }).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Bills & Documents
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="discom" className="gap-1.5">
                <Building2 className="w-4 h-4" />
                DISCOM
                {pendingDiscomMonths > 0 && (
                  <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">
                    {pendingDiscomMonths}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="oa_settlement" className="gap-1.5" disabled={!usesOpenAccess}>
                <Zap className="w-4 h-4" />
                OA Settlement
              </TabsTrigger>
              <TabsTrigger value="daily_obligation" className="gap-1.5" disabled={!usesOpenAccess}>
                <Calendar className="w-4 h-4" />
                Daily Reports
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1 mt-4">
              {/* DISCOM Bills Tab */}
              <TabsContent value="discom" className="space-y-4 mt-0">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">DISCOM Monthly Bills</p>
                    <p className="text-xs text-muted-foreground">
                      Upload last 12 months of electricity bills
                    </p>
                  </div>
                  <Badge variant={pendingDiscomMonths === 0 ? "default" : "secondary"}>
                    {uploadedDiscomMonths}/12 uploaded
                  </Badge>
                </div>

                {/* Month Grid */}
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {last12Months.map((month) => {
                    const bill = getMonthBill(month, 'discom');
                    const isPast = isAfter(new Date(), endOfMonth(month));

                    return (
                      <div
                        key={month.toISOString()}
                        className={`
                          p-3 rounded-lg border text-center transition-colors relative group
                          ${bill ? 'bg-emerald-500/10 border-emerald-500/30' :
                            isPast ? 'bg-amber-500/10 border-amber-500/30' : 'bg-muted/30 border-border'}
                        `}
                      >
                        <p className="text-xs font-medium">{format(month, 'MMM')}</p>
                        <p className="text-[10px] text-muted-foreground">{format(month, 'yyyy')}</p>
                        {bill ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mt-1" />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute -top-1 -right-1 h-5 w-5 opacity-0 group-hover:opacity-100 bg-destructive/90 hover:bg-destructive text-destructive-foreground rounded-full"
                              onClick={() => handleDelete(bill.id)}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </>
                        ) : isPast ? (
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              accept="application/pdf"
                              className="hidden"
                              disabled={isUploading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(file, 'discom', month);
                              }}
                            />
                            <Upload className="w-5 h-5 text-amber-500 mx-auto mt-1 hover:text-amber-600 transition-colors" />
                          </label>
                        ) : (
                          <span className="text-[10px] text-muted-foreground block mt-1">Future</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Recent uploads list */}
                {discomBills.length > 0 && (
                  <div className="space-y-2 pt-4 border-t">
                    <p className="text-sm font-medium">Uploaded Bills</p>
                    <div className="space-y-2">
                      {discomBills.map((bill) => (
                        <div key={bill.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                          <FileText className="w-5 h-5 text-primary shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{bill.file_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {bill.bill_month && format(new Date(bill.bill_month), 'MMMM yyyy')}
                              {bill.file_size && ` • ${formatFileSize(bill.file_size)}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {bill.file_url && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => window.open(bill.file_url, '_blank')}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(bill.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* OA Settlement Bills Tab */}
              <TabsContent value="oa_settlement" className="space-y-4 mt-0">
                <div>
                  <p className="text-sm font-medium">OA Settlement Bills</p>
                  <p className="text-xs text-muted-foreground">
                    Monthly settlement bills from your OA trader
                    {oaStartDate && ` (since ${format(new Date(oaStartDate), 'MMMM yyyy')})`}
                  </p>
                </div>

                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'oa_settlement');
                      }}
                    />
                    <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm font-medium">Upload Settlement Bill</p>
                    <p className="text-xs text-muted-foreground mt-1">PDF format, max 10MB</p>
                  </label>
                </div>

                {oaSettlementBills.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Uploaded ({oaSettlementBills.length})</p>
                    {oaSettlementBills.map((bill) => (
                      <div key={bill.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                        <FileText className="w-5 h-5 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{bill.file_name}</p>
                          <p className="text-xs text-muted-foreground">
                            Uploaded {format(new Date(bill.uploaded_at), 'dd MMM yyyy')}
                            {bill.file_size && ` • ${formatFileSize(bill.file_size)}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {bill.file_url && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => window.open(bill.file_url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(bill.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Daily Obligation Reports Tab */}
              <TabsContent value="daily_obligation" className="space-y-4 mt-0">
                <div>
                  <p className="text-sm font-medium">Daily Obligation Reports</p>
                  <p className="text-xs text-muted-foreground">
                    Upload daily trade obligation summaries (DAM, G-DAM, RTM)
                  </p>
                </div>

                <div className="border-2 border-dashed rounded-lg p-8 text-center">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".csv,.pdf,.xlsx"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'daily_obligation', undefined, new Date());
                      }}
                    />
                    <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                    <p className="text-sm font-medium">Upload Daily Report</p>
                    <p className="text-xs text-muted-foreground mt-1">CSV, PDF, or Excel format</p>
                  </label>
                </div>

                {/* This month stats */}
                <div className="p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium">This Month's Trading Days</p>
                    <Badge variant="secondary">
                      {dailyObligationBills.filter(b =>
                        b.bill_date && new Date(b.bill_date).getMonth() === new Date().getMonth()
                      ).length} days
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Track your energy trades by uploading daily obligation reports
                  </p>
                </div>

                {dailyObligationBills.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Recent Reports ({dailyObligationBills.length})</p>
                    {dailyObligationBills.slice(0, 10).map((bill) => (
                      <div key={bill.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
                        <Calendar className="w-5 h-5 text-primary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {bill.bill_date && format(new Date(bill.bill_date), 'EEEE, dd MMM yyyy')}
                          </p>
                          {bill.trade_breakdown && (
                            <p className="text-xs text-muted-foreground">
                              DAM: {bill.trade_breakdown.DAM || 0} MU |
                              G-DAM: {bill.trade_breakdown.GDAM || 0} MU |
                              RTM: {bill.trade_breakdown.RTM || 0} MU
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {bill.file_url && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => window.open(bill.file_url, '_blank')}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(bill.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </ScrollArea>
          </Tabs>
        )}

        {isUploading && (
          <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-lg">
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Uploading...</span>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
