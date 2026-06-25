import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Search, BarChart3 } from "lucide-react";
import type { CustomerMetrics } from "@/lib/techMockData";

interface CustomerInfraTableProps {
  data: CustomerMetrics[];
  onViewAnalytics: (customerId: string) => void;
}

const fmt = (v: number) =>
  v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} L` : `₹${v.toLocaleString("en-IN")}`;

const PAGE_SIZE = 10;

const CustomerInfraTable = ({ data, onViewAnalytics }: CustomerInfraTableProps) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(
    () =>
      data.filter(
        (c) =>
          c.companyName.toLowerCase().includes(search.toLowerCase()) ||
          c.location.toLowerCase().includes(search.toLowerCase())
      ),
    [data, search]
  );

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <Card className="bg-card/80 border-border/40 overflow-hidden">
      <div className="p-4 flex items-center gap-3 border-b border-border/40">
        <h3 className="text-sm font-semibold text-foreground flex-1">Customer Energy Consumption Analytics</h3>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search customer or location..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="pl-9 h-8 text-xs"
          />
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Energy (MU)</TableHead>
            <TableHead className="text-right">Load (kVA)</TableHead>
            <TableHead className="text-right">Spent</TableHead>
            <TableHead className="text-right text-green-500">Saved</TableHead>
            <TableHead className="text-right text-destructive">Opp. Lost</TableHead>
            <TableHead className="text-center">Analytics</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paged.map((c) => (
            <TableRow key={c.customerId}>
              <TableCell className="font-medium text-sm text-secondary cursor-pointer hover:underline" onClick={() => navigate(`/employee/sales/customer/${c.customerId}`)}>{c.companyName}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{c.location}</TableCell>
              <TableCell className="text-right tabular-nums">{c.energyTradedMU.toFixed(3)}</TableCell>
              <TableCell className="text-right tabular-nums">{c.sanctionedLoadKVA.toLocaleString()}</TableCell>
              <TableCell className="text-right tabular-nums">{fmt(c.moneySpent)}</TableCell>
              <TableCell className="text-right tabular-nums text-green-500">{fmt(c.moneySaved)}</TableCell>
              <TableCell className="text-right tabular-nums text-destructive">{fmt(c.opportunityLost)}</TableCell>
              <TableCell className="text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-secondary hover:text-secondary"
                  onClick={() => onViewAnalytics(c.customerId)}
                >
                  <BarChart3 className="w-3.5 h-3.5 mr-1" />
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {paged.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground py-8">No customers found</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-2 border-t border-border/40">
          <span className="text-xs text-muted-foreground">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="w-7 h-7" disabled={page === 0} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="w-7 h-7" disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

export default CustomerInfraTable;
