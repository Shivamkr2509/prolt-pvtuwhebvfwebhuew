import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Download, Filter, RefreshCw, Search, ArrowLeft, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, subDays, isAfter, isBefore, startOfDay, endOfDay } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import ProfileMenu from "@/components/ProfileMenu";
import Breadcrumb from "@/components/Breadcrumb";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import probusLogo from "@/assets/probus-logo.png";

// Generate mock log data with varied timestamps
const generateMockLogs = () => {
  const baseActions = [
    { action: "Login", category: "Authentication", details: "Successful login from IP 192.168.1.100", status: "success" },
    { action: "View Dashboard", category: "Navigation", details: "Accessed main dashboard", status: "info" },
    { action: "Calculate Savings", category: "Transaction", details: "Generated savings report for Sumod Flour Mills - ₹4,12,000", status: "success" },
    { action: "Login Attempt", category: "Authentication", details: "Failed login - Invalid captcha", status: "error" },
    { action: "Export Data", category: "System", details: "Exported CSV report for client portfolio", status: "success" },
    { action: "Update Calculator", category: "Transaction", details: "Modified ToD parameters for UP state", status: "info" },
    { action: "View Client Details", category: "Navigation", details: "Opened Arce Industries profile", status: "info" },
    { action: "Database Backup", category: "System", details: "Automated daily backup completed successfully", status: "success" },
    { action: "Upload Bill", category: "Transaction", details: "Uploaded electricity bill for Nexus Manufacturing", status: "success" },
    { action: "Generate Report", category: "System", details: "Monthly savings report generated", status: "success" },
    { action: "API Call", category: "System", details: "External API integration check", status: "info" },
    { action: "Password Reset", category: "Authentication", details: "Password reset requested", status: "info" },
    { action: "Data Sync", category: "System", details: "Synchronized data with external systems", status: "success" },
    { action: "Logout", category: "Authentication", details: "User logged out successfully", status: "success" },
    { action: "Failed Access", category: "Authentication", details: "Unauthorized access attempt detected", status: "error" },
  ];

  const users = ["admin@probus.com", "user@probus.com", "system"];
  const logs = [];
  
  for (let i = 0; i < 50; i++) {
    const daysAgo = Math.floor(i / 3);
    const hoursAgo = i % 24;
    const date = subDays(new Date(), daysAgo);
    date.setHours(date.getHours() - hoursAgo);
    
    const baseAction = baseActions[i % baseActions.length];
    logs.push({
      id: i + 1,
      timestamp: format(date, "yyyy-MM-dd HH:mm:ss"),
      date: date,
      user: users[i % users.length],
      ...baseAction,
    });
  }
  
  return logs.sort((a, b) => b.date.getTime() - a.date.getTime());
};

const initialMockLogs = generateMockLogs();

