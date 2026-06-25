import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, ChevronRight, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveMeterData } from "@/hooks/useLiveMeterData";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";

interface LiveMeterKPIWidgetProps {
  liveData: LiveMeterData | null;
  onClick?: () => void;
}

interface PhaseRowProps {
  label: string;
  voltage: number;
  current: number;
  borderColor: string;
}

function PhaseRow({ label, voltage, current, borderColor }: PhaseRowProps) {
  return (
    <div className={cn("bg-muted/20 rounded-sm px-2.5 py-1.5 border-l-4", borderColor)}>
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{label}</span>
        <div className="flex items-center gap-4">
          <span className="text-xs font-semibold tabular-nums">{voltage.toFixed(1)} <span className="text-[10px] text-muted-foreground font-normal">V</span></span>
          <span className="text-xs font-semibold tabular-nums">{current.toFixed(2)} <span className="text-[10px] text-muted-foreground font-normal">A</span></span>
        </div>
      </div>
    </div>
  );
}

export function LiveMeterKPIWidget({ liveData, onClick }: LiveMeterKPIWidgetProps) {
  const navigate = useNavigate();

  if (!liveData) {
    return (
      <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-primary" />
              Live Status
            </span>
            <Badge variant="secondary" className="bg-muted text-muted-foreground text-[10px] px-1.5">
              Loading...
            </Badge>
          </div>
          <div className="flex flex-col items-center justify-center py-6">
            <div className="animate-pulse flex flex-col items-center gap-2">
              <div className="h-6 w-16 bg-muted rounded" />
              <div className="h-3 w-12 bg-muted rounded" />
            </div>
            <p className="text-[10px] text-muted-foreground mt-2">Loading meter data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate("/prolt-meter-insights");
  };

  return (
    <Card 
      className={cn(
        "border-border/40 bg-card/50 backdrop-blur-sm cursor-pointer transition-all hover:shadow-md hover:border-primary/30",
        liveData.isActive && "border-primary/20"
      )}
      onClick={onClick}
    >
      <CardContent className="p-3 space-y-2.5">
        {/* Header: Title + Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-primary" />
            Live Status
          </span>
          {liveData.isActive ? (
            <Badge variant="secondary" className="bg-primary/15 text-primary text-[10px] px-1.5 gap-1">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
              </span>
              Active
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-destructive/15 text-destructive text-[10px] px-1.5 gap-1">
              <WifiOff className="w-2.5 h-2.5" />
              Inactive
            </Badge>
          )}
        </div>

        {/* Phase Analytics */}
        <div className="space-y-1.5">
          <PhaseRow 
            label="PHASE R" 
            voltage={liveData.voltageR} 
            current={liveData.currentR} 
            borderColor="border-l-red-500"
          />
          <PhaseRow 
            label="PHASE Y" 
            voltage={liveData.voltageY} 
            current={liveData.currentY} 
            borderColor="border-l-yellow-500"
          />
          <PhaseRow 
            label="PHASE B" 
            voltage={liveData.voltageB} 
            current={liveData.currentB} 
            borderColor="border-l-blue-500"
          />
        </div>

        {/* Frequency + Power Factor Row */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-muted/20 rounded-sm px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">Frequency</span>
            <span className="text-xs font-semibold tabular-nums flex items-center gap-1">
              <Zap className="w-2.5 h-2.5 text-primary" />
              {liveData.frequency.toFixed(1)} Hz
            </span>
          </div>
          <div className="bg-muted/20 rounded-sm px-2.5 py-1.5 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">PF</span>
            <span className="text-xs font-semibold tabular-nums flex items-center gap-1">
              <Zap className="w-2.5 h-2.5 text-primary" />
              {liveData.powerFactor.toFixed(3)}
            </span>
          </div>
        </div>

        {/* Total Power Section - Equal sizing */}
        <div className="border border-border/30 rounded-md p-2 bg-muted/10">
          <p className="text-[9px] font-medium text-muted-foreground uppercase tracking-wide text-center mb-2">Total Power</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-muted/20 rounded px-1.5 py-1.5">
              <p className="text-sm font-bold tabular-nums">{liveData.loadKW.toFixed(1)}</p>
              <p className="text-[9px] text-muted-foreground">kW</p>
            </div>
            <div className="bg-muted/20 rounded px-1.5 py-1.5">
              <p className="text-sm font-bold tabular-nums">{liveData.loadKVA.toFixed(1)}</p>
              <p className="text-[9px] text-muted-foreground">kVA</p>
            </div>
            <div className="bg-muted/20 rounded px-1.5 py-1.5">
              <p className="text-sm font-bold tabular-nums">{liveData.loadKVAr.toFixed(1)}</p>
              <p className="text-[9px] text-muted-foreground">kVAr</p>
            </div>
          </div>
        </div>

        {/* View Full Details Button */}
        <Button 
          variant="outline" 
          size="sm" 
          className="w-full text-xs gap-1 h-7"
          onClick={handleViewDetails}
        >
          View Full Details
          <ChevronRight className="w-3 h-3" />
        </Button>
      </CardContent>
    </Card>
  );
}
