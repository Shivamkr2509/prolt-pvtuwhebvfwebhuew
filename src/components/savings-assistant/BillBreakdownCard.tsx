import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DISCOMBillResult } from "@/lib/calculatorUtils";
import { Zap, Receipt, Calculator, AlertTriangle } from "lucide-react";

interface BillBreakdownCardProps {
  billResult: DISCOMBillResult;
  monthLabel: string;
  voltageLevel: string;
}

export function BillBreakdownCard({ billResult, monthLabel, voltageLevel }: BillBreakdownCardProps) {
  const isMinimumBillApplied = billResult.totalBill === billResult.minimumBill;
  
  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(2)}L`;
    }
    return `₹${value.toLocaleString('en-IN')}`;
  };

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Receipt className="w-5 h-5 text-primary" />
            Bill Breakdown - {monthLabel}
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {voltageLevel} kV
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Demand Charges Section */}
        <div className="p-3 rounded-lg bg-secondary/10 border border-secondary/20">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Fixed/Demand Charges
            </span>
            <span className="font-semibold">{formatCurrency(billResult.fixedCharges)}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Billed Demand: {billResult.billedDemand.toFixed(2)} kVA × 
            {voltageLevel === '11' ? ' ₹300' : ' ₹290'}/kVA
          </p>
        </div>

        {/* Energy Charges Section */}
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" />
              Energy Charges
            </span>
            <span className="font-semibold">{formatCurrency(billResult.energyCharges)}</span>
          </div>
          
          {/* ToD Breakdown */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between p-2 bg-background rounded">
                <span className="text-muted-foreground">TOD1 (5-11 hrs.)</span>
                <span>{formatCurrency(billResult.breakdown.tod1)}</span>
              </div>
              <div className="flex justify-between p-2 bg-background rounded">
                <span className="text-muted-foreground">TOD2 (11-17 hrs.)</span>
                <span>{formatCurrency(billResult.breakdown.tod2)}</span>
              </div>
              <div className="flex justify-between p-2 bg-background rounded">
                <span className="text-muted-foreground">TOD3 (17-23 hrs.)</span>
                <span>{formatCurrency(billResult.breakdown.tod3)}</span>
              </div>
              <div className="flex justify-between p-2 bg-background rounded">
                <span className="text-muted-foreground">TOD4 (23-5 hrs.)</span>
                <span>{formatCurrency(billResult.breakdown.tod4)}</span>
              </div>
            </div>
            
            {/* Rate Info */}
            <div className="pt-2 border-t border-border/50 text-xs text-muted-foreground">
              <div className="flex flex-wrap gap-2">
                <span>Base: ₹{billResult.rates.baseRate}/kWh</span>
                <span>|</span>
                <span>Peak: ₹{billResult.rates.tod2Rate}/kWh (+5%)</span>
                <span>|</span>
                <span>Night: ₹{billResult.rates.tod4Rate}/kWh (-5%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Electricity Duty */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
          <span className="text-sm text-muted-foreground">Electricity Duty @ 7.5%</span>
          <span className="font-medium">{formatCurrency(billResult.electricityDuty)}</span>
        </div>

        {/* Minimum Bill Warning */}
        {isMinimumBillApplied && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span className="text-xs">
              Minimum bill guardrail applied: {formatCurrency(billResult.minimumBill)}
            </span>
          </div>
        )}

        {/* Total */}
        <div className="flex items-center justify-between p-4 rounded-lg bg-primary text-primary-foreground">
          <span className="font-semibold">Total Bill</span>
          <span className="text-xl font-bold">{formatCurrency(billResult.totalBill)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
