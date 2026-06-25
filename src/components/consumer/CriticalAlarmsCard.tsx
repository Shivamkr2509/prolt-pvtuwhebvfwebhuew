import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { AlarmsDetailModal } from "./AlarmsDetailModal";

interface CriticalAlarmsCardProps {
  alarmCount?: number;
}

export function CriticalAlarmsCard({ 
  alarmCount = 12, 
}: CriticalAlarmsCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Card 
        className="border-destructive/30 bg-gradient-to-br from-destructive/5 to-background cursor-pointer hover:border-destructive/50 transition-colors"
        onClick={() => setIsModalOpen(true)}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <span className="text-sm font-medium text-muted-foreground">Critical Alarms</span>
            </div>
          </div>
          
          <div className="mt-3">
            <span className="text-4xl font-bold text-foreground">{alarmCount}</span>
          </div>
          
          <p className="text-xs text-muted-foreground mt-2">Click to view details</p>
        </CardContent>
      </Card>

      <AlarmsDetailModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
}
