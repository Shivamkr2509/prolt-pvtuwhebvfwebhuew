import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Bot, User, Clock, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface MarketOverrideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  todKey: string;
  marketType: string;
  todSlot: { key: string; label: string; range: string };
  pricing: {
    discomRate: number;
    marketAvg: number;
    userBid?: { price: number; volume: number };
    aiStrategy?: { price: number; volume: number };
  };
}

export function MarketOverrideModal({
  open,
  onOpenChange,
  todKey,
  marketType,
  todSlot,
  pricing,
}: MarketOverrideModalProps) {
  const userBid = pricing.userBid ?? { price: 0, volume: 0 };
  const aiStrategy = pricing.aiStrategy ?? { price: 0, volume: 0 };

  // Calculate savings delta
  const priceDelta = userBid.price - aiStrategy.price;
  const volumeDelta = aiStrategy.volume - userBid.volume;
  const estimatedSavings = (priceDelta * aiStrategy.volume * 1000).toFixed(0); // ₹ per day approx

  // Gate closure countdown (mock: next hour boundary)
  const [timeRemaining, setTimeRemaining] = useState("");

  useEffect(() => {
    if (!open) return;

    const updateCountdown = () => {
      const now = new Date();
      // Gate closure = next hour + 30 min buffer
      const gateClose = new Date(now);
      gateClose.setHours(gateClose.getHours() + 1, 30, 0, 0);
      const diff = gateClose.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining("00:00:00");
        return;
      }

      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(
        `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Optimization Alert
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {todSlot.key.toUpperCase()} {todSlot.label} · {todSlot.range} · {marketType}
          </p>
        </DialogHeader>

        {/* Gate Closure Timer */}
        <div className="flex items-center justify-center gap-2 py-2 rounded-md bg-muted/50 border border-border/40">
          <Clock className="w-4 h-4 text-amber-500" />
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground font-medium">Time to Gate Closure</span>
          <span className="text-sm font-bold font-mono tabular-nums text-foreground">{timeRemaining}</span>
        </div>

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-2 gap-3 mt-2">
          {/* Your Bid */}
          <div className="rounded-lg border border-border/50 p-3 bg-card">
            <div className="flex items-center gap-1.5 mb-3">
              <User className="w-4 h-4 text-muted-foreground" />
              <p className="text-xs font-semibold text-foreground">Your Bid</p>
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Price</p>
                <p className="text-lg font-bold font-mono tabular-nums text-foreground">₹{userBid.price.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Volume</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-foreground">{userBid.volume} MW</p>
              </div>
            </div>
          </div>

          {/* AI Strategy */}
          <div className="rounded-lg border-2 border-primary/30 p-3 bg-primary/5">
            <div className="flex items-center gap-1.5 mb-3">
              <Bot className="w-4 h-4 text-primary" />
              <p className="text-xs font-semibold text-primary">AI Strategy</p>
              <Badge variant="secondary" className="text-[8px] px-1 py-0 bg-primary/10 text-primary border-0 ml-auto">
                Recommended
              </Badge>
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Price</p>
                <p className="text-lg font-bold font-mono tabular-nums text-primary">₹{aiStrategy.price.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Volume</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-primary">{aiStrategy.volume} MW</p>
              </div>
            </div>
          </div>
        </div>

        {/* Delta / Savings callout */}
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 flex items-center gap-3">
          <ArrowRight className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
              Switching to AI could save you ₹{estimatedSavings}
            </p>
            <p className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
              ₹{priceDelta.toFixed(2)}/unit lower price · {volumeDelta.toFixed(1)} MW additional volume
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="flex-1"
          >
            Keep My Choice
          </Button>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Bot className="w-3.5 h-3.5 mr-1.5" />
            Revert to AI Strategy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
