import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, FileText, Download, Search, Eye, FolderOpen, Loader2, BarChart3
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { isAuthenticated } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface BillRecord {
  id: string;
  bill_type: string;
  bill_month: string | null;
  bill_date: string | null;
  file_url: string;
  file_name: string | null;
  file_size: number | null;
  uploaded_at: string;
}

// Dummy bills for demo
const dummyBills: BillRecord[] = [
  {
    id: 'dummy-1',
    bill_type: 'discom',
    bill_month: '2025-01-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-jan-2025.pdf',
    file_name: 'DISCOM_Bill_January_2025.pdf',
    file_size: 245678,
    uploaded_at: '2025-01-15T10:30:00Z'
  },
  {
    id: 'dummy-2',
    bill_type: 'discom',
    bill_month: '2024-12-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-dec-2024.pdf',
    file_name: 'DISCOM_Bill_December_2024.pdf',
    file_size: 312456,
    uploaded_at: '2025-01-05T14:22:00Z'
  },
  {
    id: 'dummy-3',
    bill_type: 'discom',
    bill_month: '2024-11-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-jan-2025.pdf',
    file_name: 'DISCOM_Bill_November_2024.pdf',
    file_size: 198234,
    uploaded_at: '2024-12-10T09:15:00Z'
  },
  {
    id: 'dummy-4',
    bill_type: 'oa_settlement',
    bill_month: '2025-01-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-dec-2024.pdf',
    file_name: 'OA_Settlement_January_2025.pdf',
    file_size: 456789,
    uploaded_at: '2025-01-20T16:45:00Z'
  },
  {
    id: 'dummy-5',
    bill_type: 'oa_settlement',
    bill_month: '2024-12-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-jan-2025.pdf',
    file_name: 'OA_Settlement_December_2024.pdf',
    file_size: 387654,
    uploaded_at: '2025-01-08T11:30:00Z'
  },
  {
    id: 'dummy-6',
    bill_type: 'daily_obligation',
    bill_month: null,
    bill_date: '2025-01-25',
    file_url: '/sample-bills/discom-bill-dec-2024.pdf',
    file_name: 'Daily_Obligation_25_Jan_2025.pdf',
    file_size: 125678,
    uploaded_at: '2025-01-25T18:00:00Z'
  },
  {
    id: 'dummy-7',
    bill_type: 'daily_obligation',
    bill_month: null,
    bill_date: '2025-01-24',
    file_url: '/sample-bills/discom-bill-jan-2025.pdf',
    file_name: 'Daily_Obligation_24_Jan_2025.pdf',
    file_size: 134567,
    uploaded_at: '2025-01-24T17:45:00Z'
  },
  {
    id: 'dummy-8',
    bill_type: 'discom',
    bill_month: '2024-10-01',
    bill_date: null,
    file_url: '/sample-bills/discom-bill-dec-2024.pdf',
    file_name: 'DISCOM_Bill_October_2024.pdf',
    file_size: 278345,
    uploaded_at: '2024-11-12T10:00:00Z'
  },
];

