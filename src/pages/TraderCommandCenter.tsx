import { useState, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useBiddingEngine } from "@/contexts/BiddingEngineContext";
import { EmergencyOverrideModal } from "@/components/trader/EmergencyOverrideModal";
import type { Slot96 } from "@/components/trader/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft, Zap, Lock, AlertTriangle } from "lucide-react";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

// TOD boundaries (IST standard 4 TODs)
const TOD_RANGES = [
  { label: "TOD-1 (00:00–06:00)", start: 0, end: 23 },
  { label: "TOD-2 (06:00–10:00)", start: 24, end: 39 },
  { label: "TOD-3 (10:00–18:00)", start: 40, end: 71 },
  { label: "TOD-4 (18:00–00:00)", start: 72, end: 95 },
];

function isRedFlagged(slot: Slot96): boolean {
  if (!slot.is_manual_override) return false;
  const dev = Math.abs((slot.proposed_bid_price - slot.ai_price_forecast) / slot.ai_price_forecast);
  return dev > 0.2;
}

export default function TraderCommandCenter() {
  const navigate = useNavigate();
  const { allSlots, draftMode, customerApproved, toggleDraft, updateSlot } = useBiddingEngine();
  const slots = allSlots.filter((s) => s.day === "today");
  const [emergencySlot, setEmergencySlot] = useState<Slot96 | null>(null);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  // Price range for heatmap
  const prices = useMemo(() => slots.map((s) => s.ai_price_forecast), [slots]);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const rangeP = maxP - minP || 1;

  function heatmapBg(price: number): string {
    const pct = (price - minP) / rangeP;
    if (pct > 0.7) return "hsla(var(--warning), 0.2)";
    if (pct < 0.3) return "hsla(var(--success), 0.15)";
    return "transparent";
  }

  // TOD summary cards
  const todSummaries = TOD_RANGES.map((tod) => {
    const todSlots = slots.slice(tod.start, tod.end + 1);
    const totalVol = todSlots.reduce((s, sl) => s + sl.proposed_bid_vol, 0);
    const avgPrice = todSlots.reduce((s, sl) => s + sl.proposed_bid_price, 0) / todSlots.length;
    const overrides = todSlots.filter((s) => s.is_manual_override).length;
    return { ...tod, totalVol: totalVol.toFixed(1), avgPrice: avgPrice.toFixed(2), overrides };
  });

  const isLocked = customerApproved;

  const handleCellEdit = (index: number, field: "proposed_bid_vol" | "proposed_bid_price", val: string) => {
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0) updateSlot("today", index, field, +num.toFixed(2));
  };

  const focusRow = (index: number) => {
    const el = inputRefs.current.get(`vol-${index}`);
    el?.focus();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 max-w-[1600px] mx-auto">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/trader-dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <ProltLogo />
            <span className="text-lg font-semibold hidden sm:inline">96-Slot Command Center</span>
          </div>
          <div className="flex items-center gap-4">
            {isLocked && (
              <Badge variant="default" className="gap-1">
                <Lock className="h-3 w-3" /> Customer Approved
              </Badge>
            )}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Draft</span>
              <Switch checked={!draftMode} onCheckedChange={toggleDraft} disabled={isLocked} />
              <span className="text-sm font-medium">{draftMode ? "Draft" : "Live"}</span>
              {!draftMode && <Zap className="h-4 w-4 text-warning animate-pulse" />}
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 space-y-4">
        {/* TOD Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {todSummaries.map((tod) => (
            <Card key={tod.label} className="p-3">
              <p className="text-xs text-muted-foreground font-medium">{tod.label}</p>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-lg font-semibold font-mono">{tod.totalVol} MW</span>
                <span className="text-sm text-muted-foreground font-mono">₹{tod.avgPrice}/MWh</span>
              </div>
              {tod.overrides > 0 && (
                <p className="text-xs text-secondary mt-1">{tod.overrides} manual override(s)</p>
              )}
            </Card>
          ))}
        </div>

        {/* 96-Slot Grid */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Schedule — 96 Slots</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <ScrollArea className="max-h-[600px]">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow>
                      <TableHead className="w-12 text-center">#</TableHead>
                      <TableHead className="w-[120px]">Time</TableHead>
                      <TableHead className="text-right">Load (MW)</TableHead>
                      <TableHead className="text-right">Price Forecast</TableHead>
                      <TableHead className="text-right">Bid Vol</TableHead>
                      <TableHead className="text-right">Bid Price</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {slots.map((slot) => {
                      const flagged = isRedFlagged(slot);
                      return (
                        <TableRow
                          key={slot.index}
                          className={cn(
                            "transition-colors",
                            flagged && "bg-destructive/5 cursor-pointer",
                            slot.is_manual_override && !flagged && "bg-secondary/5"
                          )}
                          onClick={
                            flagged
                              ? () => {
                                  setEmergencySlot(slot);
                                  setEmergencyOpen(true);
                                }
                              : undefined
                          }
                        >
                          <TableCell className="text-center text-xs text-muted-foreground font-mono">
                            {slot.index}
                          </TableCell>
                          <TableCell className="font-mono text-sm">{slot.time_window}</TableCell>
                          <TableCell className="text-right font-mono text-sm">
                            {slot.load_forecast_mw}
                          </TableCell>
                          <TableCell
                            className="text-right font-mono text-sm"
                            style={{ backgroundColor: heatmapBg(slot.ai_price_forecast) }}
                          >
                            ₹{slot.ai_price_forecast}
                          </TableCell>
                          <TableCell className="text-right p-1">
                            <Input
                              ref={(el) => {
                                if (el) inputRefs.current.set(`vol-${slot.index}`, el);
                              }}
                              type="number"
                              step="0.01"
                              className={cn(
                                "h-7 w-20 text-right font-mono text-sm ml-auto",
                                slot.is_manual_override && "border-2 border-secondary"
                              )}
                              value={slot.proposed_bid_vol}
                              disabled={isLocked}
                              onChange={(e) =>
                                handleCellEdit(slot.index, "proposed_bid_vol", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell className="text-right p-1">
                            <Input
                              type="number"
                              step="0.01"
                              className={cn(
                                "h-7 w-20 text-right font-mono text-sm ml-auto",
                                slot.is_manual_override && "border-2 border-secondary"
                              )}
                              value={slot.proposed_bid_price}
                              disabled={isLocked}
                              onChange={(e) =>
                                handleCellEdit(slot.index, "proposed_bid_price", e.target.value)
                              }
                            />
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={
                                slot.status === "Confirmed"
                                  ? "default"
                                  : slot.status === "Hedged"
                                  ? "secondary"
                                  : "outline"
                              }
                              className="text-xs"
                            >
                              {slot.status}
                              {flagged && <AlertTriangle className="h-3 w-3 ml-1 text-destructive" />}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      </main>

      <EmergencyOverrideModal
        open={emergencyOpen}
        onOpenChange={setEmergencyOpen}
        slot={emergencySlot}
        onManualEntry={() => emergencySlot && focusRow(emergencySlot.index)}
      />
    </div>
  );
}
