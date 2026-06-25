import * as React from "react";
import { LayoutGrid, AlignJustify, List } from "lucide-react";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { cn } from "@/lib/utils";
import { type TableDensity } from "@/hooks/useTableDensity";

interface TableDensityToggleProps {
  density: TableDensity;
  onDensityChange: (density: TableDensity) => void;
  className?: string;
}

const densityOptions: { value: TableDensity; label: string; icon: React.ReactNode }[] = [
  { value: "comfortable", label: "Comfortable", icon: <LayoutGrid className="h-4 w-4" /> },
  { value: "compact", label: "Compact", icon: <AlignJustify className="h-4 w-4" /> },
  { value: "dense", label: "Dense", icon: <List className="h-4 w-4" /> }
];

export function TableDensityToggle({ 
  density, 
  onDensityChange,
  className 
}: TableDensityToggleProps) {
  return (
    <div className={cn("flex items-center gap-1 p-1 bg-muted rounded-lg", className)}>
      {densityOptions.map((option) => (
        <Tooltip key={option.value}>
          <TooltipTrigger asChild>
            <Button
              variant={density === option.value ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "h-8 w-8 p-0",
                density === option.value && "bg-background shadow-sm"
              )}
              onClick={() => onDensityChange(option.value)}
              aria-label={option.label}
            >
              {option.icon}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            {option.label} view
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
