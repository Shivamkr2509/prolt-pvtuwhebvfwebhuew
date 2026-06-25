import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, MoreVertical, Pencil, Trash2, TrendingUp, TrendingDown, CalendarIcon, X, ChevronLeft, ChevronRight } from "lucide-react";
import { format, isWithinInterval, parseISO } from "date-fns";
import { DateRange } from "react-day-picker";
import { TraderLedgerEntry } from "./types";
import { formatCurrency } from "./utils";
import { cn } from "@/lib/utils";

interface LedgerTableProps {
  entries: TraderLedgerEntry[];
  onEdit?: (entry: TraderLedgerEntry) => void;
  onDelete?: (id: string) => void;
}

export const LedgerTable = ({ entries, onEdit, onDelete }: LedgerTableProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [tempDateRange, setTempDateRange] = useState<DateRange | undefined>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Sort entries by date descending (most recent first)
  const sortedEntries = useMemo(() => {
    return [...entries].sort(
      (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime()
    );
  }, [entries]);

  // Filter by search term
  const searchFilteredEntries = useMemo(() => {
    return sortedEntries.filter(entry =>
      entry.reference_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.remarks?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      format(new Date(entry.entry_date), 'dd MMM yyyy').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [sortedEntries, searchTerm]);

  // Filter by date range
  const filteredEntries = useMemo(() => {
    if (!dateRange?.from || !dateRange?.to) return searchFilteredEntries;
    
    return searchFilteredEntries.filter(entry => {
      const entryDate = parseISO(entry.entry_date);
      return isWithinInterval(entryDate, { start: dateRange.from!, end: dateRange.to! });
    });
  }, [searchFilteredEntries, dateRange]);

  // Pagination
  const totalPages = Math.ceil(filteredEntries.length / itemsPerPage);
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredEntries.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredEntries, currentPage, itemsPerPage]);

  // Reset to first page when filters change
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleApplyDateFilter = () => {
    setDateRange(tempDateRange);
    setCurrentPage(1);
    setIsCalendarOpen(false);
  };

  const handleCancelDateFilter = () => {
    setTempDateRange(dateRange);
    setIsCalendarOpen(false);
  };

  const clearDateFilter = () => {
    setDateRange(undefined);
    setTempDateRange(undefined);
    setCurrentPage(1);
  };

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No transactions recorded yet.</p>
        <p className="text-sm mt-1">Add your first transaction to start tracking.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by ref, date, notes..."
            value={searchTerm}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Date Range Filter */}
        <Popover open={isCalendarOpen} onOpenChange={(open) => {
          setIsCalendarOpen(open);
          if (open) setTempDateRange(dateRange);
        }}>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("gap-2 text-sm", dateRange && "border-primary")}>
              <CalendarIcon className="w-4 h-4" />
              {dateRange?.from ? (
                dateRange.to ? (
                  <>
                    {format(dateRange.from, "dd MMM")} - {format(dateRange.to, "dd MMM yy")}
                  </>
                ) : (
                  format(dateRange.from, "dd MMM yyyy")
                )
              ) : (
                "Filter by date"
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={tempDateRange}
              onSelect={setTempDateRange}
              numberOfMonths={2}
              className="p-3 pointer-events-auto"
            />
            <div className="flex items-center justify-end gap-2 p-3 border-t">
              <Button variant="ghost" size="sm" onClick={handleCancelDateFilter}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleApplyDateFilter}>
                Apply
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {/* Clear Date Filter */}
        {dateRange && (
          <Button variant="ghost" size="sm" onClick={clearDateFilter} className="gap-1 text-xs">
            <X className="w-3 h-3" />
            Clear
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[100px]">Date</TableHead>
              <TableHead>Ref / UTR</TableHead>
              <TableHead className="text-right w-[110px]">Credit</TableHead>
              <TableHead className="text-right w-[110px]">Debit</TableHead>
              <TableHead className="text-right w-[120px]">Balance</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedEntries.map((entry) => (
              <TableRow key={entry.id} className="hover:bg-muted/30">
                <TableCell className="font-medium text-sm">
                  {format(new Date(entry.entry_date), 'dd MMM yy')}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {entry.reference_number || '-'}
                </TableCell>
                <TableCell className="text-right">
                  {entry.entry_type === 'credit' ? (
                    <span className="text-green-600 dark:text-green-400 font-medium flex items-center justify-end gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {formatCurrency(entry.amount)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  {entry.entry_type === 'debit' ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium flex items-center justify-end gap-1">
                      <TrendingDown className="w-3 h-3" />
                      {formatCurrency(entry.amount)}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  <span className={entry.running_balance < 0 ? 'text-red-600' : ''}>
                    {formatCurrency(entry.running_balance)}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={entry.status === 'confirmed' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {entry.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[150px] truncate">
                  {entry.remarks || '-'}
                </TableCell>
                <TableCell>
                  {(onEdit || onDelete) && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {onEdit && (
                          <DropdownMenuItem onClick={() => onEdit(entry)}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                        )}
                        {onDelete && (
                          <DropdownMenuItem 
                            onClick={() => onDelete(entry.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-xs text-muted-foreground">
          Showing {((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, filteredEntries.length)} of {filteredEntries.length} entries
        </p>
        
        <div className="flex items-center gap-2">
          <Select value={itemsPerPage.toString()} onValueChange={(v) => { setItemsPerPage(Number(v)); setCurrentPage(1); }}>
            <SelectTrigger className="w-[70px] h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm px-2">
              {currentPage} / {totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
