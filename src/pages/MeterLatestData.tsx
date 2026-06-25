import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ProltLogo } from "@/components/ProltLogo";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip
} from "recharts";
import { 
  ArrowLeft, 
  CalendarIcon,
  TrendingUp
} from "lucide-react";

// Command types
type CommandType = "Instant" | "Billing" | "Load" | "Midnight";

// Parameter data structure
interface MeterParameter {
  id: string;
  obisCode: string;
  label: string;
  value: number;
  unit?: string;
}

// Mock data for each command type (based on reference images)
const instantParameters: MeterParameter[] = [
  { id: "inst_1", obisCode: "0-0-0-1-2-255", label: "Year", value: 2026 },
  { id: "inst_2", obisCode: "1-0-1-6-0-255", label: "MD Active KW Time", value: 2026 },
  { id: "inst_3", obisCode: "1-0-1-6-0-255-val", label: "MD Active KW", value: 1.778, unit: "kW" },
  { id: "inst_4", obisCode: "1-0-1-7-0-255", label: "ACTIVE POWER", value: 1.151, unit: "kW" },
  { id: "inst_5", obisCode: "1-0-3-7-0-255", label: "REACTIVE POWER", value: 0.321, unit: "kVAr" },
  { id: "inst_6", obisCode: "1-0-9-7-0-255", label: "APPARENT POWER", value: 1.195, unit: "kVA" },
  { id: "inst_7", obisCode: "1-0-32-7-0-255", label: "R VOLTAGE", value: 32.801, unit: "V" },
  { id: "inst_8", obisCode: "1-0-52-7-0-255", label: "Y VOLTAGE", value: 32.893, unit: "V" },
  { id: "inst_9", obisCode: "1-0-72-7-0-255", label: "B VOLTAGE", value: 33.108, unit: "V" },
  { id: "inst_10", obisCode: "1-0-33-7-0-255", label: "R PF", value: 0.969 },
  { id: "inst_11", obisCode: "1-0-53-7-0-255", label: "Y PF", value: 0.967 },
  { id: "inst_12", obisCode: "1-0-73-7-0-255", label: "B PF", value: 0.951 },
  { id: "inst_13", obisCode: "1-0-13-7-0-255", label: "AVG PF", value: 0.963 },
  { id: "inst_14", obisCode: "1-0-14-7-0-255", label: "FREQUENCY", value: 50.012, unit: "Hz" },
];

const billingParameters: MeterParameter[] = [
  { id: "bill_1", obisCode: "1-0-1-8-0-255", label: "Max Active Total kWH", value: 69171.363, unit: "kWh" },
  { id: "bill_2", obisCode: "1-0-3-8-0-255", label: "Reactive Energy Lag", value: 23099.941, unit: "kVArh" },
  { id: "bill_3", obisCode: "1-0-4-8-0-255", label: "Reactive Energy Lead kVArh", value: 44.091, unit: "kVArh" },
  { id: "bill_4", obisCode: "1-0-9-8-0-255", label: "Apparent energy KVAh", value: 73414.884, unit: "kVAh" },
  { id: "bill_5", obisCode: "1-0-1-6-0-255", label: "MD Active Import", value: 26.030, unit: "kW" },
  { id: "bill_6", obisCode: "1-0-9-6-0-255", label: "MD Apparent Import", value: 27.150, unit: "kVA" },
  { id: "bill_7", obisCode: "0-0-0-1-2-255", label: "Billing Date", value: 20260121 },
  { id: "bill_8", obisCode: "1-0-1-8-1-255", label: "TOD 1 Active Energy", value: 18542.125, unit: "kWh" },
  { id: "bill_9", obisCode: "1-0-1-8-2-255", label: "TOD 2 Active Energy", value: 29845.236, unit: "kWh" },
  { id: "bill_10", obisCode: "1-0-1-8-3-255", label: "TOD 3 Active Energy", value: 15421.852, unit: "kWh" },
  { id: "bill_11", obisCode: "1-0-1-8-4-255", label: "TOD 4 Active Energy", value: 5362.150, unit: "kWh" },
];

