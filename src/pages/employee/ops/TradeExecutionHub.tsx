import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getOpsRoleData, MOCK_TRADE_RECORDS, getVisibleOpsTickets } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { Zap, CheckCircle, Clock } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";

const TradeExecutionHub = () => {
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { oaTickets } = useOpsTickets();
  const trades = MOCK_TRADE_RECORDS.filter(t => opsRole === "ptp_state_head" ? t.state === assignedState : true);
  const tickets = getVisibleOpsTickets(oaTickets, opsRole, employeeId, assignedState);

  const executed = trades.filter(t => t.status === "Executed");
  const pending = trades.filter(t => t.status === "Pending");

  // Volume trend data
  const trendData = Array.from({ length: 12 }, (_, i) => ({
    month: new Date(2024, i).toLocaleString("en-IN", { month: "short" }),
    volume: Math.floor(60 + Math.random() * 80),
    savings: +(2 + Math.random() * 8).toFixed(1),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">Trade Execution Hub</h1>
        <p className="text-sm text-muted-foreground">Pending vs. executed trades — {assignedState || "National"}</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-emerald-500" />
            <div>
              <p className="text-xs text-muted-foreground uppercase">Executed</p>
              <p className="text-xl font-bold font-mono text-foreground">{executed.length} trades</p>
              <p className="text-xs text-emerald-600">{executed.reduce((s, t) => s + t.volumeMW, 0)} MW</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="w-8 h-8 text-amber-500" />
            <div>
              <p className="text-xs text-muted-foreground uppercase">Pending</p>
              <p className="text-xl font-bold font-mono text-foreground">{pending.length} trades</p>
              <p className="text-xs text-amber-600">{pending.reduce((s, t) => s + t.volumeMW, 0)} MW</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-4 flex items-center gap-3">
            <Zap className="w-8 h-8 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground uppercase">Total Savings</p>
              <p className="text-xl font-bold font-mono text-foreground">₹{executed.reduce((s, t) => s + t.savingsLakhs, 0).toFixed(1)}L</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Volume Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Customer Trade Portfolio — Volume Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="volume" stroke="hsl(var(--secondary))" strokeWidth={2} dot={false} name="Volume (MW)" />
                <Line type="monotone" dataKey="savings" stroke="hsl(142, 55%, 40%)" strokeWidth={2} dot={false} name="Savings (₹L)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Trade Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Trade Records</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Customer</TableHead>
                <TableHead className="text-xs">DISCOM</TableHead>
                <TableHead className="text-xs text-right">Volume (MW)</TableHead>
                <TableHead className="text-xs text-right">Savings</TableHead>
                <TableHead className="text-xs text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trades.map(tr => (
                <TableRow key={tr.id} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-medium">{tr.customerName}</TableCell>
                  <TableCell className="text-xs font-mono">{tr.discom}</TableCell>
                  <TableCell className="text-sm text-right font-mono">{tr.volumeMW}</TableCell>
                  <TableCell className="text-sm text-right font-mono">{tr.savingsLakhs > 0 ? `₹${tr.savingsLakhs}L` : "—"}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={`text-[10px] ${
                      tr.status === "Executed" ? "bg-emerald-500/15 text-emerald-700 border-emerald-500/30" :
                      "bg-amber-500/15 text-amber-700 border-amber-500/30"
                    }`}>{tr.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default TradeExecutionHub;