const Logs = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [logs, setLogs] = useState(initialMockLogs);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [datePreset, setDatePreset] = useState("all");

  // Auto-refresh logic
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      // Simulate new log entry
      const newLog = {
        id: logs.length + 1,
        timestamp: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        date: new Date(),
        user: "system",
        action: "Auto Update",
        category: "System",
        details: "Automated system check completed",
        status: "success",
      };
      
      setLogs((prev) => [newLog, ...prev]);
      
      toast({
        title: "New Log Entry",
        description: `${newLog.action} - ${newLog.details}`,
      });
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [autoRefresh, logs.length, toast]);

  // Date preset handler
  const handleDatePreset = (preset: string) => {
    setDatePreset(preset);
    const today = new Date();
    
    switch (preset) {
      case "today":
        setDateRange({ from: startOfDay(today), to: endOfDay(today) });
        break;
      case "last7":
        setDateRange({ from: startOfDay(subDays(today, 7)), to: endOfDay(today) });
        break;
      case "last30":
        setDateRange({ from: startOfDay(subDays(today, 30)), to: endOfDay(today) });
        break;
      case "all":
        setDateRange(undefined);
        break;
    }
    setCurrentPage(1);
  };

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || log.category === categoryFilter;
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    
    // Date range filter
    let matchesDate = true;
    if (dateRange?.from) {
      matchesDate = isAfter(log.date, startOfDay(dateRange.from)) || 
                    log.date.getTime() === startOfDay(dateRange.from).getTime();
    }
    if (dateRange?.to && matchesDate) {
      matchesDate = isBefore(log.date, endOfDay(dateRange.to)) || 
                    log.date.getTime() === endOfDay(dateRange.to).getTime();
    }
    
    return matchesSearch && matchesCategory && matchesStatus && matchesDate;
  });

  // Pagination
  const totalPages = Math.ceil(filteredLogs.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const exportToCSV = () => {
    const headers = ["Timestamp", "User", "Action", "Category", "Details", "Status"];
    const rows = filteredLogs.map((log) => [
      log.timestamp,
      log.user,
      log.action,
      log.category,
      log.details,
      log.status,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `system-logs-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    
    toast({
      title: "Export Successful",
      description: `Exported ${filteredLogs.length} log entries to CSV`,
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "destructive" | "outline" | "secondary"> = {
      success: "default",
      error: "destructive",
      info: "secondary",
    };
    const colorClasses: Record<string, string> = {
      success: "bg-primary/10 text-primary border-primary/20",
      error: "bg-destructive/10 text-destructive border-destructive/20",
      info: "bg-accent/10 text-accent border-accent/20",
    };
    return (
      <Badge variant="outline" className={`capitalize ${colorClasses[status] || ""}`}>
        {status}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border/40 bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-foreground hover:bg-secondary"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <ProltLogo size="lg" />
            <span className="text-muted-foreground">|</span>
            <h2 className="text-lg font-medium text-foreground">System Logs</h2>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" className="text-foreground hover:bg-secondary">Help</Button>
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        <Breadcrumb items={[{ label: "System Logs" }]} />
        
        <Card className="p-6 bg-card border-border/50">
          {/* Real-time Monitor Toggle */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Switch
                checked={autoRefresh}
                onCheckedChange={setAutoRefresh}
                id="auto-refresh"
              />
              <Label htmlFor="auto-refresh" className="cursor-pointer text-foreground">
                Real-time monitoring {autoRefresh && <span className="text-primary ml-2">● Active</span>}
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Auto-refreshes every 10 seconds when enabled
            </p>
          </div>

          {/* Filters Section */}
          <div className="flex flex-col gap-4 mb-6">
            {/* Date Range Presets */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={datePreset === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => handleDatePreset("all")}
                className={datePreset === "all" ? "" : "text-foreground border-border hover:bg-secondary"}
              >
                All Time
              </Button>
              <Button
                variant={datePreset === "today" ? "default" : "outline"}
                size="sm"
                onClick={() => handleDatePreset("today")}
                className={datePreset === "today" ? "" : "text-foreground border-border hover:bg-secondary"}
              >
                Today
              </Button>
              <Button
                variant={datePreset === "last7" ? "default" : "outline"}
                size="sm"
                onClick={() => handleDatePreset("last7")}
                className={datePreset === "last7" ? "" : "text-foreground border-border hover:bg-secondary"}
              >
                Last 7 Days
              </Button>
              <Button
                variant={datePreset === "last30" ? "default" : "outline"}
                size="sm"
                onClick={() => handleDatePreset("last30")}
                className={datePreset === "last30" ? "" : "text-foreground border-border hover:bg-secondary"}
              >
                Last 30 Days
              </Button>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={datePreset === "custom" ? "default" : "outline"}
                    size="sm"
                    className="justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 w-4 h-4" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, "LLL dd")} - {format(dateRange.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(dateRange.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Custom Range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={dateRange?.from}
                    selected={dateRange}
                    onSelect={(range) => {
                      setDateRange(range);
                      setDatePreset("custom");
                      setCurrentPage(1);
                    }}
                    numberOfMonths={2}
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              
              {dateRange && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDateRange(undefined);
                    setDatePreset("all");
                  }}
                >
                  Clear
                </Button>
              )}
            </div>

            {/* Search and Filters Row */}
            <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search" className="sr-only">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search logs by user, action, or details..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Authentication">Authentication</SelectItem>
                  <SelectItem value="Navigation">Navigation</SelectItem>
                  <SelectItem value="Transaction">Transaction</SelectItem>
                  <SelectItem value="System">System</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="success">Success</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                variant="outline" 
                size="icon"
                onClick={() => {
                  setLogs(generateMockLogs());
                  toast({
                    title: "Refreshed",
                    description: "Logs have been refreshed",
                  });
                }}
              >
                <RefreshCw className="w-4 h-4" />
              </Button>

              <Button variant="outline" onClick={exportToCSV} className="text-foreground border-border hover:bg-secondary">
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
            </div>
          </div>

          {/* Results Summary */}
          <div className="mb-4 text-sm text-muted-foreground flex justify-between items-center">
            <span>
              Showing {startIndex + 1}-{Math.min(endIndex, filteredLogs.length)} of {filteredLogs.length} logs
            </span>
            <div className="flex items-center gap-2">
              <Label htmlFor="pageSize" className="text-xs">Rows per page:</Label>
              <Select
                value={pageSize.toString()}
                onValueChange={(value) => {
                  setPageSize(Number(value));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-20 h-8" id="pageSize">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Logs Table */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50">
                  <TableHead className="text-foreground font-semibold">Timestamp</TableHead>
                  <TableHead className="text-foreground font-semibold">User</TableHead>
                  <TableHead className="text-foreground font-semibold">Action</TableHead>
                  <TableHead className="text-foreground font-semibold">Category</TableHead>
                  <TableHead className="text-foreground font-semibold">Details</TableHead>
                  <TableHead className="text-foreground font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.length > 0 ? (
                  paginatedLogs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-secondary/30 border-border/50">
                      <TableCell className="font-mono text-xs text-foreground">
                        {log.timestamp}
                      </TableCell>
                      <TableCell className="text-sm text-foreground">{log.user}</TableCell>
                      <TableCell className="font-medium text-foreground">{log.action}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-border text-foreground">{log.category}</Badge>
                      </TableCell>
                      <TableCell className="max-w-md truncate text-sm text-muted-foreground">
                        {log.details}
                      </TableCell>
                      <TableCell>{getStatusBadge(log.status)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No logs found matching your filters
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                >
                  First
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                        className="w-10"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  Last
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-card/30 mt-12">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>Powered by</span>
            <img src={probusLogo} alt="Probus" className="h-5" />
            <span className="font-medium text-foreground">Probus SmartThings</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Logs;
