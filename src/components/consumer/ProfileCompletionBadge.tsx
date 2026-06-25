import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2 } from "lucide-react";

interface ProfileCompletionBadgeProps {
  percentage: number;
  size?: "sm" | "md";
  className?: string;
}

export function ProfileCompletionBadge({ 
  percentage, 
  size = "md",
  className 
}: ProfileCompletionBadgeProps) {
  const navigate = useNavigate();
  const isComplete = percentage >= 100;
  
  return (
    <button
      onClick={() => navigate("/consumer-profile")}
      className={cn(
        "group flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted transition-colors",
        !isComplete && "animate-pulse",
        className
      )}
      title={isComplete ? "Profile Complete" : `Profile ${percentage}% complete - Click to complete`}
    >
      <Progress 
        value={percentage} 
        className={cn(
          "h-2 transition-all",
          size === "sm" ? "w-16" : "w-24"
        )}
      />
      <span className={cn(
        "font-semibold flex items-center gap-1",
        size === "sm" ? "text-xs" : "text-sm",
        isComplete ? "text-emerald-500" : "text-foreground"
      )}>
        {isComplete ? (
          <>
            <CheckCircle2 className="w-3 h-3" />
            Complete
          </>
        ) : (
          `${percentage}%`
        )}
      </span>
    </button>
  );
}
