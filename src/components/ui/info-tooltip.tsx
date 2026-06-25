import * as React from "react";
import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface InfoTooltipProps {
  /** Plain definition / what this metric represents. */
  description: React.ReactNode;
  /** Optional bold Financial Impact line; rendered as a <strong> on its own row. */
  financialImpact?: React.ReactNode;
  /** Optional override for trigger icon styling. */
  className?: string;
  iconClassName?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  ariaLabel?: string;
}

/**
 * Standardized "Solid Tech" info tooltip.
 *
 * Dark grey background, white body text, bold accent for Financial Impact.
 * Use everywhere an info (i) icon needs a hover/click tooltip so styling and
 * copy structure stay identical across screens.
 */
export const InfoTooltip: React.FC<InfoTooltipProps> = ({
  description,
  financialImpact,
  className,
  iconClassName,
  side = "top",
  align = "center",
  ariaLabel = "More info",
}) => {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={ariaLabel}
            className={cn(
              "inline-flex items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className,
            )}
          >
            <Info className={cn("w-3.5 h-3.5", iconClassName)} />
          </button>
        </TooltipTrigger>
        <TooltipContent variant="solid" side={side} align={align} className="space-y-1.5">
          <div className="leading-snug">{description}</div>
          {financialImpact && (
            <div className="pt-1 border-t border-white/10 leading-snug">
              <strong>Financial Impact:</strong>{" "}
              <span className="text-white/90">{financialImpact}</span>
            </div>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default InfoTooltip;
