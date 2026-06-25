import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search } from "lucide-react";
import { getHighValueActivityLogs } from "@/lib/employeeAuth";
import { format } from "date-fns";

const statusColors: Record<string, string> = {
  success: "bg-green-500/15 text-green-500 border-green-500/30",
  failed: "bg-destructive/15 text-destructive border-destructive/30",
  pending: "bg-warning/15 text-warning border-warning/30",
};

const ActivityLogs = () => {
  const [search, setSearch] = useState("");
  const logs = getHighValueActivityLogs();

  const filtered = useMemo(() => {
    if (!search) return logs;
    const q = search.toLowerCase();
    return logs.filter(l => l.actionType.toLowerCase().includes(q) || l.object.toLowerCase().includes(q));
  }, [logs, search]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-2xl font-bold text-foreground">Activity Logs</h1>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search logs..." className="pl-9" />
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="max-h-[400px] overflow-y-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[180px]">Timestamp</TableHead>
              <TableHead>Action Type</TableHead>
              <TableHead>Object / Description</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-12">No activity logged yet</TableCell></TableRow>
            ) : filtered.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-mono text-xs tabular-nums">{format(new Date(log.timestamp), "dd MMM yyyy, HH:mm")}</TableCell>
                <TableCell><Badge variant="outline" className="text-xs">{log.actionType}</Badge></TableCell>
                <TableCell className="text-sm">{log.object}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs capitalize ${statusColors[log.status] || ""}`}>{log.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </div>
      </Card>
    </div>
  );
};

export default ActivityLogs;
