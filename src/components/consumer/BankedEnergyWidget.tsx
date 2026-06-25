import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Wallet,
  Shield,
  TrendingUp,
  Zap,
  Calendar,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// ── Mock banked energy data ──
const BANKED_TOTAL_KWH = 12_450;
const CYCLE_DAY = 18;
const CYCLE_TOTAL = 30;
const BANKING_ROI = 34_200;
const SPOT_PROTECTION_ACTIVE = true;

// TOD-wise banked slots (simplified 4 TODs × 6 hourly blocks = 24 slots)
interface BankedSlot {
  todKey: string;
  hour: number;
  bankedKwh: number;
  boughtAt: number; // ₹/unit
  boughtDate: string;
  spotRate: number; // current spot ₹/unit
  isOffset: boolean; // whether this slot offsets a purchase
}

function generateBankedSlots(): BankedSlot[] {
  const tods = [
    { key: "tod1", startHr: 5, count: 6 },
    { key: "tod2", startHr: 11, count: 6 },
    { key: "tod3", startHr: 17, count: 6 },
    { key: "tod4", startHr: 23, count: 6 },
  ];

  const slots: BankedSlot[] = [];
  const dates = ["Feb 12", "Feb 15", "Feb 18", "Feb 22", "Mar 01", "Mar 03"];

  for (const tod of tods) {
    for (let i = 0; i < tod.count; i++) {
      const hr = (tod.startHr + i) % 24;
      const hasBanked = Math.random() > 0.4;
      const boughtAt = +(2.5 + Math.random() * 3).toFixed(2);
      const spotRate = +(4.0 + Math.random() * 4.5).toFixed(2);
      slots.push({
        todKey: tod.key,
        hour: hr,
        bankedKwh: hasBanked ? Math.floor(100 + Math.random() * 400) : 0,
        boughtAt: hasBanked ? boughtAt : 0,
        boughtDate: dates[Math.floor(Math.random() * dates.length)],
        spotRate,
        isOffset: hasBanked && spotRate > boughtAt + 1,
      });
    }
  }
  return slots;
}

const TOD_LABELS: Record<string, { label: string; color: string }> = {
  tod1: { label: "TOD-1 Morning", color: "hsl(var(--primary))" },
  tod2: { label: "TOD-2 Solar", color: "hsl(142 55% 40%)" },
  tod3: { label: "TOD-3 Evening", color: "hsl(0 72% 51%)" },
  tod4: { label: "TOD-4 Night", color: "hsl(var(--muted-foreground))" },
};

