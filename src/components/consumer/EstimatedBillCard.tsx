import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Receipt, TrendingDown, Zap, ArrowRight } from "lucide-react";
import { EstimatedBillData } from "./types";
import { cn } from "@/lib/utils";

interface EstimatedBillCardProps {
  data: EstimatedBillData;
  usesOpenAccess?: boolean;
  compact?: boolean;
}

export function EstimatedBillCard({ data, usesOpenAccess = true, compact = false }: EstimatedBillCardProps) {
  const formatCurrency = (amount: number): string => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)}L`;
    }
    if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}k`;
    }
    return `₹${amount.toFixed(0)}`;
  };

  // For non-OA users, show the bill without savings (DISCOM-only estimate)
  const discomOnlyBill = data.estimatedBill + data.estimatedSavings;
  // Calculate a bill range for non-OA users (±5% variance based on historical patterns)
  const billLow = Math.round(discomOnlyBill * 0.95);
  const billHigh = Math.round(discomOnlyBill * 1.05);

  if (!usesOpenAccess) {
    // Non-OA User View - DISCOM bill estimate without savings messaging
    return (
      <Card className={cn(
        "border-border/50 bg-gradient-to-br from-slate-500/5 via-card to-card hover:shadow-lg transition-shadow",
        compact && "h-full"
      )}>
        <CardHeader className={cn("pb-2", compact && "pb-1 pt-3 px-3")}>
          <CardTitle className={cn(
            "flex items-center gap-2 font-semibold",
            compact ? "text-sm" : "text-base"
          )}>
            <div className={cn("rounded-lg bg-slate-500/10", compact ? "p-1.5" : "p-2")}>
              <Receipt className={cn("text-slate-500", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
            </div>
            <span className="truncate">Est. Bill</span>
            <Badge variant="outline" className={cn(
              "ml-auto bg-muted text-muted-foreground border-border",
              compact ? "text-[10px] px-1.5" : "text-xs"
            )}>
              DISCOM
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className={cn("space-y-4", compact && "space-y-2 px-3 pb-3")}>
          {/* Bill range for non-OA */}
          <div>
            <p className={cn("font-bold text-foreground", compact ? "text-xl" : "text-3xl")}>
              {formatCurrency(billLow)} – {formatCurrency(billHigh)}
            </p>
            <p className={cn("text-muted-foreground", compact ? "text-xs mt-0.5" : "text-sm mt-1")}>
              {compact ? "estimated range" : "Estimated range based on your usage pattern"}
            </p>
          </div>

          {/* Description for non-OA - hide in compact */}
          {!compact && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              Based on your uploaded bills and current consumption, your DISCOM bill is expected to be in this range.
            </p>
          )}

          {/* OA opportunity CTA */}
          <div className={cn(!compact && "pt-3 border-t border-border")}>
            <div className={cn(
              "flex items-center gap-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20",
              compact ? "px-2 py-1.5" : "px-3 py-2"
            )}>
              <Zap className={cn("text-emerald-500 shrink-0", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
              <span className={cn("text-emerald-600 flex-1", compact ? "text-xs" : "text-sm")}>
                {compact ? "Save 20% with OA" : <>Switch to OA to save up to <span className="font-semibold">20%</span></>}
              </span>
              {!compact && <ArrowRight className="w-4 h-4 text-emerald-500" />}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // OA User View - Original design with savings
  return (
    <Card className={cn(
      "border-border/50 bg-gradient-to-br from-slate-500/5 via-card to-card hover:shadow-lg transition-shadow",
      compact && "h-full"
    )}>
      <CardHeader className={cn("pb-2", compact && "pb-1 pt-3 px-3")}>
        <CardTitle className={cn(
          "flex items-center gap-2 font-semibold",
          compact ? "text-sm" : "text-base"
        )}>
          <div className={cn("rounded-lg bg-slate-500/10", compact ? "p-1.5" : "p-2")}>
            <Receipt className={cn("text-slate-500", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          </div>
          <span className="truncate">{compact ? "Est. Bill" : "Estimated Upcoming Bill"}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className={cn("space-y-4", compact && "space-y-2 px-3 pb-3")}>
        {/* Main bill amount */}
        <div>
          <p className={cn("font-bold text-foreground", compact ? "text-2xl" : "text-3xl")}>
            {formatCurrency(data.estimatedBill)}
          </p>
          {compact && (
            <p className="text-xs text-muted-foreground mt-0.5">this month</p>
          )}
        </div>

        {/* Description - hide in compact */}
        {!compact && (
          <p className="text-sm text-muted-foreground leading-relaxed">
            Estimated{' '}
            <span className="font-medium text-emerald-500">{data.percentLower}% lower</span>
            {' '}than your usual bill.
          </p>
        )}

        {/* Savings badge for compact */}
        {compact && (
          <div className="flex items-center gap-2">
            <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-xs font-medium text-emerald-500">
              {data.percentLower}% lower
            </span>
            <span className="text-xs text-muted-foreground">than usual</span>
          </div>
        )}

        {/* Savings highlight */}
        <div className={cn(!compact && "pt-3 border-t border-border")}>
          <div className="flex items-center gap-2">
            <TrendingDown className={cn("text-emerald-500", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
            <span className={cn("text-muted-foreground", compact ? "text-xs" : "text-sm")}>
              {compact ? "estimated savings:" : "Estimated savings:"}
            </span>
            <span className={cn("font-semibold text-emerald-500", compact ? "text-xs" : "text-sm")}>
              {formatCurrency(data.estimatedSavings)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
