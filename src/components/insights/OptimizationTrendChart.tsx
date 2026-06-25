import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Generate daily blended rate data for the current month
// Using a realistic sine+noise pattern
function generateDailyRateData() {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const today = now.getDate();

  // Monthly constants (mock values)
  const monthlyDiscomBill = 450000; // ₹4.5L
  const monthlyOaUnits = 85000;     // kWh
  const monthlyDiscomUnits = 45000; // kWh
  const avgOaRate = 3.8;            // ₹/kWh

  const data = [];
  for (let d = 1; d <= daysInMonth; d++) {
    if (d > today) break; // don't show future days

    // Add sine wave variation + small random noise for OA rate
    const sineVariation = Math.sin((d / daysInMonth) * Math.PI * 2) * 0.15;
    const noise = (Math.random() - 0.5) * 0.12;
    const dailyOaRate = avgOaRate * (1 + sineVariation + noise);

    const oaUnitsDay = monthlyOaUnits / daysInMonth;
    const discomUnitsDay = monthlyDiscomUnits / daysInMonth;
    const oaCostDay = dailyOaRate * oaUnitsDay;
    const discomCostDay = monthlyDiscomBill / daysInMonth;

    const totalCostDay = oaCostDay + discomCostDay;
    const totalUnitsDay = oaUnitsDay + discomUnitsDay;
    const dailyBlendedRate = totalUnitsDay > 0 ? totalCostDay / totalUnitsDay : 0;

    data.push({
      day: d,
      rate: parseFloat(dailyBlendedRate.toFixed(2)),
    });
  }
  return data;
}

const DAILY_DATA = generateDailyRateData();

const OA_GREEN = "hsl(142, 55%, 40%)";

export function OptimizationTrendChart() {
  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-accent" />
          Daily Blended Rate Trend
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Daily effective energy rate for this billing period
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={DAILY_DATA} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                label={{ value: "Day of Month", position: "insideBottom", offset: -2, fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                tickFormatter={(v) => `₹${v}`}
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                width={48}
                domain={[4, 8]}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
                formatter={(value: number) => [`₹${value.toFixed(2)}/kWh`, "Blended Rate"]}
                labelFormatter={(label) => `Day ${label}`}
              />
              <Line
                type="monotone"
                dataKey="rate"
                name="Daily Blended Rate"
                stroke={OA_GREEN}
                strokeWidth={2.5}
                dot={{ r: 3, fill: OA_GREEN }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="w-3 h-3 rounded-full inline-block flex-shrink-0" style={{ backgroundColor: OA_GREEN }} />
          <p className="text-xs text-muted-foreground">
            Daily Blended Rate = (OA Cost + DISCOM Cost) ÷ Total Consumption. Lower values indicate more efficient procurement days.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
