import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const SAMPLE_DATA = [
  { month: "Jul 2025", units: 310450, demand: 920 },
  { month: "Aug 2025", units: 325815, demand: 940 },
  { month: "Sep 2025", units: 318200, demand: 935 },
  { month: "Oct 2025", units: 342100, demand: 955 },
  { month: "Nov 2025", units: 328900, demand: 945 },
  { month: "Dec 2025", units: 334680, demand: 960 },
];

export function HistoricalConsumption() {
  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" />
          Last 6 Months Consumption
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Is consumption increasing or decreasing?
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Chart */}
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={SAMPLE_DATA}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={10} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
              }}
              formatter={(value: number) => [`${value.toLocaleString()} kWh`, "Units"]}
            />
            <Line
              type="monotone"
              dataKey="units"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={{ fill: "hsl(var(--primary))", r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>

        {/* Table */}
        <div className="rounded-lg border border-border/40 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Month</TableHead>
                <TableHead className="text-xs text-right">Recorded Demand (kVA)</TableHead>
                <TableHead className="text-xs text-right">Consumption (kWh)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SAMPLE_DATA.map((row) => (
                <TableRow key={row.month}>
                  <TableCell className="text-sm font-medium">{row.month}</TableCell>
                  <TableCell className="text-sm text-right">{row.demand.toLocaleString()}</TableCell>
                  <TableCell className="text-sm text-right">{row.units.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
