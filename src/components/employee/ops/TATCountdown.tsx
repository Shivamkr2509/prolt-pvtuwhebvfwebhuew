import { useState, useEffect } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface TATCountdownProps {
  lastStageChangeAt: string;
  tatDays: number;
  className?: string;
  compact?: boolean;
}

const TATCountdown = ({ lastStageChangeAt, tatDays, className, compact = false }: TATCountdownProps) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60000); // update every minute
    return () => clearInterval(interval);
  }, []);

  if (tatDays === 0) return null;

  const stageStart = new Date(lastStageChangeAt).getTime();
  const deadlineMs = stageStart + tatDays * 86400000;
  const remainingMs = deadlineMs - now;
  const breached = remainingMs <= 0;

  const absMs = Math.abs(remainingMs);
  const totalHours = Math.floor(absMs / 3600000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const minutes = Math.floor((absMs % 3600000) / 60000);

  const formatTime = () => {
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  // Warning threshold: 30% of TAT remaining
  const isWarning = !breached && remainingMs < tatDays * 86400000 * 0.3;

  if (compact) {
    return (
      <span className={cn(
        "inline-flex items-center gap-1 text-xs font-mono tabular-nums",
        breached && "text-destructive font-bold",
        isWarning && !breached && "text-amber-600 font-semibold",
        !breached && !isWarning && "text-emerald-600",
        className,
      )}>
        {breached ? (
          <><AlertTriangle className="w-3 h-3" />-{formatTime()}</>
        ) : (
          <><Clock className="w-3 h-3" />{formatTime()}</>
        )}
      </span>
    );
  }

  return (
    <div className={cn(
      "flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums border",
      breached && "bg-destructive/10 border-destructive/30 text-destructive",
      isWarning && !breached && "bg-amber-500/10 border-amber-500/30 text-amber-700",
      !breached && !isWarning && "bg-emerald-500/10 border-emerald-500/30 text-emerald-700",
      className,
    )}>
      {breached ? (
        <AlertTriangle className="w-3.5 h-3.5 animate-pulse" />
      ) : (
        <Clock className="w-3.5 h-3.5" />
      )}
      <span>
        {breached ? `Overdue by ${formatTime()}` : `${formatTime()} remaining`}
      </span>
    </div>
  );
};

export default TATCountdown;
