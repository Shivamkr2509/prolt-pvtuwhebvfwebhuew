import { cn } from "@/lib/utils";
import { ONBOARDING_STAGES, statusToOnboardingStage } from "@/lib/salesMockData";
import { Check } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type StepSubStatus = "in_progress" | "on_hold" | "done" | "dropped";

interface Props {
  status?: string;
  currentStageKey?: string;
  stepSubStatuses?: Record<string, StepSubStatus>;
}

const OnboardingProgressBar = ({ status, currentStageKey, stepSubStatuses }: Props) => {
  const resolvedStage = currentStageKey || statusToOnboardingStage(status || "submitted");
  const currentIdx = ONBOARDING_STAGES.findIndex(s => s.key === resolvedStage);

  return (
    <TooltipProvider>
      <div className="flex items-center w-full">
        {ONBOARDING_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isPending = idx > currentIdx;

          return (
            <div key={stage.key} className="flex items-center flex-1 last:flex-none">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex flex-col items-center">
                    <div className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all shrink-0",
                      isCompleted && "bg-emerald-500/20 border-emerald-500 text-emerald-600",
                      isCurrent && stepSubStatuses?.[stage.key] === "on_hold" && "bg-amber-400/25 border-amber-500 text-amber-700 ring-2 ring-amber-400/40 scale-110",
                      isCurrent && stepSubStatuses?.[stage.key] === "dropped" && "bg-red-400/25 border-red-500 text-red-700 ring-2 ring-red-400/40 scale-110",
                      isCurrent && stepSubStatuses?.[stage.key] !== "on_hold" && stepSubStatuses?.[stage.key] !== "dropped" && "bg-yellow-400/25 border-yellow-500 text-yellow-700 ring-2 ring-yellow-400/40 scale-110",
                      isCurrent && !stepSubStatuses && "bg-yellow-400/25 border-yellow-500 text-yellow-700 ring-2 ring-yellow-400/40 scale-110",
                      isPending && "bg-muted border-border text-muted-foreground"
                    )}>
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </div>
                    <span className={cn(
                      "text-[9px] mt-1 text-center leading-tight w-16 truncate",
                      isCompleted ? "text-emerald-600 font-medium" : isCurrent ? "text-yellow-700 font-semibold" : "text-muted-foreground"
                    )}>
                      {stage.label}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  <p className="font-medium">{stage.label}</p>
                  <p className="text-muted-foreground">
                    {isCompleted ? "✅ Completed" : isCurrent ? "🟡 Current Stage" : "⚪ Pending"}
                  </p>
                </TooltipContent>
              </Tooltip>
              {idx < ONBOARDING_STAGES.length - 1 && (
                <div className={cn(
                  "h-0.5 flex-1 mx-0.5 rounded-full transition-colors min-w-3",
                  idx < currentIdx ? "bg-emerald-500" : "bg-border"
                )} />
              )}
            </div>
          );
        })}
      </div>
    </TooltipProvider>
  );
};

export default OnboardingProgressBar;
