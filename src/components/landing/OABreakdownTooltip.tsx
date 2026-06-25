import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from "lucide-react";

interface OACharge {
  name: string;
  shortName: string;
  value: number;
  description: string;
}

interface OABreakdownTooltipProps {
  totalUnits: number;
  className?: string;
}

export function OABreakdownTooltip({ totalUnits, className }: OABreakdownTooltipProps) {
  // OA charges based on typical UP state rates (per kWh/kVAh)
  const oaCharges: OACharge[] = [
    { 
      name: 'IEX Energy', 
      shortName: 'IEX', 
      value: 3.80, 
      description: 'Day-ahead market average price' 
    },
    { 
      name: 'State Transmission (STU)', 
      shortName: 'STU', 
      value: 0.25, 
      description: 'State grid transmission charges' 
    },
    { 
      name: 'Central Transmission (CTU)', 
      shortName: 'CTU', 
      value: 0.15, 
      description: 'Inter-state transmission (if applicable)' 
    },
    { 
      name: 'Wheeling Charges', 
      shortName: 'Wheeling', 
      value: 0.35, 
      description: 'Distribution network usage' 
    },
    { 
      name: 'Cross-Subsidy Surcharge', 
      shortName: 'CSS', 
      value: 0.80, 
      description: 'Subsidy recovery from OA consumers' 
    },
    { 
      name: 'Additional Surcharge', 
      shortName: 'AS', 
      value: 0.15, 
      description: 'Stranded cost recovery' 
    },
    { 
      name: 'SLDC Charges', 
      shortName: 'SLDC', 
      value: 0.02, 
      description: 'Grid scheduling & coordination' 
    },
  ];

  const totalPerUnit = oaCharges.reduce((sum, charge) => sum + charge.value, 0);
  const totalCost = totalUnits * totalPerUnit;

  return (
    <TooltipProvider>
      <Tooltip delayDuration={200}>
        <TooltipTrigger asChild>
          <button className={`inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors ${className}`}>
            <Info className="w-4 h-4" />
            <span className="text-xs underline underline-offset-2 decoration-dashed">OA Cost Breakdown</span>
          </button>
        </TooltipTrigger>
        <TooltipContent 
          side="right" 
          align="start"
          className="w-80 p-0 bg-card border-border shadow-xl"
        >
          <div className="p-4">
            <h4 className="font-semibold text-sm mb-3 flex items-center gap-2">
              Open Access Charges Breakdown
              <span className="text-xs text-muted-foreground font-normal">(per kWh)</span>
            </h4>
            
            <div className="space-y-2">
              {oaCharges.map((charge) => (
                <div key={charge.shortName} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-12 text-xs font-medium bg-muted/50 px-1.5 py-0.5 rounded text-center">
                      {charge.shortName}
                    </span>
                    <span className="text-xs text-muted-foreground">{charge.name}</span>
                  </div>
                  <span className="text-sm font-medium">₹{charge.value.toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-border mt-3 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Total OA Rate</span>
                <span className="text-sm font-bold text-secondary">₹{totalPerUnit.toFixed(2)}/kWh</span>
              </div>
              {totalUnits > 0 && (
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs text-muted-foreground">For {totalUnits.toLocaleString()} kWh</span>
                  <span className="text-xs font-medium">₹{totalCost.toLocaleString()}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-muted-foreground mt-3 italic">
              * Rates vary by state and are subject to regulatory changes
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
