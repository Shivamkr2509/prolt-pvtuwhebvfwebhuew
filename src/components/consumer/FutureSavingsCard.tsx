import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Sparkles, Zap } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, XAxis, Tooltip, Cell } from "recharts";
import { FutureSavingsData } from "./types";
import { cn } from "@/lib/utils";

interface FutureSavingsCardProps {
  data: FutureSavingsData;
  usesOpenAccess?: boolean;
  compact?: boolean;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-lg text-sm">
      <p className="font-medium">{d.day}</p>
      <p className="text-emerald-500">₹{d.savingsRs.toLocaleString()} savings</p>
    </div>
  );
};

export function FutureSavingsCard({ data, usesOpenAccess = true, compact = false }: FutureSavingsCardProps) {
  const formatCurrency = (amount: number): string => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(2)}L`;
    }
    if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(1)}k`;
    }
    return `₹${amount.toFixed(0)}`;
  };

  // Find max for highlighting
  const maxSavings = Math.max(...data.dailyForecast.map(d => d.savingsRs));

  return (
    <Card className={cn(
      "border-border/50 bg-gradient-to-br from-sky-500/5 via-card to-card hover:shadow-lg transition-shadow",
      compact && "h-full"
    )}>
      <CardHeader className={cn("pb-2", compact && "pb-1 pt-3 px-3")}>
        <CardTitle className={cn(
          "flex items-center gap-2 font-semibold",
          compact ? "text-sm" : "text-base"
        )}>
          <div className={cn("rounded-lg bg-sky-500/10", compact ? "p-1.5" : "p-2")}>
            <Sparkles className={cn("text-sky-500", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          </div>
          <span className="truncate">Future Savings</span>
          {!usesOpenAccess && (
            <Badge variant="outline" className={cn(
              "ml-auto bg-amber-500/10 text-amber-600 border-amber-500/30",
              compact ? "text-[10px] px-1.5" : "text-xs"
            )}>
              <Zap className="w-2.5 h-2.5 mr-0.5" />
              With OA
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className={cn("space-y-4", compact && "space-y-2 px-3 pb-3")}>
        {/* Non-OA tagline - compact version */}
        {!usesOpenAccess && (
          <p className={cn(
            "text-amber-600 bg-amber-500/10 rounded-md border border-amber-500/20",
            compact ? "text-[10px] px-1.5 py-1" : "text-xs px-2 py-1.5"
          )}>
            💡 {compact ? "Switch to OA" : "Potential savings if you switch to Open Access"}
          </p>
        )}

        {/* Main potential amount */}
        <div>
          <p className={cn("font-bold text-sky-500", compact ? "text-2xl" : "text-3xl")}>
            {formatCurrency(data.potentialSavings)}
          </p>
          <p className={cn("text-muted-foreground", compact ? "text-xs mt-0.5" : "text-sm mt-1")}>
            {usesOpenAccess ? 'potential savings in next 7 days' : 'possible with OA'}
          </p>
        </div>

        {/* Percent reduction */}
        <div className="flex items-center gap-2">
          <TrendingUp className={cn("text-sky-500", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          <span className={cn("font-medium text-sky-500", compact ? "text-xs" : "text-sm")}>
            {data.percentReduction}% savings expected
          </span>
        </div>

        {/* Mini bar chart - smaller in compact mode */}
        <div className="pt-1">
          <ResponsiveContainer width="100%" height={compact ? 50 : 80}>
            <BarChart data={data.dailyForecast} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: compact ? 8 : 10, fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }} />
              <Bar dataKey="savingsRs" radius={[4, 4, 0, 0]}>
                {data.dailyForecast.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`}
                    fill={entry.savingsRs === maxSavings ? 'hsl(199, 89%, 48%)' : 'hsl(199, 89%, 48%, 0.4)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
