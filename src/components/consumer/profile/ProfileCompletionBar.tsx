import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfileCompletionBarProps {
  percentage: number;
  incompleteSections?: string[];
}

export const ProfileCompletionBar = ({ 
  percentage, 
  incompleteSections = [] 
}: ProfileCompletionBarProps) => {
  const isComplete = percentage >= 100;
  
  const getProgressColor = () => {
    if (percentage >= 100) return "bg-primary";
    if (percentage >= 75) return "bg-primary";
    if (percentage >= 50) return "bg-accent";
    return "bg-secondary";
  };

  return (
    <div className="w-full p-4 bg-card border rounded-lg mb-6">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {isComplete ? (
            <CheckCircle2 className="w-4 h-4 text-primary" />
          ) : (
            <AlertCircle className="w-4 h-4 text-muted-foreground" />
          )}
          <span className="font-medium text-sm">Profile Completion</span>
        </div>
        <Badge 
          variant={isComplete ? "default" : "secondary"} 
          className={cn(
            isComplete && "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {percentage}%
        </Badge>
      </div>
      
      <div className="relative">
        <Progress value={percentage} className="h-2" />
        <div 
          className={cn("absolute inset-0 h-2 rounded-full transition-all", getProgressColor())}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
      
      {!isComplete && incompleteSections.length > 0 && (
        <p className="text-xs text-muted-foreground mt-2">
          Complete: {incompleteSections.slice(0, 3).join(", ")}
          {incompleteSections.length > 3 && ` +${incompleteSections.length - 3} more`}
        </p>
      )}
      
      {isComplete && (
        <p className="text-xs text-primary mt-2">
          🎉 Your profile is complete!
        </p>
      )}
    </div>
  );
};

export default ProfileCompletionBar;