export function BankedEnergyWidget() {
  const navigate = useNavigate();
  const slots = useMemo(() => generateBankedSlots(), []);
  const [flashOffset, setFlashOffset] = useState(false);

  // Simulate a "Purchase Offset" notification every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      const offsetSlots = slots.filter((s) => s.isOffset);
      if (offsetSlots.length > 0) {
        const slot = offsetSlots[Math.floor(Math.random() * offsetSlots.length)];
        const saved = ((slot.spotRate - slot.boughtAt) * slot.bankedKwh).toFixed(0);
        toast.success("Purchase Offset", {
          description: `Banked energy at ₹${slot.boughtAt}/unit offset spot at ₹${slot.spotRate}/unit — Saved ₹${saved}`,
          duration: 5000,
        });
        setFlashOffset(true);
        setTimeout(() => setFlashOffset(false), 2000);
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, [slots]);

  const cycleProgress = (CYCLE_DAY / CYCLE_TOTAL) * 100;
  const daysRemaining = CYCLE_TOTAL - CYCLE_DAY;
  const totalOffsetSlots = slots.filter((s) => s.isOffset).length;

  return (
    <Card className={cn(
      "border-border/50 bg-card/80 backdrop-blur-sm shadow-sm transition-all",
      flashOffset && "shadow-[0_0_16px_-4px_hsl(var(--primary)/0.4)]"
    )}>
      <CardHeader className="pb-2 px-4 pt-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-amber-500" />
            <span className="text-foreground">Banked Energy</span>
          </CardTitle>
          <Badge variant="outline" className="text-[8px] px-1 py-0 border-amber-500/40 text-amber-600 dark:text-amber-400 gap-0.5">
            <Calendar className="w-2.5 h-2.5" />
            Day {CYCLE_DAY}/{CYCLE_TOTAL}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-3 space-y-3">
        {/* Digital Wallet Display */}
        <div className="rounded-lg bg-gradient-to-br from-amber-500/10 via-amber-400/5 to-transparent border border-amber-500/20 p-3 text-center">
          <p className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">Total Banked Energy</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {BANKED_TOTAL_KWH.toLocaleString()}
            <span className="text-sm font-normal text-muted-foreground ml-1">kWh</span>
          </p>
        </div>

        {/* Cycle Progress */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-[9px] text-muted-foreground">Cycle Progress</p>
            <p className="text-[9px] font-medium text-foreground font-mono">{daysRemaining}d remaining</p>
          </div>
          <Progress value={cycleProgress} className="h-1.5" />
        </div>

        {/* Utilization Heatmap */}
        <div>
          <p className="text-[9px] text-muted-foreground uppercase tracking-wide font-semibold mb-1.5">Utilization Heatmap</p>
          <TooltipProvider delayDuration={100}>
            <div className="space-y-1.5">
              {Object.entries(TOD_LABELS).map(([todKey, { label, color }]) => {
                const todSlots = slots.filter((s) => s.todKey === todKey);
                return (
                  <div key={todKey}>
                    <p className="text-[8px] font-medium text-muted-foreground mb-0.5">{label}</p>
                    <div className="flex gap-0.5">
                      {todSlots.map((slot, idx) => (
                        <Tooltip key={idx}>
                          <TooltipTrigger asChild>
                            <div
                              className={cn(
                                "flex-1 h-5 rounded-sm transition-all cursor-pointer",
                                slot.bankedKwh === 0 && "bg-muted/40 border border-border/20",
                                slot.bankedKwh > 0 && !slot.isOffset && "bg-amber-400/30 border border-amber-500/30",
                                slot.isOffset && "bg-amber-500/50 border border-amber-500/50 shadow-[0_0_4px_0px_hsl(45_90%_50%/0.3)]"
                              )}
                            />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-[10px] max-w-[200px]">
                            {slot.bankedKwh > 0 ? (
                              <div className="space-y-0.5">
                                <p className="font-semibold">{slot.hour}:00 — {slot.bankedKwh} kWh</p>
                                <p>Source: Bought at ₹{slot.boughtAt} on {slot.boughtDate}</p>
                                <p>Saved: ₹{((slot.spotRate - slot.boughtAt) * slot.bankedKwh / 1000).toFixed(1)}K vs Spot (₹{slot.spotRate})</p>
                                {slot.isOffset && <p className="text-amber-500 font-medium">⚡ Purchase Offset Active</p>}
                              </div>
                            ) : (
                              <p className="text-muted-foreground">{slot.hour}:00 — No banked energy</p>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </TooltipProvider>
          <div className="flex items-center gap-3 mt-1.5">
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm bg-muted/40 border border-border/20" />
              <span className="text-[7px] text-muted-foreground">Empty</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm bg-amber-400/30 border border-amber-500/30" />
              <span className="text-[7px] text-muted-foreground">Banked</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-sm bg-amber-500/50 border border-amber-500/50 shadow-[0_0_3px_0px_hsl(45_90%_50%/0.3)]" />
              <span className="text-[7px] text-muted-foreground">Offset ({totalOffsetSlots})</span>
            </div>
          </div>
        </div>

        {/* ROI Summary */}
        <div className="rounded-md border border-border/40 bg-muted/30 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <p className="text-[9px] text-muted-foreground">Banking ROI</p>
            </div>
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">₹{(BANKING_ROI / 1000).toFixed(1)}K</p>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-primary" />
              <p className="text-[9px] text-muted-foreground">Spot Rate Protection</p>
            </div>
            <Badge variant="secondary" className="text-[8px] px-1.5 py-0 bg-primary/10 text-primary border-0">
              {SPOT_PROTECTION_ACTIVE ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>

        {/* Footer link */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-[10px] h-7 text-primary hover:text-primary hover:bg-primary/5 gap-1"
          onClick={() => navigate("/reports")}
        >
          <Zap className="w-3 h-3" />
          Banking Strategy & Reports
          <ChevronRight className="w-3 h-3 ml-auto" />
        </Button>
      </CardContent>
    </Card>
  );
}
