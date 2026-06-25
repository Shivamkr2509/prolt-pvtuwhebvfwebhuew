import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info, AlertCircle, TrendingDown, Phone, Mail, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfitCustomerData } from "../types";

interface ProfitLeakDrilldownProps {
  customers: ProfitCustomerData[];
  onContactCustomer?: (customerId: string) => void;
}

interface LeakCustomer {
  id: string;
  name: string;
  missedCommission: number;
  oaParticipationPercent: number;
  potentialOaPercent: number;
  reason: string;
  actionRequired: string;
}

export function ProfitLeakDrilldown({ customers, onContactCustomer }: ProfitLeakDrilldownProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Generate leak analysis from customer data
  const leakCustomers: LeakCustomer[] = customers
    .filter(c => c.untappedProfitGap > 20000)
    .sort((a, b) => b.untappedProfitGap - a.untappedProfitGap)
    .slice(0, 5)
    .map(c => ({
      id: c.id,
      name: c.name,
      missedCommission: c.untappedProfitGap,
      oaParticipationPercent: 25 + Math.random() * 30, // Mock current OA %
      potentialOaPercent: 70 + Math.random() * 20, // Mock potential OA %
      reason: c.actionableAdvice.includes('Gap') 
        ? 'Low OA participation due to conservative bidding' 
        : 'DISCOM fallback during peak hours',
      actionRequired: c.actionableAdvice.includes('Gap')
        ? 'Increase bid limits during off-peak slots'
        : 'Review ToD optimization strategy',
    }));

  const totalLeakage = leakCustomers.reduce((sum, c) => sum + c.missedCommission, 0);

  const formatCurrency = (value: number) => {
    if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
    if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`;
    return `₹${value.toFixed(0)}`;
  };

  // Top 3 for summary card
  const top3Leaks = leakCustomers.slice(0, 3);

  return (
    <Card className="bg-card border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-warning" />
            <h3 className="text-base font-semibold text-foreground font-outfit">Profit Leak Analysis</h3>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[280px]">
                  <p className="text-xs">Customers where you're missing commission due to low OA participation. Click for detailed action items.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Badge variant="outline" className="border-warning/30 text-warning text-xs">
            {formatCurrency(totalLeakage)} leaked
          </Badge>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {top3Leaks.map((customer, index) => (
          <div 
            key={customer.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
            onClick={() => setIsOpen(true)}
          >
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
              index === 0 ? "bg-destructive/20 text-destructive" : 
              index === 1 ? "bg-warning/20 text-warning" : 
              "bg-muted-foreground/20 text-muted-foreground"
            )}>
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{customer.name}</p>
              <p className="text-xs text-muted-foreground">
                OA: {customer.oaParticipationPercent.toFixed(0)}% → {customer.potentialOaPercent.toFixed(0)}% potential
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-warning">{formatCurrency(customer.missedCommission)}</p>
              <p className="text-[10px] text-muted-foreground">missed/month</p>
            </div>
          </div>
        ))}

        {/* View Details Button */}
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              className="w-full mt-2 border-warning/30 text-warning hover:bg-warning/10"
            >
              <TrendingDown className="w-4 h-4 mr-2" />
              View Full Leak Analysis
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-foreground">
                <AlertCircle className="w-5 h-5 text-warning" />
                Profit Leak Drill-Down
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4 mt-4">
              {/* Summary */}
              <div className="p-4 rounded-lg bg-warning/10 border border-warning/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Monthly Leakage</p>
                    <p className="text-2xl font-bold text-warning">{formatCurrency(totalLeakage)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Customers Affected</p>
                    <p className="text-2xl font-bold text-foreground">{leakCustomers.length}</p>
                  </div>
                </div>
              </div>

              {/* Detailed List */}
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {leakCustomers.map((customer, index) => (
                  <div 
                    key={customer.id}
                    className="p-4 rounded-lg border border-border bg-muted/30 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
                          index === 0 ? "bg-destructive/20 text-destructive" : 
                          index === 1 ? "bg-warning/20 text-warning" : 
                          "bg-muted-foreground/20 text-muted-foreground"
                        )}>
                          #{index + 1}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">{customer.name}</p>
                          <p className="text-xs text-muted-foreground">{customer.reason}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-warning">{formatCurrency(customer.missedCommission)}</p>
                        <p className="text-xs text-muted-foreground">missed monthly</p>
                      </div>
                    </div>

                    {/* OA Participation Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">OA Participation</span>
                        <span className="text-foreground">
                          {customer.oaParticipationPercent.toFixed(0)}% → {customer.potentialOaPercent.toFixed(0)}%
                        </span>
                      </div>
                      <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="absolute left-0 top-0 bottom-0 bg-destructive/50 rounded-full"
                          style={{ width: `${customer.oaParticipationPercent}%` }}
                        />
                        <div 
                          className="absolute top-0 bottom-0 bg-success/30 rounded-full"
                          style={{ 
                            left: `${customer.oaParticipationPercent}%`,
                            width: `${customer.potentialOaPercent - customer.oaParticipationPercent}%` 
                          }}
                        />
                      </div>
                    </div>

                    {/* Action Required */}
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                          Action: {customer.actionRequired}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => onContactCustomer?.(customer.id)}
                        >
                          <Phone className="w-3 h-3 mr-1" />
                          Call
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => onContactCustomer?.(customer.id)}
                        >
                          <Mail className="w-3 h-3 mr-1" />
                          Email
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Card>
  );
}
