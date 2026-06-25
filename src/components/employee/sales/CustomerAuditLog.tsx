import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getAuditLog, type AuditLogEntry } from "@/lib/salesMockData";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";

const ITEMS_PER_PAGE = 10;

interface CustomerAuditLogProps {
  customerId: string;
}

const CustomerAuditLog = ({ customerId }: CustomerAuditLogProps) => {
  const [currentPage, setCurrentPage] = useState(1);
  const entries = useMemo(() => getAuditLog(customerId), [customerId]);

  const totalPages = Math.ceil(entries.length / ITEMS_PER_PAGE);
  const paginated = entries.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-secondary" />
          <CardTitle className="text-sm font-medium">History & Audit Log</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No audit records yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground w-14">S.No</th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground">Description</th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground w-40">Employee</th>
                    <th className="text-left px-3 py-2.5 font-medium text-muted-foreground w-44">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((entry, idx) => (
                    <tr key={entry.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-3 py-2.5 text-muted-foreground tabular-nums">
                        {(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                      </td>
                      <td className="px-3 py-2.5 text-foreground">{entry.action}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{entry.employeeName}</td>
                      <td className="px-3 py-2.5 text-muted-foreground tabular-nums">
                        {format(new Date(entry.timestamp), "dd MMM yyyy · h:mm a")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3">
                <p className="text-xs text-muted-foreground">
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, entries.length)} of {entries.length}
                </p>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomerAuditLog;
