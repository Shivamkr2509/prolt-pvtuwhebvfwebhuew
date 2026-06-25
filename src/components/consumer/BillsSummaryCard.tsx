import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, Upload, CheckCircle2, AlertCircle, 
  Loader2, ArrowRight, Calendar, Building2, Zap 
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths, eachMonthOfInterval, endOfMonth, isAfter } from "date-fns";
import { BillsDetailModal } from "./BillsDetailModal";

interface TradeBreakdown {
  DAM?: number;
  GDAM?: number;
  RTM?: number;
}

interface BillRecord {
  id: string;
  bill_type: string;
  bill_month: string | null;
  bill_date: string | null;
  uploaded_at: string;
  trade_breakdown?: TradeBreakdown | null;
}

interface BillsSummaryCardProps {
  profileId: string | null;
  usesOpenAccess: boolean;
  oaStartDate?: string | null;
}

export function BillsSummaryCard({ profileId, usesOpenAccess, oaStartDate }: BillsSummaryCardProps) {
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Generate last 12 months for tracking
  const last12Months = eachMonthOfInterval({
    start: subMonths(new Date(), 11),
    end: new Date()
  });

  useEffect(() => {
    const fetchBills = async () => {
      if (!profileId || profileId === 'demo') {
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await (supabase
          .from('consumer_bills' as any)
          .select('id, bill_type, bill_month, bill_date, uploaded_at, trade_breakdown')
          .eq('profile_id', profileId)
          .order('uploaded_at', { ascending: false }) as any);

        if (error) throw error;
        setBills((data as BillRecord[]) || []);
      } catch (error) {
        console.error('Error fetching bills:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBills();
  }, [profileId]);

  const discomBills = bills.filter(b => b.bill_type === 'discom');
  const oaSettlementBills = bills.filter(b => b.bill_type === 'oa_settlement');
  const dailyObligationBills = bills.filter(b => b.bill_type === 'daily_obligation');

  // Calculate pending months (past months without bills)
  const pendingMonths = last12Months.filter(month => {
    const isPast = isAfter(new Date(), endOfMonth(month));
    if (!isPast) return false;
    const monthStr = format(month, 'yyyy-MM');
    return !discomBills.some(b => b.bill_month?.startsWith(monthStr));
  });

  const lastMonthPending = pendingMonths.some(
    m => format(m, 'yyyy-MM') === format(subMonths(new Date(), 1), 'yyyy-MM')
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden cursor-pointer hover:border-primary/50 transition-colors" onClick={() => setIsModalOpen(true)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="w-4 h-4" />
              Bills & Documents
            </CardTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-1 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                setIsModalOpen(true);
              }}
            >
              View All
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Pending Alert */}
          {pendingMonths.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    {pendingMonths.length} DISCOM bill{pendingMonths.length > 1 ? 's' : ''} pending
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {lastMonthPending 
                      ? `Including ${format(subMonths(new Date(), 1), 'MMMM yyyy')}`
                      : `Oldest: ${format(pendingMonths[0], 'MMMM yyyy')}`
                    }
                  </p>
                </div>
                <Button 
                  size="sm" 
                  className="gap-1 text-xs shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsModalOpen(true);
                  }}
                >
                  <Upload className="w-3 h-3" />
                  Upload
                </Button>
              </div>
            </div>
          )}

          {/* Bill Stats Grid */}
          <div className="grid grid-cols-3 gap-3">
            {/* DISCOM Bills */}
            <div className="p-3 rounded-lg bg-muted/30 text-center">
              <Building2 className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
              <p className="text-lg font-semibold">{discomBills.length}</p>
              <p className="text-xs text-muted-foreground">DISCOM</p>
              {pendingMonths.length === 0 ? (
                <Badge variant="default" className="mt-1 text-[10px] h-4 px-1">
                  <CheckCircle2 className="w-2 h-2 mr-0.5" />
                  Complete
                </Badge>
              ) : (
                <Badge variant="secondary" className="mt-1 text-[10px] h-4 px-1">
                  {12 - pendingMonths.length}/12
                </Badge>
              )}
            </div>

            {/* OA Settlement */}
            {usesOpenAccess && (
              <div className="p-3 rounded-lg bg-muted/30 text-center">
                <Zap className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-lg font-semibold">{oaSettlementBills.length}</p>
                <p className="text-xs text-muted-foreground">OA Settlement</p>
                <Badge variant="outline" className="mt-1 text-[10px] h-4 px-1">
                  {oaStartDate ? `Since ${format(new Date(oaStartDate), 'MMM yy')}` : 'Active'}
                </Badge>
              </div>
            )}

            {/* Daily Reports */}
            {usesOpenAccess && (
              <div className="p-3 rounded-lg bg-muted/30 text-center">
                <Calendar className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-lg font-semibold">{dailyObligationBills.length}</p>
                <p className="text-xs text-muted-foreground">Daily Reports</p>
                <Badge variant="outline" className="mt-1 text-[10px] h-4 px-1">
                  Trade Days
                </Badge>
              </div>
            )}

            {/* Show placeholder for non-OA users */}
            {!usesOpenAccess && (
              <>
                <div className="p-3 rounded-lg bg-muted/20 text-center opacity-50">
                  <Zap className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                  <p className="text-lg font-semibold">—</p>
                  <p className="text-xs text-muted-foreground">OA Settlement</p>
                  <Badge variant="outline" className="mt-1 text-[10px] h-4 px-1">
                    Not Active
                  </Badge>
                </div>
                <div className="p-3 rounded-lg bg-muted/20 text-center opacity-50">
                  <Calendar className="w-5 h-5 mx-auto text-muted-foreground mb-1" />
                  <p className="text-lg font-semibold">—</p>
                  <p className="text-xs text-muted-foreground">Daily Reports</p>
                  <Badge variant="outline" className="mt-1 text-[10px] h-4 px-1">
                    Not Active
                  </Badge>
                </div>
              </>
            )}
          </div>

          {/* Upload History Section */}
          {bills.length > 0 && (
            <div className="pt-3 border-t">
              <p className="text-xs font-medium text-muted-foreground mb-2">
                Upload History
              </p>
              <div className="space-y-3 max-h-48 overflow-y-auto">
                {/* DISCOM Bills */}
                {discomBills.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      DISCOM Bills
                    </p>
                    <div className="space-y-1 pl-4">
                      {discomBills.slice(0, 3).map((bill) => (
                        <div key={bill.id} className="text-xs flex justify-between items-center">
                          <span className="text-foreground">
                            {bill.bill_month ? format(new Date(bill.bill_month), 'MMM yyyy') : 'N/A'}
                          </span>
                          <span className="text-muted-foreground text-[10px]">
                            Uploaded: {format(new Date(bill.uploaded_at), 'dd MMM yyyy')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* OA Settlement Bills */}
                {usesOpenAccess && oaSettlementBills.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      OA Settlement
                    </p>
                    <div className="space-y-1 pl-4">
                      {oaSettlementBills.slice(0, 3).map((bill) => (
                        <div key={bill.id} className="text-xs flex justify-between items-center">
                          <span className="text-foreground">
                            {bill.bill_month ? format(new Date(bill.bill_month), 'MMM yyyy') : 'N/A'}
                          </span>
                          <span className="text-muted-foreground text-[10px]">
                            Uploaded: {format(new Date(bill.uploaded_at), 'dd MMM yyyy')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Daily Reports - Categorized by DAM/G-DAM/RTM */}
                {usesOpenAccess && dailyObligationBills.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Daily Reports
                    </p>
                    <div className="space-y-1.5 pl-4">
                      {dailyObligationBills.slice(0, 5).map((bill) => (
                        <div key={bill.id} className="text-xs flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-foreground">
                              {bill.bill_date ? format(new Date(bill.bill_date), 'dd MMM') : 'N/A'}
                            </span>
                            {/* Market type badges */}
                            {bill.trade_breakdown?.DAM && (
                              <Badge variant="outline" className="text-[9px] h-4 px-1 bg-blue-500/10 text-blue-600 border-blue-500/30">
                                DAM
                              </Badge>
                            )}
                            {bill.trade_breakdown?.GDAM && (
                              <Badge variant="outline" className="text-[9px] h-4 px-1 bg-green-500/10 text-green-600 border-green-500/30">
                                G-DAM
                              </Badge>
                            )}
                            {bill.trade_breakdown?.RTM && (
                              <Badge variant="outline" className="text-[9px] h-4 px-1 bg-amber-500/10 text-amber-600 border-amber-500/30">
                                RTM
                              </Badge>
                            )}
                          </div>
                          <span className="text-muted-foreground text-[10px] shrink-0">
                            {format(new Date(bill.uploaded_at), 'dd MMM')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {bills.length === 0 && pendingMonths.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No bills uploaded yet</p>
              <Button 
                variant="link" 
                size="sm" 
                className="mt-1"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsModalOpen(true);
                }}
              >
                Upload your first bill
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <BillsDetailModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        profileId={profileId}
        usesOpenAccess={usesOpenAccess}
        oaStartDate={oaStartDate}
      />
    </>
  );
}