const loadParameters: MeterParameter[] = [
  { id: "load_1", obisCode: "1-0-32-24-0-255", label: "Average R Voltage", value: 32.984, unit: "V" },
  { id: "load_2", obisCode: "1-0-52-24-0-255", label: "Average Y Voltage", value: 32.854, unit: "V" },
  { id: "load_3", obisCode: "1-0-72-24-0-255", label: "Average B Voltage", value: 33.218, unit: "V" },
  { id: "load_4", obisCode: "1-0-31-24-0-255", label: "Current R-phase", value: 15.260, unit: "A" },
  { id: "load_5", obisCode: "1-0-51-24-0-255", label: "Current Y-phase", value: 14.850, unit: "A" },
  { id: "load_6", obisCode: "1-0-71-24-0-255", label: "Current B-phase", value: 15.120, unit: "A" },
  { id: "load_7", obisCode: "1-0-1-29-0-255", label: "Block Active Import", value: 1.245, unit: "kWh" },
  { id: "load_8", obisCode: "1-0-9-29-0-255", label: "Block Apparent Import", value: 1.312, unit: "kVAh" },
  { id: "load_9", obisCode: "1-0-3-29-0-255", label: "Block Reactive Lag", value: 0.421, unit: "kVArh" },
  { id: "load_10", obisCode: "1-0-4-29-0-255", label: "Block Reactive Lead", value: 0.012, unit: "kVArh" },
];

const midnightParameters: MeterParameter[] = [
  { id: "mid_1", obisCode: "1-0-1-8-0-255", label: "Active Energy", value: 69325.050, unit: "kWh" },
  { id: "mid_2", obisCode: "1-0-3-8-0-255", label: "Reactive Energy Lag", value: 23141.100, unit: "kVArh" },
  { id: "mid_3", obisCode: "1-0-8-8-0-255", label: "1-0-8-8-0-255", value: 70.080, unit: "kVArh" },
  { id: "mid_4", obisCode: "1-0-9-8-0-255", label: "Apparent Energy Import MVAh", value: 73292.340, unit: "kVAh" },
  { id: "mid_5", obisCode: "1-0-1-8-1-255", label: "TOD 1 Energy", value: 18620.450, unit: "kWh" },
  { id: "mid_6", obisCode: "1-0-1-8-2-255", label: "TOD 2 Energy", value: 29912.150, unit: "kWh" },
  { id: "mid_7", obisCode: "1-0-1-8-3-255", label: "TOD 3 Energy", value: 15485.240, unit: "kWh" },
  { id: "mid_8", obisCode: "1-0-1-8-4-255", label: "TOD 4 Energy", value: 5307.210, unit: "kWh" },
  { id: "mid_9", obisCode: "1-0-1-6-0-255", label: "MD Active Import", value: 25.850, unit: "kW" },
  { id: "mid_10", obisCode: "1-0-9-6-0-255", label: "MD Apparent Import", value: 26.980, unit: "kVA" },
];

const parametersByCommandType: Record<CommandType, MeterParameter[]> = {
  Instant: instantParameters,
  Billing: billingParameters,
  Load: loadParameters,
  Midnight: midnightParameters,
};

// Generate mock time series data for a parameter (seeded for consistency)
const generateMockChartData = (paramId: string, baseValue: number) => {
  const data = [];
  const now = new Date();
  // Use paramId to create consistent pseudo-random values
  const seed = paramId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    // Deterministic variance based on seed and index
    const variance = (Math.sin(seed + i) * 0.5) * baseValue * 0.1;
    data.push({
      date: format(date, "dd-MM"),
      value: Number((baseValue + variance).toFixed(3)),
    });
  }
  return data;
};

const chartColors = [
  "hsl(210, 100%, 55%)",  // Blue
  "hsl(160, 84%, 39%)",  // Green
  "hsl(25, 95%, 53%)",   // Orange
];

