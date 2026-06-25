import { cn } from "@/lib/utils";
import { CheckCircle2, AlertCircle, Clock } from "lucide-react";

export type GlowPillVariant = "success" | "warning" | "critical" | "info";

interface GlowPillBadgeProps {
  variant: GlowPillVariant;
  children: React.ReactNode;
  className?: string;
  showIcon?: boolean;
}

const variantConfig = {
  success: {
    className: "glow-pill-success",
    Icon: CheckCircle2,
  },
  warning: {
    className: "glow-pill-warning",
    Icon: Clock,
  },
  critical: {
    className: "glow-pill-critical",
    Icon: AlertCircle,
  },
  info: {
    className: "bg-primary/10 text-primary border border-primary/20",
    Icon: null,
  },
};

export const GlowPillBadge = ({ 
  variant, 
  children, 
  className, 
  showIcon = true 
}: GlowPillBadgeProps) => {
  const config = variantConfig[variant];
  const Icon = config.Icon;

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
      config.className,
      className
    )}>
      {showIcon && Icon && <Icon className="w-3 h-3" />}
      {children}
    </span>
  );
};
