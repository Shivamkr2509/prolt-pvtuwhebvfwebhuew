import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, Calculator, TrendingUp, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface WhatIfCalculatorProps {
  currentCommissionRate: number; // e.g., 0.07
  totalEnergyKwh: number;
  currentEarnings: number;
  potentialEnergyKwh: number; // If 100% OA penetration
}

export function WhatIfCalculator({ 
  currentCommissionRate, 
  totalEnergyKwh,
  currentEarnings,
  potentialEnergyKwh
}: WhatIfCalculatorProps) {
  const [customRate, setCustomRate] = useState(currentCommissionRate * 100); // Store as paise

  const calculations = useMemo(() => {
    const rateInRupees = customRate / 100;
    const projectedEarnings = totalEnergyKwh * rateInRupees;
    const potentialEarnings = potentialEnergyKwh * rateInRupees;
    const earningsDiff = projectedEarnings - currentEarnings;
    const percentChange = ((projectedEarnings - currentEarnings) / currentEarnings) * 100;
    const profitGap = potentialEarnings - projectedEarnings;

    return {
      projectedEarnings,
      potentialEarnings,
      earningsDiff,
      percentChange,
      profitGap,
      rateInRupees,
    };
  }, [customRate, totalEnergyKwh, currentEarnings, potentialEnergyKwh]);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-primary" />
          <h3 className="text-base font-semibold text-foreground font-outfit">What-If Calculator</h3>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[280px]">
                <p className="text-xs">Model your business growth by adjusting the commission rate. See instant projections for earnings and profit gap.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      <div className="p-4 space-y-5">
        {/* Commission Rate Input */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Commission Rate</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">₹</span>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                max="0.50"
                value={customRate.toFixed(2)}
                onChange={(e) => setCustomRate(parseFloat(e.target.value) || 0)}
                className="w-20 h-8 text-center text-sm bg-muted border-border"
              />
              <span className="text-xs text-muted-foreground">/kWh</span>
            </div>
          </div>
          
          {/* Slider */}
          <div className="space-y-2">
            <Slider
              value={[customRate]}
              onValueChange={(values) => setCustomRate(values[0])}
              min={1}
              max={20}
              step={0.5}
              className="w-full"
            />
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>₹0.01</span>
              <span>₹0.10 (Current)</span>
              <span>₹0.20</span>
            </div>
          </div>
        </div>

        {/* Projected Results */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Projected Earnings</span>
            </div>
            <p className="text-lg font-bold text-foreground">
              {formatCurrency(calculations.projectedEarnings)}
            </p>
            <p className={cn(
              "text-xs font-medium mt-1",
              calculations.earningsDiff >= 0 ? "text-success" : "text-destructive"
            )}>
              {calculations.earningsDiff >= 0 ? '+' : ''}{formatCurrency(calculations.earningsDiff)}
              {' '}({calculations.percentChange >= 0 ? '+' : ''}{calculations.percentChange.toFixed(1)}%)
            </p>
          </div>

          <div className="p-3 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-warning" />
              <span className="text-xs text-muted-foreground">Profit Gap</span>
            </div>
            <p className="text-lg font-bold text-warning">
              {formatCurrency(calculations.profitGap)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              if 100% OA penetration
            </p>
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-medium">Rate Comparison</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { rate: 5, label: '₹0.05' },
              { rate: 7, label: '₹0.07' },
              { rate: 10, label: '₹0.10' },
            ].map((preset) => (
              <button
                key={preset.rate}
                onClick={() => setCustomRate(preset.rate)}
                className={cn(
                  "p-2 rounded-lg border text-center transition-all",
                  customRate === preset.rate 
                    ? "bg-primary/10 border-primary text-primary" 
                    : "bg-muted/30 border-border text-muted-foreground hover:bg-muted"
                )}
              >
                <p className="text-sm font-semibold">{preset.label}</p>
                <p className="text-[10px]">
                  {formatCurrency(totalEnergyKwh * (preset.rate / 100))}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Insight */}
        {customRate !== currentCommissionRate * 100 && (
          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-primary mt-0.5" />
              <div>
                <p className="text-xs text-foreground font-medium">
                  {calculations.earningsDiff >= 0 
                    ? `Increasing rate to ₹${calculations.rateInRupees.toFixed(2)}/kWh would boost earnings by ${formatCurrency(calculations.earningsDiff)}`
                    : `Decreasing rate to ₹${calculations.rateInRupees.toFixed(2)}/kWh would reduce earnings by ${formatCurrency(Math.abs(calculations.earningsDiff))}`
                  }
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Based on current energy volume of {(totalEnergyKwh / 1000000).toFixed(2)} GWh
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
