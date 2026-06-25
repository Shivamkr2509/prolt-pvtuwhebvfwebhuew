import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, UserPlus, Eye, TrendingUp, TrendingDown } from "lucide-react";
import { ProcessedCustomer } from "../types";

interface TraderPortfolioTableProps {
  customers: ProcessedCustomer[];
  onViewDetails: (customer: ProcessedCustomer) => void;
  onAddMore: () => void;
}

const UP_DISCOMS = ["DVVNL", "MVVNL", "PVVNL", "PuVVNL", "KESCO"];

export function TraderPortfolioTable({ customers, onViewDetails, onAddMore }: TraderPortfolioTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [stateFilter, setStateFilter] = useState<string>("all");
  const [discomFilter, setDiscomFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      const matchesSearch = 
        customer.customerId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.customerName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesState = stateFilter === "all" || customer.state === stateFilter;
      const matchesDiscom = discomFilter === "all" || customer.discom === discomFilter;
      const matchesCategory = categoryFilter === "all" || customer.category === categoryFilter;
      
      return matchesSearch && matchesState && matchesDiscom && matchesCategory;
    });
  }, [customers, searchTerm, stateFilter, discomFilter, categoryFilter]);

  const totals = useMemo(() => {
    return filteredCustomers.reduce(
      (acc, c) => ({
        actualSpend: acc.actualSpend + c.actualSpend,
        recommendedSpend: acc.recommendedSpend + c.recommendedSpend,
        savings: acc.savings + c.savingsOpportunity,
      }),
      { actualSpend: 0, recommendedSpend: 0, savings: 0 }
    );
  }, [filteredCustomers]);

  const uniqueStates = [...new Set(customers.map(c => c.state))];
  const uniqueDiscoms = [...new Set(customers.map(c => c.discom))];
  const uniqueCategories = [...new Set(customers.map(c => c.category))];

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Portfolio Overview</h1>
          <p className="text-muted-foreground">
            {customers.length} customers • {customers.reduce((sum, c) => sum + c.monthsAvailable, 0)} total months
          </p>
        </div>
        <Button onClick={onAddMore}>
          <UserPlus className="w-4 h-4 mr-2" />
          Add More Customers
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Actual Spend</p>
            <p className="text-2xl font-bold">₹{totals.actualSpend.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Prolt Optimized Spend</p>
            <p className="text-2xl font-bold text-secondary">₹{totals.recommendedSpend.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="bg-secondary/10 border-secondary/30">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Total Savings Opportunity</p>
            <p className="text-2xl font-bold text-secondary">₹{totals.savings.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by Customer ID or Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger className="w-[150px]">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {uniqueStates.map(state => (
                  <SelectItem key={state} value={state}>{state}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={discomFilter} onValueChange={setDiscomFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="DISCOM" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All DISCOMs</SelectItem>
                {uniqueDiscoms.map(discom => (
                  <SelectItem key={discom} value={discom}>{discom}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {uniqueCategories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer ID</TableHead>
                  <TableHead>Customer Name</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>DISCOM</TableHead>
                  <TableHead className="text-center">Months</TableHead>
                  <TableHead className="text-right">Actual Spend</TableHead>
                  <TableHead className="text-right">Recommended</TableHead>
                  <TableHead className="text-right">Savings</TableHead>
                  <TableHead className="text-center">OA% (Actual → Rec)</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                      No customers found matching your filters
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {filteredCustomers.map((customer) => (
                      <TableRow key={customer.customerId} className="hover:bg-muted/50">
                        <TableCell className="font-medium">{customer.customerId}</TableCell>
                        <TableCell>{customer.customerName}</TableCell>
                        <TableCell>{customer.state}</TableCell>
                        <TableCell>{customer.discom}</TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline">{customer.monthsAvailable}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          ₹{customer.actualSpend.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right font-medium text-secondary">
                          ₹{customer.recommendedSpend.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <TrendingUp className="w-4 h-4 text-green-500" />
                            <span className="font-medium text-green-600">
                              ₹{customer.savingsOpportunity.toLocaleString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="text-muted-foreground">{customer.oaPercentActual}%</span>
                          <span className="mx-1">→</span>
                          <span className="text-secondary font-medium">{customer.oaPercentRecommended}%</span>
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => onViewDetails(customer)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Totals Row */}
                    <TableRow className="bg-muted/50 font-semibold border-t-2">
                      <TableCell colSpan={5} className="text-right">TOTAL</TableCell>
                      <TableCell className="text-right">₹{totals.actualSpend.toLocaleString()}</TableCell>
                      <TableCell className="text-right text-secondary">₹{totals.recommendedSpend.toLocaleString()}</TableCell>
                      <TableCell className="text-right text-green-600">₹{totals.savings.toLocaleString()}</TableCell>
                      <TableCell colSpan={2}></TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
