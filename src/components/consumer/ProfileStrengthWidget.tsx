import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MissingField {
  fieldName: string;
  sectionPath: string;
  priority: 'high' | 'medium' | 'low';
}

interface ProfileStrengthWidgetProps {
  percentage: number;
  missingFields?: MissingField[];
  onCompleteNow?: (path: string) => void;
}

// Get strength label based on percentage
const getStrengthLabel = (percentage: number): string => {
  if (percentage >= 100) return "Complete";
  if (percentage >= 75) return "Strong";
  if (percentage >= 50) return "Intermediate";
  if (percentage >= 25) return "Beginner";
  return "Getting Started";
};

// Get color based on percentage
const getProgressColor = (percentage: number): string => {
  if (percentage >= 100) return "stroke-emerald-500";
  if (percentage >= 75) return "stroke-primary";
  if (percentage >= 50) return "stroke-amber-500";
  return "stroke-orange-500";
};

const getBgColor = (percentage: number): string => {
  if (percentage >= 100) return "bg-emerald-500/10";
  if (percentage >= 75) return "bg-primary/10";
  if (percentage >= 50) return "bg-amber-500/10";
  return "bg-orange-500/10";
};

const getTextColor = (percentage: number): string => {
  if (percentage >= 100) return "text-emerald-500";
  if (percentage >= 75) return "text-primary";
  if (percentage >= 50) return "text-amber-500";
  return "text-orange-500";
};

export function ProfileStrengthWidget({ 
  percentage, 
  missingFields = [],
  onCompleteNow 
}: ProfileStrengthWidgetProps) {
  const navigate = useNavigate();
  const circumference = 2 * Math.PI * 36; // radius = 36
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const strengthLabel = getStrengthLabel(percentage);
  const progressColor = getProgressColor(percentage);
  const bgColor = getBgColor(percentage);
  const textColor = getTextColor(percentage);

  const topMissingField = missingFields[0];

  const handleCompleteNow = () => {
    if (topMissingField) {
      if (onCompleteNow) {
        onCompleteNow(topMissingField.sectionPath);
      } else {
        navigate(topMissingField.sectionPath);
      }
    } else {
      navigate("/consumer-profile");
    }
  };

  return (
    <div className={cn("rounded-xl p-4 space-y-4", bgColor)}>
      {/* Header with circular progress */}
      <div className="flex items-center gap-4">
        {/* Circular Progress */}
        <div className="relative">
          <svg className="w-20 h-20 -rotate-90">
            {/* Background circle */}
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth="6"
            />
            {/* Progress circle */}
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              className={progressColor}
              strokeWidth="6"
              strokeLinecap="round"
              style={{
                strokeDasharray: circumference,
                strokeDashoffset: strokeDashoffset,
                transition: "stroke-dashoffset 0.5s ease-in-out"
              }}
            />
          </svg>
          {/* Percentage text */}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn("text-lg font-bold", textColor)}>{percentage}%</span>
          </div>
        </div>

        {/* Label and status */}
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Profile Strength</p>
          <p className={cn("text-sm font-medium", textColor)}>{strengthLabel}</p>
          {percentage >= 100 && (
            <div className="flex items-center gap-1 mt-1 text-xs text-emerald-500">
              <CheckCircle2 className="w-3 h-3" />
              All fields complete
            </div>
          )}
        </div>
      </div>

      {/* Action prompt for incomplete profiles */}
      {percentage < 100 && topMissingField && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Add your <span className="font-medium text-foreground">{topMissingField.fieldName}</span> to unlock full features.
          </p>
          <Button
            onClick={handleCompleteNow}
            variant="secondary"
            size="sm"
            className="w-full gap-2"
          >
            Complete Now
            <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      )}

      {/* Completed state */}
      {percentage >= 100 && (
        <Button
          onClick={() => navigate("/consumer-profile")}
          variant="ghost"
          size="sm"
          className="w-full gap-2 text-muted-foreground hover:text-foreground"
        >
          View Profile
          <ArrowRight className="w-3 h-3" />
        </Button>
      )}
    </div>
  );
}

// Helper function to compute missing fields from profile data
export const getMissingFields = (
  profile: any,
  industries: any[]
): MissingField[] => {
  const missing: MissingField[] = [];
  const industry = industries[0];

  // High priority fields
  if (!industry?.industry_name) {
    missing.push({
      fieldName: "Factory Name",
      sectionPath: "/consumer-profile?step=connection&focus=industry_name",
      priority: 'high'
    });
  }

  if (!industry?.consumer_number) {
    missing.push({
      fieldName: "Account Number",
      sectionPath: "/consumer-profile?step=connection&focus=consumer_number",
      priority: 'high'
    });
  }

  if (!profile?.gst_verified && profile?.gst_number) {
    missing.push({
      fieldName: "GST Verification",
      sectionPath: "/consumer-profile?step=connection&focus=gst",
      priority: 'high'
    });
  }

  if (!profile?.gst_number) {
    missing.push({
      fieldName: "GST Number",
      sectionPath: "/consumer-profile?step=connection&focus=gst",
      priority: 'high'
    });
  }

  // Medium priority
  if (!industry?.contact_name) {
    missing.push({
      fieldName: "Factory Contact",
      sectionPath: "/consumer-profile?step=connection&focus=contact",
      priority: 'medium'
    });
  }

  if (!industry?.billing_address_line_1 && !industry?.billing_address_same) {
    missing.push({
      fieldName: "Billing Address",
      sectionPath: "/consumer-profile?step=connection&focus=billing",
      priority: 'medium'
    });
  }

  if (profile?.uses_open_access === null || profile?.uses_open_access === undefined) {
    missing.push({
      fieldName: "Open Access Status",
      sectionPath: "/consumer-profile?step=oa",
      priority: 'medium'
    });
  }

  // Low priority
  if (profile?.has_prolt_meter === null || profile?.has_prolt_meter === undefined) {
    missing.push({
      fieldName: "Meter Setup",
      sectionPath: "/consumer-profile?step=meter",
      priority: 'low'
    });
  }

  if (!industry?.sanctioned_load) {
    missing.push({
      fieldName: "Sanctioned Load",
      sectionPath: "/consumer-profile?step=connection&focus=sanctioned_load",
      priority: 'low'
    });
  }

  return missing.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
};
