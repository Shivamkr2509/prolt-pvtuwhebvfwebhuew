import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, FileText, Calendar, Zap } from "lucide-react";
import { format, subMonths } from "date-fns";
import jsPDF from "jspdf";
import { TraderLedgerEntry, StatementData } from "./types";
import { getMonthlyStatement, getFYStatement, formatCurrency } from "./utils";

interface StatementViewProps {
  entries: TraderLedgerEntry[];
}

// Parse units from remarks (e.g., "DAM purchase - 500 units @ ₹9/unit")
const parseUnitsFromRemarks = (remarks: string | null): number => {
  if (!remarks) return 0;
  const match = remarks.match(/(\d+)\s*units?/i);
  return match ? parseInt(match[1], 10) : 0;
};

export const StatementView = ({ entries }: StatementViewProps) => {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(format(currentDate, 'yyyy-MM'));
  const [selectedFY, setSelectedFY] = useState(
    currentDate.getMonth() >= 3 
      ? currentDate.getFullYear().toString()
      : (currentDate.getFullYear() - 1).toString()
  );

  const monthOptions = Array.from({ length: 12 }, (_, i) => {
    const date = subMonths(currentDate, i);
    return {
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    };
  });

  const fyOptions = Array.from({ length: 3 }, (_, i) => {
    const year = currentDate.getFullYear() - i;
    const startYear = currentDate.getMonth() >= 3 ? year : year - 1;
    return {
      value: startYear.toString(),
      label: `FY ${startYear}-${(startYear + 1).toString().slice(-2)}`,
    };
  });

  const monthlyData = getMonthlyStatement(entries, new Date(selectedMonth + '-01'));
  const fyData = getFYStatement(entries, parseInt(selectedFY));

  const calculateUnitsBought = (data: StatementData): number => {
    return data.entries
      .filter(e => e.entry_type === 'debit')
      .reduce((total, entry) => total + parseUnitsFromRemarks(entry.remarks), 0);
  };

  const monthlyUnitsBought = useMemo(() => calculateUnitsBought(monthlyData), [monthlyData]);
  const fyUnitsBought = useMemo(() => calculateUnitsBought(fyData), [fyData]);

  const generatePDF = (data: StatementData, title: string, period: string, unitsBought: number) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Trader Settlement Statement', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(period, pageWidth / 2, 28, { align: 'center' });
    doc.text(`Generated: ${format(new Date(), 'dd MMM yyyy HH:mm')}`, pageWidth / 2, 35, { align: 'center' });
    
    doc.setDrawColor(200);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(15, 45, pageWidth - 30, 55, 3, 3, 'FD');
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Opening Balance:', 25, 57);
    doc.text('Total Credits:', 25, 67);
    doc.text('Total Debits:', 25, 77);
    doc.text('Closing Balance:', 25, 87);
    doc.text('Units Bought:', 25, 97);
    
    doc.setFont('helvetica', 'normal');
    doc.text(formatCurrency(data.openingBalance), 100, 57);
    doc.text(formatCurrency(data.totalCredits), 100, 67);
    doc.text(formatCurrency(data.totalDebits), 100, 77);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(data.closingBalance), 100, 87);
    doc.setFont('helvetica', 'normal');
    doc.text(`${(unitsBought / 1000000).toFixed(4)} MU`, 100, 97);
    
    if (data.entries.length > 0) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Transactions', 15, 115);
      
      const tableTop = 122;
      doc.setFontSize(9);
      doc.setFillColor(241, 245, 249);
      doc.rect(15, tableTop, pageWidth - 30, 8, 'F');
      doc.text('Date', 18, tableTop + 5.5);
      doc.text('Reference', 45, tableTop + 5.5);
      doc.text('Credit', 100, tableTop + 5.5);
      doc.text('Debit', 130, tableTop + 5.5);
      doc.text('Balance', 160, tableTop + 5.5);
      
      doc.setFont('helvetica', 'normal');
      let yPos = tableTop + 14;
      data.entries.forEach((entry) => {
        if (yPos > 270) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.text(format(new Date(entry.entry_date), 'dd MMM'), 18, yPos);
        doc.text(entry.reference_number || '-', 45, yPos);
        doc.text(entry.entry_type === 'credit' ? formatCurrency(entry.amount) : '-', 100, yPos);
        doc.text(entry.entry_type === 'debit' ? formatCurrency(entry.amount) : '-', 130, yPos);
        doc.text(formatCurrency(entry.running_balance), 160, yPos);
        yPos += 7;
      });
    }
    
    doc.save(`${title.replace(/\s+/g, '_')}.pdf`);
  };

  const StatementSummary = ({ data, title, unitsBought }: { data: StatementData; title: string; unitsBought: number }) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">Opening Balance</p>
          <p className="text-lg font-semibold">{formatCurrency(data.openingBalance)}</p>
        </div>
        <div className="p-4 rounded-lg bg-muted/50">
          <p className="text-xs text-muted-foreground">Closing Balance</p>
          <p className="text-lg font-semibold">{formatCurrency(data.closingBalance)}</p>
        </div>
        <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
          <p className="text-xs text-muted-foreground">Total Credits</p>
          <p className="text-lg font-semibold text-green-600 dark:text-green-400">
            +{formatCurrency(data.totalCredits)}
          </p>
        </div>
        <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20">
          <p className="text-xs text-muted-foreground">Total Debits</p>
          <p className="text-lg font-semibold text-amber-600 dark:text-amber-400">
            -{formatCurrency(data.totalDebits)}
          </p>
        </div>
      </div>
      
      <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="w-4 h-4 text-primary" />
          <p className="text-xs text-muted-foreground">Units Bought</p>
        </div>
        <p className="text-xl font-bold text-primary">
          {(unitsBought / 1000000).toFixed(4)} <span className="text-sm font-normal text-muted-foreground">MU (Million Units)</span>
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {unitsBought.toLocaleString()} kWh
        </p>
      </div>
      
      <p className="text-sm text-muted-foreground">
        {data.entries.length} transaction{data.entries.length !== 1 ? 's' : ''} in this period
      </p>
    </div>
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Statement
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="monthly">
          <TabsList className="mb-4">
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="fy">Financial Year</TabsTrigger>
          </TabsList>

          <TabsContent value="monthly" className="space-y-4">
            <div className="flex items-center gap-3">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[200px]">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => generatePDF(
                  monthlyData, 
                  `Statement_${selectedMonth}`,
                  format(new Date(selectedMonth + '-01'), 'MMMM yyyy'),
                  monthlyUnitsBought
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
            <StatementSummary data={monthlyData} title="Monthly" unitsBought={monthlyUnitsBought} />
          </TabsContent>

          <TabsContent value="fy" className="space-y-4">
            <div className="flex items-center gap-3">
              <Select value={selectedFY} onValueChange={setSelectedFY}>
                <SelectTrigger className="w-[200px]">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {fyOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => generatePDF(
                  fyData, 
                  `Statement_FY${selectedFY}`,
                  `Financial Year ${selectedFY}-${(parseInt(selectedFY) + 1).toString().slice(-2)}`,
                  fyUnitsBought
                )}
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
            </div>
            <StatementSummary data={fyData} title="FY" unitsBought={fyUnitsBought} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
