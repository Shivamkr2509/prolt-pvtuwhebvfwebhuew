import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getOpsRoleData, OA_STAGES, getVisibleOpsTickets, isOATATBreached, getDaysInCurrentStageOps } from "@/lib/opsRBACData";
import { useOpsTickets } from "@/contexts/OpsTicketContext";
import { GitBranch } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

const OnboardingPipeline = () => {
  const { opsRole, assignedState, employeeId } = getOpsRoleData();
  const { oaTickets } = useOpsTickets();
  const tickets = getVisibleOpsTickets(oaTickets, opsRole, employeeId, assignedState);

  const funnelData = OA_STAGES.map(stage => {
    const stageTickets = tickets.filter(t => t.currentStage === stage);
    return {
      stage: stage.length > 16 ? stage.slice(0, 14) + "…" : stage,
      fullName: stage,
      count: stageTickets.length,
      breached: stageTickets.filter(isOATATBreached).length,
      totalMW: stageTickets.reduce((s, t) => s + t.sanctionedLoadMW, 0),
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground font-outfit">Onboarding Pipeline</h1>
        <p className="text-sm text-muted-foreground">OA application funnel — {assignedState || "National"}</p>
      </div>

      {/* Funnel Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><GitBranch className="w-4 h-4" /> Stage Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="stage" tick={{ fontSize: 10 }} width={120} />
                <Tooltip
                  contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  formatter={(value: number, name: string) => [value, name === "count" ? "Total" : "Breached"]}
                  labelFormatter={label => funnelData.find(d => d.stage === label)?.fullName || label}
                />
                <Bar dataKey="count" fill="hsl(var(--secondary))" radius={[0, 4, 4, 0]} name="Total" />
                <Bar dataKey="breached" fill="hsl(var(--destructive))" radius={[0, 4, 4, 0]} name="Breached" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Stage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {funnelData.map(stage => (
          <Card key={stage.fullName} className="border-border/60 hover:border-secondary/40 transition-colors cursor-pointer">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground font-medium truncate">{stage.fullName}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-bold font-mono text-foreground">{stage.count}</span>
                <span className="text-xs text-muted-foreground">customers</span>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-muted-foreground font-mono">{stage.totalMW} MW</span>
                {stage.breached > 0 && (
                  <Badge variant="destructive" className="text-[10px]">{stage.breached} breached</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default OnboardingPipeline;
