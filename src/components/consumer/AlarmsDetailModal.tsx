import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

interface AlarmsDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const dummyAlarms = [
  { id: 1,  type: "Power Failure",                  state: "Occurred", alarmTime: "12-03-2026 08:14:20", serverTime: "12-03-2026 08:14:32" },
  { id: 2,  type: "CT Open",                        state: "Occurred", alarmTime: "12-03-2026 07:50:11", serverTime: "12-03-2026 07:50:23" },
  { id: 3,  type: "Voltage Unbalance",              state: "Occurred", alarmTime: "12-03-2026 06:33:05", serverTime: "12-03-2026 06:33:17" },
  { id: 4,  type: "Voltage Unbalance",              state: "Restored", alarmTime: "12-03-2026 06:55:00", serverTime: "12-03-2026 06:55:12" },
  { id: 5,  type: "PT Miss",                        state: "Occurred", alarmTime: "12-03-2026 05:12:44", serverTime: "12-03-2026 05:12:56" },
  { id: 6,  type: "Cover Open",                     state: "Occurred", alarmTime: "11-03-2026 22:41:30", serverTime: "11-03-2026 22:41:42" },
  { id: 7,  type: "CT Bypass",                      state: "Occurred", alarmTime: "11-03-2026 21:15:00", serverTime: "11-03-2026 21:15:12" },
  { id: 8,  type: "CT Bypass",                      state: "Restored", alarmTime: "11-03-2026 21:30:05", serverTime: "11-03-2026 21:30:17" },
  { id: 9,  type: "Invalid Voltage",                state: "Occurred", alarmTime: "11-03-2026 20:05:18", serverTime: "11-03-2026 20:05:30" },
  { id: 10, type: "High Voltage",                   state: "Occurred", alarmTime: "11-03-2026 18:30:55", serverTime: "11-03-2026 18:31:07" },
  { id: 11, type: "High Voltage",                   state: "Restored", alarmTime: "11-03-2026 18:50:00", serverTime: "11-03-2026 18:50:12" },
  { id: 12, type: "Current Reversal",               state: "Occurred", alarmTime: "11-03-2026 16:45:22", serverTime: "11-03-2026 16:45:34" },
];

export function AlarmsDetailModal({ isOpen, onClose }: AlarmsDetailModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-destructive/10">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">Critical Alarms</DialogTitle>
              <DialogDescription>
                {dummyAlarms.length} alarms in the last 48 hours
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[calc(80vh-150px)]">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10">
              <TableRow>
                <TableHead>Alarm Type</TableHead>
                <TableHead className="w-[150px]">Alarm Event State</TableHead>
                <TableHead>Alarm Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dummyAlarms.map((alarm) => (
                <TableRow key={alarm.id}>
                  <TableCell className="font-medium text-sm">{alarm.type}</TableCell>
                  <TableCell>
                    {alarm.state === "Occurred" ? (
                      <Badge variant="outline" className="border-destructive/50 text-destructive bg-destructive/5">
                        Occurred
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-emerald-500/50 text-emerald-500 bg-emerald-500/5">
                        Restored
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-sm">{alarm.alarmTime}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
