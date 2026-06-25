import { Card } from "@/components/ui/card";
import { OARecommendation } from "./types";
import { ArrowDown, TrendingDown } from "lucide-react";

interface OARecommendationsCardProps {
  data: OARecommendation[];
}

export function OARecommendationsCard({ data }: OARecommendationsCardProps) {
  // Take top 4 recommendations
  const topRecommendations = data.slice(0, 4);

  return (
    <Card className="p-4 bg-card border-border/40">
      <div className="mb-4">
        <h3 className="font-semibold text-foreground">OA Recommendations</h3>
        <p className="text-xs text-muted-foreground">Best slots to buy power today</p>
      </div>

      <div className="space-y-3">
        {topRecommendations.map((rec) => (
          <div
            key={rec.id}
            className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm">{rec.timeSlot}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {rec.suggestedQuantity} MWh @ ₹{rec.expectedPrice.toLocaleString()}/MWh
                </p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-emerald-500">
                  <TrendingDown className="w-3 h-3" />
                  <span className="text-sm font-semibold">₹{rec.savingsAmount.toLocaleString()}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {rec.savingsPercent}% cheaper
                </p>
              </div>
            </div>
            
            {/* Price comparison bar */}
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full"
                  style={{ width: `${(rec.expectedPrice / rec.discomPrice) * 100}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground">
                vs ₹{rec.discomPrice.toLocaleString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
        <p className="text-xs text-center text-muted-foreground">
          <span className="text-primary font-medium">Prolt analyzes</span> your usage and market conditions to suggest the best time to buy power
        </p>
      </div>
    </Card>
  );
}
