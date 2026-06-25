import { useState, useMemo } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { format, isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import ProfileMenu from "@/components/ProfileMenu";
import { GlowPillBadge, GlowPillVariant } from "@/components/consumer/profile/GlowPillBadge";
import { getOnboardingProgressPercent } from "@/lib/salesMockData";
import {
  Eye, ChevronLeft, ChevronRight, Users, CalendarIcon, ArrowUp, ArrowDown, Search
} from "lucide-react";
import { cn } from "@/lib/utils";

type SalesStatus = 'submitted' | 'contact_scheduled' | 'under_processing' | 'ready_for_installation' | 'installation' | 'active';

interface SalesCustomer {
  id: string;
  requestId: string;
  name: string;
  location: string;
  status: SalesStatus;
  capacity: string;
  joinedDate: string;
  email: string;
  phone: string;
  utilityName: string;
}

const STATUS_LABELS: Record<SalesStatus, string> = {
  submitted: 'Submitted',
  contact_scheduled: 'Contact Scheduled',
  under_processing: 'Under Processing',
  ready_for_installation: 'Ready for Installation',
  installation: 'Installation',
  active: 'Active',
};

const STATUS_PILL_VARIANT: Record<SalesStatus, GlowPillVariant> = {
  submitted: 'info',
  contact_scheduled: 'warning',
  under_processing: 'warning',
  ready_for_installation: 'info',
  installation: 'warning',
  active: 'success',
};

const NEXT_STATUS: Record<SalesStatus, string> = {
  submitted: 'Contact Scheduled',
  contact_scheduled: 'Under Processing',
  under_processing: 'Ready for Installation',
  ready_for_installation: 'Installation',
  installation: 'Active',
  active: '—',
};

const MOCK_CUSTOMERS: SalesCustomer[] = [
  { id: '1', requestId: 'PROLT-REQ-001', name: 'Tata Steel Works', location: 'Jamshedpur, Jharkhand', status: 'submitted', capacity: '5 MW', joinedDate: '2025-01-15', email: 'ops@tatasteel.com', phone: '9876543210', utilityName: 'JSEB' },
  { id: '2', requestId: 'PROLT-REQ-002', name: 'Reliance Industries', location: 'Surat, Gujarat', status: 'contact_scheduled', capacity: '12 MW', joinedDate: '2025-01-18', email: 'energy@ril.com', phone: '9876543211', utilityName: 'DGVCL' },
  { id: '3', requestId: 'PROLT-REQ-003', name: 'Ambuja Cements', location: 'Ahmedabad, Gujarat', status: 'under_processing', capacity: '8 MW', joinedDate: '2025-01-20', email: 'plant@ambuja.com', phone: '9876543212', utilityName: 'UGVCL' },
  { id: '4', requestId: 'PROLT-REQ-004', name: 'JSW Steel Ltd', location: 'Bellary, Karnataka', status: 'ready_for_installation', capacity: '15 MW', joinedDate: '2025-01-22', email: 'ops@jsw.com', phone: '9876543213', utilityName: 'HESCOM' },
  { id: '5', requestId: 'PROLT-REQ-005', name: 'Ultratech Cement', location: 'Rajsamand, Rajasthan', status: 'installation', capacity: '10 MW', joinedDate: '2025-02-01', email: 'energy@ultratech.com', phone: '9876543214', utilityName: 'JDVVNL' },
  { id: '6', requestId: 'PROLT-REQ-006', name: 'Hindalco Industries', location: 'Renukoot, UP', status: 'active', capacity: '20 MW', joinedDate: '2024-12-10', email: 'power@hindalco.com', phone: '9876543215', utilityName: 'DVVNL' },
  { id: '7', requestId: 'PROLT-REQ-007', name: 'Grasim Industries', location: 'Nagda, MP', status: 'submitted', capacity: '6 MW', joinedDate: '2025-02-05', email: 'ops@grasim.com', phone: '9876543216', utilityName: 'MPMKVVCL' },
  { id: '8', requestId: 'PROLT-REQ-008', name: 'ACC Limited', location: 'Thane, Maharashtra', status: 'contact_scheduled', capacity: '4 MW', joinedDate: '2025-02-08', email: 'plant@acc.com', phone: '9876543217', utilityName: 'MSEDCL' },
  { id: '9', requestId: 'PROLT-REQ-009', name: 'Vedanta Aluminium', location: 'Jharsuguda, Odisha', status: 'under_processing', capacity: '25 MW', joinedDate: '2025-01-28', email: 'ops@vedanta.com', phone: '9876543218', utilityName: 'WESCO' },
  { id: '10', requestId: 'PROLT-REQ-010', name: 'Dalmia Bharat', location: 'Ariyalur, Tamil Nadu', status: 'active', capacity: '7 MW', joinedDate: '2024-11-15', email: 'energy@dalmia.com', phone: '9876543219', utilityName: 'TANGEDCO' },
  { id: '11', requestId: 'PROLT-REQ-011', name: 'Shree Cement', location: 'Beawar, Rajasthan', status: 'ready_for_installation', capacity: '9 MW', joinedDate: '2025-02-10', email: 'ops@shreecement.com', phone: '9876543220', utilityName: 'AVVNL' },
  { id: '12', requestId: 'PROLT-REQ-012', name: 'Birla Corp', location: 'Satna, MP', status: 'submitted', capacity: '3 MW', joinedDate: '2025-02-12', email: 'plant@birlacorp.com', phone: '9876543221', utilityName: 'MPPKVVCL' },
  { id: '13', requestId: 'PROLT-REQ-013', name: 'India Cements', location: 'Chennai, Tamil Nadu', status: 'installation', capacity: '11 MW', joinedDate: '2025-01-25', email: 'energy@indiacement.com', phone: '9876543222', utilityName: 'TANGEDCO' },
  { id: '14', requestId: 'PROLT-REQ-014', name: 'SAIL Bokaro', location: 'Bokaro, Jharkhand', status: 'active', capacity: '30 MW', joinedDate: '2024-10-01', email: 'ops@sail.com', phone: '9876543223', utilityName: 'JSEB' },
  { id: '15', requestId: 'PROLT-REQ-015', name: 'Essar Steel', location: 'Hazira, Gujarat', status: 'under_processing', capacity: '18 MW', joinedDate: '2025-02-03', email: 'power@essar.com', phone: '9876543224', utilityName: 'DGVCL' },
  { id: '16', requestId: 'PROLT-REQ-016', name: 'Jindal Stainless', location: 'Hisar, Haryana', status: 'contact_scheduled', capacity: '14 MW', joinedDate: '2025-02-06', email: 'energy@jindal.com', phone: '9876543225', utilityName: 'DHBVN' },
];

const ITEMS_PER_PAGE = 10;

type SortColumn = 'capacity' | 'date' | 'progress' | null;
type SortDirection = 'asc' | 'desc';

const parseMW = (cap: string) => parseFloat(cap.replace(/[^\d.]/g, '')) || 0;

const SalesDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isInsideEmployee = location.pathname.startsWith('/employee');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState<SortColumn>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const today = new Date();

  const handleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(col);
      setSortDirection('desc');
    }
    setCurrentPage(1);
  };

  const SortIcon = ({ col }: { col: SortColumn }) => {
    if (sortColumn !== col) return <ArrowUp className="w-3 h-3 opacity-30" />;
    return sortDirection === 'asc'
      ? <ArrowUp className="w-3 h-3 text-secondary" />
      : <ArrowDown className="w-3 h-3 text-secondary" />;
  };

  const filteredCustomers = useMemo(() => {
    let list = MOCK_CUSTOMERS;

    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q));
    }

    // Status filter
    if (statusFilter !== 'all') {
      list = list.filter(c => c.status === statusFilter);
    }

    // Date range
    if (dateFrom && dateTo) {
      list = list.filter(c => {
        const joined = parseISO(c.joinedDate);
        return isWithinInterval(joined, { start: dateFrom, end: dateTo });
      });
    }

    // Sort
    if (sortColumn === 'capacity') {
      list = [...list].sort((a, b) => {
        const diff = parseMW(a.capacity) - parseMW(b.capacity);
        return sortDirection === 'asc' ? diff : -diff;
      });
    } else if (sortColumn === 'date') {
      list = [...list].sort((a, b) => {
        const diff = new Date(a.joinedDate).getTime() - new Date(b.joinedDate).getTime();
        return sortDirection === 'asc' ? diff : -diff;
      });
    } else if (sortColumn === 'progress') {
      list = [...list].sort((a, b) => {
        const diff = getOnboardingProgressPercent(a.status) - getOnboardingProgressPercent(b.status);
        return sortDirection === 'asc' ? diff : -diff;
      });
    } else {
      list = [...list].sort((a, b) => new Date(b.joinedDate).getTime() - new Date(a.joinedDate).getTime());
    }

    return list;
  }, [statusFilter, searchQuery, dateFrom, dateTo, sortColumn, sortDirection]);

  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const customerDetailPath = isInsideEmployee ? '/employee/sales/customer' : '/sales-customer';

  return (
    <div className={isInsideEmployee ? "" : "min-h-screen bg-background"}>
      {/* Top Bar - only show when standalone */}
      {!isInsideEmployee && (
        <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
          <div className="flex items-center justify-between px-6 h-14">
            <div className="flex items-center gap-4">
              <ProltLogo size="md" onClick={() => navigate('/')} />
              <div className="h-6 w-px bg-border" />
              <h1 className="text-lg font-semibold text-foreground">Onboarding Overview</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</Link>
              <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</Link>
              <Link to="/help" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Help</Link>
              <ThemeToggle />
              <ProfileMenu />
            </div>
          </div>
        </header>
      )}

      <main className="max-w-[1600px] mx-auto px-6 py-6 space-y-6">
        {/* Filter Bar */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search customer..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="pl-9 w-[220px]"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}>
            <SelectTrigger className="w-[220px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2 min-w-[180px] justify-start text-left font-normal">
                <CalendarIcon className="w-4 h-4" />
                {dateFrom && dateTo
                  ? `${format(dateFrom, 'dd MMM')} – ${format(dateTo, 'dd MMM yyyy')}`
                  : dateFrom
                    ? `From ${format(dateFrom, 'dd MMM yyyy')}`
                    : 'Select date range'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-3 pointer-events-auto" align="start">
              <div className="flex gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">From</p>
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={(d) => { setDateFrom(d ? startOfDay(d) : undefined); setCurrentPage(1); }}
                    disabled={(date) => date > today}
                    className="p-2 pointer-events-auto"
                  />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">To</p>
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={(d) => { setDateTo(d ? endOfDay(d) : undefined); setCurrentPage(1); }}
                    disabled={(date) => date > today}
                    className="p-2 pointer-events-auto"
                  />
                </div>
              </div>
              {(dateFrom || dateTo) && (
                <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => { setDateFrom(undefined); setDateTo(undefined); setCurrentPage(1); }}>
                  Clear dates
                </Button>
              )}
            </PopoverContent>
          </Popover>
          <div className="flex items-center gap-3 text-sm text-muted-foreground ml-auto">
            <Badge variant="outline" className="text-xs gap-1.5 px-2.5 py-1">
              <CalendarIcon className="w-3 h-3" />
              Period: {dateFrom && dateTo
                ? `${format(dateFrom, 'dd MMM')} – ${format(dateTo, 'dd MMM yyyy')}`
                : format(today, 'MMM yyyy')}
            </Badge>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>{filteredCustomers.length} customers</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <Card className="border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Request ID</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Customer Name</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Location</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-muted-foreground">Pending Action</th>
                  <th
                    className="text-left px-4 py-3 font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('date')}
                  >
                    <span className="flex items-center gap-1">Date Added <SortIcon col="date" /></span>
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('capacity')}
                  >
                    <span className="flex items-center gap-1">Capacity <SortIcon col="capacity" /></span>
                  </th>
                  <th
                    className="text-left px-4 py-3 font-medium text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => handleSort('progress')}
                  >
                    <span className="flex items-center gap-1">Progress <SortIcon col="progress" /></span>
                  </th>
                  <th className="text-center px-4 py-3 font-medium text-muted-foreground">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-border hover:bg-muted/20 transition-colors cursor-pointer"
                    onClick={() => navigate(`${customerDetailPath}/${customer.id}`)}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-foreground">{customer.requestId}</td>
                    <td className="px-4 py-3 font-medium text-foreground">{customer.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{customer.location}</td>
                    <td className="px-4 py-3">
                      <GlowPillBadge variant={STATUS_PILL_VARIANT[customer.status]}>
                        {STATUS_LABELS[customer.status]}
                      </GlowPillBadge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{NEXT_STATUS[customer.status]}</td>
                    <td className="px-4 py-3 text-muted-foreground">{format(parseISO(customer.joinedDate), 'dd MMM yyyy')}</td>
                    <td className="px-4 py-3 text-foreground font-medium">{customer.capacity}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Progress value={getOnboardingProgressPercent(customer.status)} className="h-1.5 w-16" />
                        <span className="text-xs text-muted-foreground tabular-nums">{getOnboardingProgressPercent(customer.status)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); navigate(`${customerDetailPath}/${customer.id}`); }}
                      >
                        <Eye className="w-4 h-4 mr-1" /> View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border">
              <p className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredCustomers.length)} of {filteredCustomers.length}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <Button
                    key={i}
                    variant={currentPage === i + 1 ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentPage(i + 1)}
                    className="w-8 h-8 p-0"
                  >
                    {i + 1}
                  </Button>
                ))}
                <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
};

export default SalesDashboard;
