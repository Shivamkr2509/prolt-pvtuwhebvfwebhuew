import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";

interface MeterAlarmsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeAlerts: { type: string; timestamp: string }[];
}

export function MeterAlarmsModal({ isOpen, onClose, activeAlerts }: MeterAlarmsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">Active Alerts</DialogTitle>
              <DialogDescription>
                Currently ongoing alerts — {activeAlerts.length} active
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[calc(80vh-150px)]">
          {activeAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              <p className="text-sm font-medium">No active alerts currently.</p>
            </div>
          ) : (
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10">
                <TableRow>
                  <TableHead>Alarm Type</TableHead>
                  <TableHead>Alarm Event State</TableHead>
                  <TableHead>Alarm Time</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeAlerts.map((alarm, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium text-sm">{alarm.type}</TableCell>
                    <TableCell className="text-sm">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-destructive/10 text-destructive">
                        Active
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{alarm.timestamp}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
