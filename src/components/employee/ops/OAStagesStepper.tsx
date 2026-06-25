import { OA_STAGES, OA_STAGE_TAT_DAYS, type OAStage } from "@/lib/opsRBACData";
import { Check, Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface OAStagesStepperProps {
  currentStage: OAStage;
  daysInCurrentStage?: number;
  isBreached?: boolean;
}

const OAStagesStepper = ({ currentStage, daysInCurrentStage = 0, isBreached = false }: OAStagesStepperProps) => {
  const currentIdx = OA_STAGES.indexOf(currentStage);

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center min-w-[700px] py-4">
        {OA_STAGES.map((stage, idx) => {
          const isComplete = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isFuture = idx > currentIdx;
          const tat = OA_STAGE_TAT_DAYS[stage];

          return (
            <div key={stage} className="flex items-center flex-1">
              <div className="flex flex-col items-center relative">
                {/* Circle */}
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                  isComplete && "bg-emerald-500 border-emerald-500 text-white",
                  isCurrent && !isBreached && "bg-primary border-primary text-primary-foreground",
                  isCurrent && isBreached && "bg-destructive border-destructive text-destructive-foreground animate-pulse",
                  isFuture && "bg-muted border-border text-muted-foreground",
                )}>
                  {isComplete ? <Check className="w-4 h-4" /> :
                   isCurrent && isBreached ? <AlertTriangle className="w-4 h-4" /> :
                   isCurrent ? <Clock className="w-4 h-4" /> :
                   idx + 1}
                </div>
                {/* Label */}
                <div className="mt-2 text-center max-w-[90px]">
                  <p className={cn(
                    "text-[10px] font-medium leading-tight",
                    isComplete && "text-emerald-600 dark:text-emerald-400",
                    isCurrent && "text-foreground font-semibold",
                    isFuture && "text-muted-foreground",
                  )}>{stage}</p>
                  {tat > 0 && (
                    <p className="text-[9px] text-muted-foreground mt-0.5">TAT: {tat}d</p>
                  )}
                  {isCurrent && daysInCurrentStage > 0 && (
                    <p className={cn(
                      "text-[9px] font-mono mt-0.5",
                      isBreached ? "text-destructive font-bold" : "text-muted-foreground"
                    )}>
                      {daysInCurrentStage}d elapsed
                    </p>
                  )}
                </div>
              </div>
              {/* Connector Line */}
              {idx < OA_STAGES.length - 1 && (
                <div className={cn(
                  "flex-1 h-0.5 mx-1",
                  idx < currentIdx ? "bg-emerald-500" : "bg-border",
                )} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OAStagesStepper;
