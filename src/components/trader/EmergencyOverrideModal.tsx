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
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, Bot, Clock, Pencil } from "lucide-react";
import type { Slot96 } from "@/components/trader/types";
import { useBiddingEngine } from "@/contexts/BiddingEngineContext";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slot: Slot96 | null;
  onManualEntry: () => void;
}

export function EmergencyOverrideModal({ open, onOpenChange, slot, onManualEntry }: Props) {
  const { revertToAI } = useBiddingEngine();
  const [countdown, setCountdown] = useState("");

  useEffect(() => {
    if (!open) return;
    // T-15 mock: 15 minutes from now
    const gate = Date.now() + 15 * 60 * 1000;
    const tick = () => {
      const diff = Math.max(0, gate - Date.now());
      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [open]);

  if (!slot) return null;

  const userCost = slot.proposed_bid_price * slot.proposed_bid_vol * 1000;
  const aiCost = slot.ai_price_forecast * slot.load_forecast_mw * 1000;
  const maxCost = Math.max(userCost, aiCost, 1);
  const deviation = Math.abs(
    ((slot.proposed_bid_price - slot.ai_price_forecast) / slot.ai_price_forecast) * 100
  ).toFixed(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Emergency Override — Slot {slot.index}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Time window & countdown */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Time Window</p>
              <p className="font-mono text-lg font-semibold">{slot.time_window}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground flex items-center gap-1 justify-end">
                <Clock className="h-3.5 w-3.5" /> RTM Gate Closes
              </p>
              <p className="font-mono text-2xl font-bold text-destructive">{countdown}</p>
            </div>
          </div>

          {/* Deviation badge */}
          <div className="flex items-center gap-2">
            <Badge variant="destructive">{deviation}% Price Deviation</Badge>
            <span className="text-xs text-muted-foreground">from AI recommendation</span>
          </div>

          {/* Side-by-side cost comparison */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Your Bid Cost</p>
              <p className="text-lg font-semibold font-mono">₹{userCost.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
              <Progress value={(userCost / maxCost) * 100} className="h-2.5 [&>div]:bg-destructive" />
              <p className="text-xs text-muted-foreground">
                {slot.proposed_bid_vol} MW × ₹{slot.proposed_bid_price}/MWh
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium flex items-center gap-1">
                <Bot className="h-3.5 w-3.5 text-secondary" /> AI Bid Cost
              </p>
              <p className="text-lg font-semibold font-mono text-secondary">₹{aiCost.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</p>
              <Progress value={(aiCost / maxCost) * 100} className="h-2.5 [&>div]:bg-secondary" />
              <p className="text-xs text-muted-foreground">
                {slot.load_forecast_mw} MW × ₹{slot.ai_price_forecast}/MWh
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="secondary"
            onClick={() => {
              onOpenChange(false);
              onManualEntry();
            }}
          >
            <Pencil className="h-4 w-4 mr-1" /> Manual Entry
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              revertToAI("today", slot.index);
              onOpenChange(false);
            }}
          >
            <Bot className="h-4 w-4 mr-1" /> Approve AI Emergency Bid
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
