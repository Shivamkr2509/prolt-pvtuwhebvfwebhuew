import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getOpsRoleData, OPS_MOCK_EMPLOYEES, MOCK_TRADE_RECORDS, OA_STAGES, isOATATBreached, getDaysInCurrentStageOps, getVisibleOpsTickets, type OAStage } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Area, AreaChart } from "recharts";
import { TrendingUp, Zap, DollarSign, AlertTriangle, Users } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const OpsHeadDashboard = () => {
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { oaTickets } = useOpsTickets();
  const tickets = getVisibleOpsTickets(oaTickets, opsRole, employeeId, assignedState);
  const trades = MOCK_TRADE_RECORDS;

  // KPI calculations
  const totalActiveMW = tickets.filter(t => t.currentStage !== "Active Trading State").reduce((s, t) => s + t.sanctionedLoadMW, 0);
  const totalTradeMW = trades.filter(t => t.status === "Executed").reduce((s, t) => s + t.volumeMW, 0);
  const totalSavings = trades.filter(t => t.status === "Executed").reduce((s, t) => s + t.savingsLakhs, 0);
  const breachedCount = tickets.filter(isOATATBreached).length;

  // Sparkline data
  const sparkData = Array.from({ length: 7 }, (_, i) => ({ d: i, v: Math.floor(80 + Math.random() * 60) }));
  const savingsSparkData = Array.from({ length: 7 }, (_, i) => ({ d: i, v: +(5 + Math.random() * 15).toFixed(1) }));

  // Leakage chart: customer count per OA stage
  const leakageData = OA_STAGES.map(stage => ({
    stage: stage.length > 18 ? stage.slice(0, 16) + "…" : stage,
    fullName: stage,
    count: tickets.filter(t => t.currentStage === stage).length,
    breached: tickets.filter(t => t.currentStage === stage && isOATATBreached(t)).length,
  }));

  // State-wise summary
  const stateMap = new Map<string, { customers: number; mw: number; breached: number; trades: number }>();
  tickets.forEach(t => {
    const s = stateMap.get(t.state) || { customers: 0, mw: 0, breached: 0, trades: 0 };
    s.customers++;
    s.mw += t.sanctionedLoadMW;
    if (isOATATBreached(t)) s.breached++;
    stateMap.set(t.state, s);
  });
  trades.forEach(tr => {
    const s = stateMap.get(tr.state);
    if (s) s.trades++;
  });
  const stateRows = Array.from(stateMap.entries()).map(([state, data]) => ({ state, ...data }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground font-outfit">National Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground">Real-time overview across all states</p>
        </div>
        <Badge variant="outline" className="text-xs font-mono">
          {new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Active MW</p>
                <p className="text-2xl font-bold font-mono text-foreground">{totalActiveMW}</p>
                <p className="text-xs text-muted-foreground mt-1">{tickets.length} customers in pipeline</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Zap className="w-5 h-5 text-amber-500" />
                <div className="w-20 h-8">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData}>
                      <Area type="monotone" dataKey="v" stroke="hsl(var(--secondary))" fill="hsl(var(--secondary) / 0.15)" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Trade Volume (Month)</p>
                <p className="text-2xl font-bold font-mono text-foreground">{totalTradeMW} MW</p>
                <p className="text-xs text-emerald-600 mt-1">{trades.filter(t => t.status === "Executed").length} executed</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <TrendingUp className="w-5 h-5 text-emerald-500" />
                <div className="w-20 h-8">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData}>
                      <Area type="monotone" dataKey="v" stroke="hsl(142, 55%, 40%)" fill="hsl(142, 55%, 40%, 0.15)" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Savings Achieved</p>
                <p className="text-2xl font-bold font-mono text-foreground">₹{totalSavings.toFixed(1)}L</p>
                <p className="text-xs text-muted-foreground mt-1">This month</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                <div className="w-20 h-8">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={savingsSparkData}>
                      <Area type="monotone" dataKey="v" stroke="hsl(142, 55%, 40%)" fill="hsl(142, 55%, 40%, 0.15)" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-border/60 ${breachedCount > 0 ? "border-destructive/50 bg-destructive/5" : ""}`}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">TAT Breaches</p>
                <p className={`text-2xl font-bold font-mono ${breachedCount > 0 ? "text-destructive" : "text-foreground"}`}>{breachedCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Tickets overdue</p>
              </div>
              <AlertTriangle className={`w-5 h-5 ${breachedCount > 0 ? "text-destructive animate-pulse" : "text-muted-foreground"}`} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leakage Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">OA Stage Leakage — Customer Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leakageData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(value: number, name: string) => [value, name === "count" ? "Total" : "Breached"]}
                  labelFormatter={(label) => leakageData.find(d => d.stage === label)?.fullName || label}
                />
                <Bar dataKey="count" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} name="Total" />
                <Bar dataKey="breached" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Breached" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* State-wise Summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Users className="w-4 h-4" /> State-wise Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">State</TableHead>
                  <TableHead className="text-xs text-right">Customers</TableHead>
                  <TableHead className="text-xs text-right">Total MW</TableHead>
                  <TableHead className="text-xs text-right">Active Trades</TableHead>
                  <TableHead className="text-xs text-right">TAT Breaches</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stateRows.map(row => (
                  <TableRow key={row.state} className="hover:bg-muted/50 cursor-pointer">
                    <TableCell className="text-sm font-medium">{row.state}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{row.customers}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{row.mw}</TableCell>
                    <TableCell className="text-sm text-right font-mono">{row.trades}</TableCell>
                    <TableCell className="text-sm text-right">
                      {row.breached > 0 ? (
                        <Badge variant="destructive" className="text-[10px]">{row.breached}</Badge>
                      ) : (
                        <span className="text-emerald-600 font-mono">0</span>
                      )}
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

export default OpsHeadDashboard;
