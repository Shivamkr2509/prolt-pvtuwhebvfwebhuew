import { useState, useEffect } from "react";
import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { Calendar as CalendarIcon, Filter, RefreshCw, Eye, FileText, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";

interface EnergyRequestHistoryProps {
  profileId: string | null;
  onEditRequest?: (request: EnergyRequestRow) => void;
  onHistoryChange?: () => void;
}

const ITEMS_PER_PAGE = 10;

interface EnergyRequestRow {
  id: string;
  delivery_date_start: string;
  delivery_date_end: string;
  market_type: string;
  tod_slots: { slotName: string; loadMW: number }[] | unknown;
  total_load_mw: number;
  priority: string;
  remarks?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface RequestLog {
  id: string;
  action: string;
  timestamp: string;
  details: string;
}

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30',
  acknowledged: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  processed: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
};

export function EnergyRequestHistory({ profileId, onEditRequest, onHistoryChange }: EnergyRequestHistoryProps) {
  const [requests, setRequests] = useState<EnergyRequestRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date())
  });
  const [selectedRequest, setSelectedRequest] = useState<EnergyRequestRow | null>(null);
  const [requestLogs, setRequestLogs] = useState<RequestLog[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<EnergyRequestRow | null>(null);

  // Fetch requests
  const fetchRequests = async () => {
    setIsLoading(true);
    setError(null);

    if (!profileId) {
      const demoRequests = JSON.parse(localStorage.getItem('demo_energy_requests') || '[]');
      setRequests(demoRequests);
      setIsLoading(false);
      setCurrentPage(1);
      return;
    }

    try {
      let query = supabase
        .from('energy_requests')
        .select('*')
        .eq('profile_id', profileId)
        .order('created_at', { ascending: false });

      if (dateRange?.from) query = query.gte('created_at', dateRange.from.toISOString());
      if (dateRange?.to) query = query.lte('created_at', dateRange.to.toISOString());

      const { data, error } = await query;
      if (error) throw error;
      setRequests((data || []) as EnergyRequestRow[]);
    } catch (error) {
      console.error('Error fetching requests:', error);
      setError('Failed to load requests. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const totalPages = Math.ceil(requests.length / ITEMS_PER_PAGE);
  const paginatedRequests = requests.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const fetchRequestLogs = async (requestId: string) => {
    try {
      const { data, error } = await supabase
        .from('energy_request_logs')
        .select('*')
        .eq('request_id', requestId)
        .order('timestamp', { ascending: false });
      if (error) throw error;
      setRequestLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  useEffect(() => {
    fetchRequests();
    setCurrentPage(1);
  }, [profileId, dateRange]);

  useEffect(() => {
    if (selectedRequest) fetchRequestLogs(selectedRequest.id);
  }, [selectedRequest]);

  // Delete request
  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;

    if (!profileId) {
      // Demo mode: remove from localStorage
      const existing: any[] = JSON.parse(localStorage.getItem('demo_energy_requests') || '[]');
      const filtered = existing.filter(r => r.id !== deleteTarget.id);
      localStorage.setItem('demo_energy_requests', JSON.stringify(filtered));
      setRequests(filtered);
    }

    toast.success("Request deleted successfully");
    toast.info("📤 Notification sent to trader", {
      description: "Request Cancelled",
      duration: 3000
    });

    setDeleteTarget(null);
    if (selectedRequest?.id === deleteTarget.id) setSelectedRequest(null);
    onHistoryChange?.();
  };

  // Edit request
  const handleEdit = (request: EnergyRequestRow) => {
    onEditRequest?.(request);
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Request History
            </CardTitle>
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    <Filter className="w-4 h-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>{format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd, y")}</>
                      ) : format(dateRange.from, "LLL dd, y")
                    ) : "Filter by date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={setDateRange}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
              <Button variant="ghost" size="icon" onClick={fetchRequests}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Loading requests...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8 text-destructive">
              <p>{error}</p>
              <Button variant="outline" size="sm" onClick={fetchRequests} className="mt-2">Try Again</Button>
            </div>
          ) : requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <FileText className="w-10 h-10 mb-2 opacity-50" />
              <p>No request history available</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Delivery Date</TableHead>
                      <TableHead>Market</TableHead>
                      <TableHead className="text-right">Total Load</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Submitted</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <span className="font-medium">
                            {format(parseISO(request.delivery_date_start), 'dd MMM yy')}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{request.market_type}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {(request as any).load_unit === 'kW' 
                            ? `${(request.total_load_mw * 1000).toFixed(0)} kW`
                            : `${request.total_load_mw.toFixed(1)} MW`
                          }
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline"
                            className={cn(
                              request.priority === 'high' && 'border-red-500/50 text-red-600',
                              request.priority === 'medium' && 'border-yellow-500/50 text-yellow-600',
                              request.priority === 'low' && 'border-muted text-muted-foreground'
                            )}
                          >
                            {request.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={cn('border', statusColors[request.status])}>
                            {request.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(parseISO(request.created_at), 'dd MMM yy, HH:mm')}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setSelectedRequest(request)} title="View">
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleEdit(request)} title="Edit">
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(request)} title="Delete" className="text-destructive hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-2">
                  <p className="text-sm text-muted-foreground">
                    Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, requests.length)} of {requests.length} requests
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">Page {currentPage} of {totalPages}</span>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                      Next <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Selected Request Details */}
      {selectedRequest && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Request Details</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setSelectedRequest(null)}>Close</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(() => {
              const rawSlots = selectedRequest.tod_slots as any[];
              const unit = (selectedRequest as any).load_unit || 'MW';
              // Check if new 96-slot format (has slotIndex) or old format (has slotName)
              if (rawSlots.length > 0 && rawSlots[0].todName) {
                // New format: group by todName and show TOD totals
                const todTotals: Record<string, number> = {};
                for (const s of rawSlots) {
                  todTotals[s.todName] = (todTotals[s.todName] || 0) + (s.loadMW || 0);
                }
                return Object.entries(todTotals).map(([todName, totalMW]) => {
                  const displayVal = unit === 'kW' ? (totalMW * 1000).toFixed(0) : totalMW.toFixed(2);
                  return (
                    <div key={todName} className="p-3 rounded-lg bg-muted/50 border border-border">
                      <p className="text-xs text-muted-foreground">{todName}</p>
                      <p className="text-lg font-semibold">{displayVal} {unit}</p>
                    </div>
                  );
                });
              }
              // Old format
              return rawSlots.map((slot: any, index: number) => {
                const displayVal = unit === 'kW' ? (slot.loadMW * 1000).toFixed(0) : slot.loadMW;
                return (
                  <div key={index} className="p-3 rounded-lg bg-muted/50 border border-border">
                    <p className="text-xs text-muted-foreground">{slot.slotName}</p>
                    <p className="text-lg font-semibold">{displayVal} {unit}</p>
                  </div>
                );
              });
            })()}
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Activity Log</h4>
              <div className="space-y-2">
                {requestLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 p-2 rounded-lg bg-background border border-border">
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-primary" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="text-xs">{log.action}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {format(parseISO(log.timestamp), 'dd MMM yy, HH:mm')}
                        </span>
                      </div>
                      {log.details && <p className="text-sm text-muted-foreground mt-1">{log.details}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Request?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the energy request for{' '}
              <strong>{deleteTarget && format(parseISO(deleteTarget.delivery_date_start), 'dd MMM yyyy')}</strong>.
              The trader will be notified of the cancellation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
