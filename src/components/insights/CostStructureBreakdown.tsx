import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PieChart, Info } from "lucide-react";
import { generateCostBreakdown, CostBreakdownItem } from "@/lib/insightsUtils";
import { formatCurrency } from "@/lib/calculatorUtils";

interface CostStructureBreakdownProps {
  totalBill: number;
  discomOnly?: boolean;
  hasOaBill?: boolean;
  tariff?: 'HV-1' | 'HV-2';
  consumedUnits?: number;
  ratePerUnit?: number;
}

function BreakdownRow({ item, percentage }: { item: CostBreakdownItem; percentage: string }) {
  const hasSubItems = item.subItems && item.subItems.length > 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-foreground">{item.name}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {hasSubItems ? (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground mb-1">{item.tooltip}</p>
                  {item.subItems!.filter((sub) => sub.value > 0 || sub.unit).map((sub) => (
                    <div key={sub.name} className="flex justify-between text-xs gap-4">
                      <span>{sub.name}</span>
                      <span className="font-medium">
                        {sub.unit === 'kWh'
                          ? `${Math.round(sub.value).toLocaleString()} kWh`
                          : sub.unit === 'rate'
                            ? `₹${sub.value.toFixed(2)}/kWh`
                            : formatCurrency(sub.value)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs">{item.tooltip}</p>
              )}
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-muted-foreground">{percentage}%</span>
          <span className="font-medium w-20 text-right">{formatCurrency(item.value)}</span>
        </div>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${percentage}%`,
            backgroundColor: item.color,
          }}
        />
      </div>
    </div>
  );
}

export function CostStructureBreakdown({ totalBill, discomOnly = false, hasOaBill = false, tariff = 'HV-2', consumedUnits, ratePerUnit }: CostStructureBreakdownProps) {
  // Always use discomOnly grouping for the not-onboarded view now
  const breakdown = generateCostBreakdown(totalBill, true, { tariff, consumedUnits, ratePerUnit });
  const total = breakdown.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <PieChart className="w-5 h-5 text-accent" />
          Where Your Money Went This Month
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Breakdown of all charges in your DISCOM bill
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {breakdown.map((item, index) => {
            const percentage = ((item.value / total) * 100).toFixed(1);
            return <BreakdownRow key={index} item={item} percentage={percentage} />;
          })}
        </div>

        <div className="mt-6 pt-4 border-t border-border flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Total Bill</span>
          <span className="text-xl font-bold">{formatCurrency(total)}</span>
        </div>

        {/* Color legend */}
        <div className="mt-3 flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: 'hsl(217 65% 50%)' }} />
            DISCOM charges
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
