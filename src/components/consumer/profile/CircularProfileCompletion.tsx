import { Check } from "lucide-react";

interface CircularProfileCompletionProps {
  percentage: number;
  completedSections?: string[];
  incompleteSections?: string[];
}

export const CircularProfileCompletion = ({
  percentage,
  completedSections = [],
  incompleteSections = [],
}: CircularProfileCompletionProps) => {
  // SVG circle calculations
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;

  return (
    <div className="flex flex-col items-center">
      {/* Circular Progress */}
      <div className="relative w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          {/* Background circle */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            strokeWidth="8"
            className="fill-none stroke-muted"
          />
          {/* Progress arc */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            strokeWidth="8"
            className="fill-none stroke-secondary transition-all duration-500 ease-out"
            strokeDasharray={strokeDasharray}
            strokeLinecap="round"
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-foreground">{percentage}%</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
            Completion
          </span>
        </div>
      </div>

      {/* Section List */}
      <div className="mt-4 w-full space-y-1.5">
        {completedSections.map((section) => (
          <div
            key={section}
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <div className="w-4 h-4 rounded-full bg-secondary/20 flex items-center justify-center">
              <Check className="w-2.5 h-2.5 text-secondary" />
            </div>
            <span>{section}</span>
          </div>
        ))}
        {incompleteSections.map((section) => (
          <div
            key={section}
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />
            <span>{section}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
