import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OPS_MOCK_EMPLOYEES, MOCK_TRADE_RECORDS, OPS_ALL_STATES, isOATATBreached } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { BarChart3 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area } from "recharts";

const TeamAnalytics = () => {
  const [stateFilter, setStateFilter] = useState("all");
  const { oaTickets } = useOpsTickets();

  const ptps = OPS_MOCK_EMPLOYEES.filter(e => e.opsRole === "ptp_state_head");

  const ptpData = ptps.map(ptp => {
    const tickets = oaTickets.filter(t => t.ptpId === ptp.id);
    const customers = tickets.length;
    const totalMW = tickets.reduce((s, t) => s + t.sanctionedLoadMW, 0);
    const trades = MOCK_TRADE_RECORDS.filter(tr => tr.state === ptp.assignedState);
    const totalSavings = trades.filter(t => t.status === "Executed").reduce((s, t) => s + t.savingsLakhs, 0);
    const utilization = customers > 0 ? Math.min(100, Math.round((customers / 5) * 100)) : 0;
    const sparkData = Array.from({ length: 7 }, (_, i) => ({ d: i, v: Math.floor(10 + Math.random() * 40) }));

    return {
      ...ptp,
      customers,
      totalMW,
      totalVolume: trades.reduce((s, t) => s + t.volumeMW, 0),
      avgSavings: customers > 0 ? +(totalSavings / customers).toFixed(1) : 0,
      utilization,
      sparkData,
    };
  }).filter(p => stateFilter === "all" || p.assignedState === stateFilter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-outfit">Team Analytics</h1>
          <p className="text-sm text-muted-foreground">PTP performance & utilization metrics</p>
        </div>
        <Select value={stateFilter} onValueChange={setStateFilter}>
          <SelectTrigger className="w-44 h-9 text-xs"><SelectValue placeholder="All States" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All States</SelectItem>
            {OPS_ALL_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="w-4 h-4" /> PTP Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">PTP Name</TableHead>
                  <TableHead className="text-xs">State</TableHead>
                  <TableHead className="text-xs text-right">Customers</TableHead>
                  <TableHead className="text-xs text-right">Utilization</TableHead>
                  <TableHead className="text-xs text-right">Volume (MW)</TableHead>
                  <TableHead className="text-xs text-right">Avg Savings (₹L)</TableHead>
                  <TableHead className="text-xs text-center">Trend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ptpData.map(ptp => (
                  <TableRow key={ptp.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm font-medium">{ptp.name}</TableCell>
                    <TableCell className="text-xs">{ptp.assignedState}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{ptp.customers}</TableCell>
                    <TableCell className="text-right">
                      <Badge className={`text-[10px] font-mono ${
                        ptp.utilization >= 80 ? "bg-emerald-500/15 text-emerald-700" :
                        ptp.utilization >= 50 ? "bg-amber-500/15 text-amber-700" :
                        "bg-destructive/15 text-destructive"
                      }`}>{ptp.utilization}%</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-right font-mono">{ptp.totalVolume}</TableCell>
                    <TableCell className="text-sm text-right font-mono">₹{ptp.avgSavings}</TableCell>
                    <TableCell className="text-center">
                      <div className="w-16 h-6 mx-auto">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={ptp.sparkData}>
                            <Area type="monotone" dataKey="v" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary) / 0.15)" strokeWidth={1} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TeamAnalytics;