const DocumentRepository = () => {
  const navigate = useNavigate();
  const [bills, setBills] = useState<BillRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [previewBill, setPreviewBill] = useState<BillRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');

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
            const { data: billsData, error } = await supabase
              .from('consumer_bills')
              .select('*')
              .eq('profile_id', profileData.id)
              .order('uploaded_at', { ascending: false });

            if (!error && billsData && billsData.length > 0) {
              setBills(billsData.map(b => ({
                id: b.id,
                bill_type: b.bill_type,
                bill_month: b.bill_month,
                bill_date: b.bill_date,
                file_url: b.file_url,
                file_name: b.file_name,
                file_size: b.file_size,
                uploaded_at: b.uploaded_at
              })));
            } else {
              // Use dummy data for demo
              setBills(dummyBills);
            }
          } else {
            setBills(dummyBills);
          }
        } else {
          setBills(dummyBills);
        }
      } catch (error) {
        console.error("Error loading data:", error);
        setBills(dummyBills);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [navigate]);

  const handleDownload = (bill: BillRecord) => {
    if (bill.file_url) {
      window.open(bill.file_url, '_blank');
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '--';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getBillTypeLabel = (type: string) => {
    switch (type) {
      case 'discom': return 'DISCOM Bill';
      case 'oa_settlement': return 'OA Settlement';
      case 'daily_obligation': return 'Daily Report';
      default: return type;
    }
  };

  const filteredBills = useMemo(() => {
    let result = bills;
    
    if (typeFilter !== 'all') {
      result = result.filter(b => b.bill_type === typeFilter);
    }
    
    if (searchTerm) {
      result = result.filter(b => 
        b.file_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getBillTypeLabel(b.bill_type).toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    return result;
  }, [bills, searchTerm, typeFilter]);

  // Stats
  const stats = useMemo(() => ({
    total: bills.length,
    discom: bills.filter(b => b.bill_type === 'discom').length,
    oaSettlement: bills.filter(b => b.bill_type === 'oa_settlement').length,
    dailyReports: bills.filter(b => b.bill_type === 'daily_obligation').length,
  }), [bills]);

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
            onClick={() => navigate("/bills-documents")}
            className="h-8 w-8"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <span className="text-muted-foreground hidden sm:inline">|</span>
          <h1 className="text-base font-medium text-foreground hidden sm:block">Document Repository</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Page Header */}
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10">
            <FolderOpen className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Document Repository</h1>
            <p className="text-muted-foreground text-sm">All your uploaded bills and documents in one place</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card 
            className={`cursor-pointer transition-all ${typeFilter === 'all' ? 'ring-2 ring-primary' : 'hover:bg-muted/50'}`}
            onClick={() => setTypeFilter('all')}
          >
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Total Documents</p>
              <p className="text-2xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card 
            className={`cursor-pointer transition-all ${typeFilter === 'discom' ? 'ring-2 ring-primary' : 'hover:bg-muted/50'}`}
            onClick={() => setTypeFilter('discom')}
          >
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">DISCOM Bills</p>
              <p className="text-2xl font-bold text-blue-600">{stats.discom}</p>
            </CardContent>
          </Card>
          <Card 
            className={`cursor-pointer transition-all ${typeFilter === 'oa_settlement' ? 'ring-2 ring-primary' : 'hover:bg-muted/50'}`}
            onClick={() => setTypeFilter('oa_settlement')}
          >
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">OA Settlements</p>
              <p className="text-2xl font-bold text-emerald-600">{stats.oaSettlement}</p>
            </CardContent>
          </Card>
          <Card 
            className={`cursor-pointer transition-all ${typeFilter === 'daily_obligation' ? 'ring-2 ring-primary' : 'hover:bg-muted/50'}`}
            onClick={() => setTypeFilter('daily_obligation')}
          >
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Daily Reports</p>
              <p className="text-2xl font-bold text-amber-600">{stats.dailyReports}</p>
            </CardContent>
          </Card>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[250px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by file name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          {typeFilter !== 'all' && (
            <Button variant="ghost" size="sm" onClick={() => setTypeFilter('all')}>
              Clear filter
            </Button>
          )}
        </div>

        {/* Documents Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="min-w-[250px]">Name</TableHead>
                    <TableHead className="min-w-[120px]">Type</TableHead>
                    <TableHead className="min-w-[150px]">Date Modified</TableHead>
                    <TableHead className="min-w-[100px]">File Size</TableHead>
                    <TableHead className="text-right min-w-[120px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBills.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                        <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        No documents found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredBills.map((bill) => (
                      <TableRow key={bill.id} className="hover:bg-muted/30">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-primary/10">
                              <FileText className="w-4 h-4 text-primary" />
                            </div>
                            <span className="truncate max-w-[200px]">{bill.file_name || 'Unnamed'}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              bill.bill_type === 'discom' 
                                ? 'border-blue-500/50 text-blue-600 bg-blue-50 dark:bg-blue-950/30' 
                                : bill.bill_type === 'oa_settlement'
                                  ? 'border-emerald-500/50 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30'
                                  : 'border-amber-500/50 text-amber-600 bg-amber-50 dark:bg-amber-950/30'
                            }`}
                          >
                            {getBillTypeLabel(bill.bill_type)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(bill.uploaded_at), 'dd MMM yyyy, HH:mm')}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatFileSize(bill.file_size)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-1 justify-end">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="gap-1.5"
                              onClick={() => setPreviewBill(bill)}
                            >
                              <Eye className="w-4 h-4" />
                              Preview
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="gap-1.5"
                              onClick={() => handleDownload(bill)}
                            >
                              <Download className="w-4 h-4" />
                              Download
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5 bg-primary/5 text-primary border-primary/30 font-medium hover:bg-primary hover:text-primary-foreground hover:border-primary"
                              onClick={() => navigate(bill.bill_type === 'discom' ? '/insights' : '/insights/oa', { state: { from: '/document-repository' } })}
                            >
                              <BarChart3 className="w-4 h-4" />
                              View Insights
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          Showing {filteredBills.length} of {bills.length} document{bills.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Document Preview Modal */}
      <Dialog open={!!previewBill} onOpenChange={(open) => !open && setPreviewBill(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="p-4 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-base">{previewBill?.file_name || 'Document Preview'}</DialogTitle>
                  <DialogDescription className="text-xs">
                    {previewBill && getBillTypeLabel(previewBill.bill_type)} • Uploaded {previewBill?.uploaded_at ? format(new Date(previewBill.uploaded_at), 'dd MMM yyyy') : ''} • {formatFileSize(previewBill?.file_size ?? null)}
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

export default DocumentRepository;