const MeterLatestData = () => {
  const navigate = useNavigate();
  const [commandType, setCommandType] = useState<CommandType>("Instant");
  const [selectedParams, setSelectedParams] = useState<Record<CommandType, string[]>>({
    Instant: [],
    Billing: [],
    Load: [],
    Midnight: []
  });
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(),
    to: new Date()
  });
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const currentParameters = parametersByCommandType[commandType];
  const currentSelected = selectedParams[commandType];

  const handleParamToggle = (paramId: string) => {
    setSelectedParams(prev => {
      const current = prev[commandType];
      if (current.includes(paramId)) {
        return { ...prev, [commandType]: current.filter(id => id !== paramId) };
      }
      if (current.length >= 3) {
        toast.error("Maximum 3 parameters can be selected per command type");
        return prev;
      }
      return { ...prev, [commandType]: [...current, paramId] };
    });
  };

  // Get selected parameters for charts with memoized chart data
  const selectedParamsData = useMemo(() => {
    return currentSelected
      .map(id => {
        const param = currentParameters.find(p => p.id === id);
        if (!param) return null;
        return {
          ...param,
          chartData: generateMockChartData(param.id, param.value)
        };
      })
      .filter(Boolean) as (MeterParameter & { chartData: { date: string; value: number }[] })[];
  }, [currentSelected, currentParameters]);

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="bg-background/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/prolt-meter-insights")}
            className="h-8 w-8"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <span className="text-muted-foreground hidden sm:inline">|</span>
          <h1 className="text-base font-medium text-foreground hidden sm:block">Get Latest Data</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </header>

      <main className="p-4 lg:p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Panel - Parameter Selection */}
          <div className="lg:col-span-5 space-y-4">
            {/* Command Type Selector */}
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Command Type</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={commandType} onValueChange={(val) => setCommandType(val as CommandType)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select command type" />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    <SelectItem value="Instant">Instant</SelectItem>
                    <SelectItem value="Billing">Billing</SelectItem>
                    <SelectItem value="Load">Load</SelectItem>
                    <SelectItem value="Midnight">Midnight</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Parameter Selection Table */}
            <Card className="border-border/40">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Select Parameters</CardTitle>
                  <span className="text-xs text-muted-foreground">
                    {currentSelected.length}/3 selected
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[450px] overflow-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background z-10">
                      <TableRow>
                        <TableHead className="text-xs font-semibold w-10"></TableHead>
                        <TableHead className="text-xs font-semibold">ObisCode / Label</TableHead>
                        <TableHead className="text-xs font-semibold text-right">Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentParameters.map((param, index) => {
                        const isSelected = currentSelected.includes(param.id);
                        const isDisabled = !isSelected && currentSelected.length >= 3;
                        return (
                          <TableRow 
                            key={param.id} 
                            className={`cursor-pointer hover:bg-muted/30 ${index % 2 === 0 ? 'bg-muted/10' : ''} ${isSelected ? 'bg-primary/10' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!isDisabled) {
                                handleParamToggle(param.id);
                              }
                            }}
                          >
                            <TableCell className="py-2" onClick={(e) => e.stopPropagation()}>
                              <Checkbox 
                                checked={isSelected} 
                                onCheckedChange={() => handleParamToggle(param.id)}
                                disabled={isDisabled}
                              />
                            </TableCell>
                            <TableCell className="py-2">
                              <div className="space-y-0.5">
                                <p className="text-xs text-muted-foreground font-mono">{param.obisCode}</p>
                                <p className="text-sm font-medium text-primary">{param.label}</p>
                              </div>
                            </TableCell>
                            <TableCell className="py-2 text-right">
                              <span className="text-sm font-semibold tabular-nums">{param.value}</span>
                              {param.unit && <span className="text-xs text-muted-foreground ml-1">{param.unit}</span>}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Graphs */}
          <div className="lg:col-span-7 space-y-4">
            {/* Date Range Picker */}
            <Card className="border-border/40">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Date Range</Label>
                  <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className="gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        {dateRange?.from ? (
                          dateRange.to ? (
                            <span className="text-sm">
                              {format(dateRange.from, "dd-MM-yyyy")} - {format(dateRange.to, "dd-MM-yyyy")}
                            </span>
                          ) : (
                            <span className="text-sm">{format(dateRange.from, "dd-MM-yyyy")}</span>
                          )
                        ) : (
                          <span className="text-sm">Select Date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-background z-50" align="end">
                      <Calendar
                        mode="range"
                        selected={dateRange}
                        onSelect={(range) => {
                          setDateRange(range);
                          if (range?.from && range?.to) {
                            setDatePickerOpen(false);
                          }
                        }}
                        numberOfMonths={2}
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </CardContent>
            </Card>

            {/* Charts */}
            {selectedParamsData.length === 0 ? (
              <Card className="border-border/40">
                <CardContent className="p-8 text-center">
                  <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">Select up to 3 parameters from the table to view their trends</p>
                </CardContent>
              </Card>
            ) : (
              selectedParamsData.map((param, idx) => (
                <Card key={param.id} className="border-border/40">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <span 
                        className="w-2.5 h-2.5 rounded-full" 
                        style={{ backgroundColor: chartColors[idx] }}
                      />
                      {param.label}
                      {param.unit && <span className="text-xs text-muted-foreground">({param.unit})</span>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <ResponsiveContainer width="100%" height={150}>
                      <LineChart data={param.chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                          stroke="hsl(var(--border))"
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis 
                          tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                          stroke="hsl(var(--border))"
                          domain={['auto', 'auto']}
                          axisLine={false}
                          tickLine={false}
                          width={50}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px"
                          }}
                          labelStyle={{ color: "hsl(var(--foreground))" }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke={chartColors[idx]}
                          dot={{ r: 3, fill: chartColors[idx] }}
                          strokeWidth={2}
                          strokeDasharray="5 5"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MeterLatestData;
