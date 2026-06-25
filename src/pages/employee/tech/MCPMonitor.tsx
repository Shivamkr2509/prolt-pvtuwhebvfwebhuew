import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, Download, Upload, AlertTriangle } from "lucide-react";
import { getMCPSlots } from "@/lib/techMockData";
import { toast } from "sonner";

const MCPMonitor = () => {
  const [date, setDate] = useState("2026-02-11");
  const slots = useMemo(() => getMCPSlots(date), [date]);

  const gapCount = slots.filter((s) => s.price === null).length;

  // Split into 4 columns of 24 rows each
  const columns = [
    slots.slice(0, 24),
    slots.slice(24, 48),
    slots.slice(48, 72),
    slots.slice(72, 96),
  ];

  const handleUpload = () => {
    toast.success("MCP CSV uploaded successfully", { description: "Missing slots have been filled." });
  };

  const handleDownload = () => {
    const header = "Slot,Time,Price (Rs/kWh)\n";
    const rows = slots.map((s) => `${s.slot},${s.time},${s.price ?? "MISSING"}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mcp_${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">OA MCP Monitor</h1>
          <p className="text-sm text-muted-foreground mt-1">96-slot Market Clearing Prices · 15-min intervals</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-9 h-9 w-44 text-sm"
            />
          </div>
          <Button variant="outline" size="sm" onClick={handleUpload} className="gap-1.5">
            <Upload className="w-3.5 h-3.5" /> Upload MCP
          </Button>
          <Button size="sm" onClick={handleDownload} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground">
            <Download className="w-3.5 h-3.5" /> Download CSV
          </Button>
        </div>
      </div>

      {gapCount > 0 && (
        <Card className="p-3 border-destructive/40 bg-destructive/5 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-destructive" />
          <span className="text-sm text-destructive font-medium">{gapCount} data gap{gapCount > 1 ? "s" : ""} detected</span>
          <span className="text-xs text-muted-foreground">— Use "Upload MCP" to fill missing slots</span>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {columns.map((col, ci) => (
          <Card key={ci} className="bg-card/80 border-border/40 overflow-hidden">
            <div className="px-3 py-2 border-b border-border/40">
              <span className="text-xs font-semibold text-muted-foreground">
                Slots {ci * 24 + 1}–{(ci + 1) * 24}
              </span>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs py-1.5 w-10">#</TableHead>
                  <TableHead className="text-xs py-1.5">Time</TableHead>
                  <TableHead className="text-xs py-1.5 text-right">₹/kWh</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {col.map((s) => (
                  <TableRow
                    key={s.slot}
                    className={s.price === null ? "bg-destructive/10" : ""}
                  >
                    <TableCell className="text-xs tabular-nums py-1 text-muted-foreground">{s.slot}</TableCell>
                    <TableCell className="text-xs py-1 font-mono">{s.time}</TableCell>
                    <TableCell className="text-xs py-1 text-right tabular-nums">
                      {s.price !== null ? (
                        <span className="text-foreground">{s.price.toFixed(2)}</span>
                      ) : (
                        <Badge variant="outline" className="text-[10px] bg-destructive/15 text-destructive border-destructive/30 px-1.5 py-0">
                          MISSING
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default MCPMonitor;
