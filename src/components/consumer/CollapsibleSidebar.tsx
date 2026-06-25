import { useState, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, PanelLeftClose, PanelLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface CollapsibleSidebarProps {
  children: ReactNode;
  /** Position of the sidebar */
  position: "left" | "right";
  /** Default collapsed state */
  defaultCollapsed?: boolean;
  /** Callback when collapsed state changes */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Additional className */
  className?: string;
  /** Label for the toggle button */
  label?: string;
}

export function CollapsibleSidebar({
  children,
  position,
  defaultCollapsed = false,
  onCollapsedChange,
  className,
  label,
}: CollapsibleSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

  const toggleCollapsed = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    onCollapsedChange?.(newState);
  };

  const Icon = isCollapsed 
    ? (position === "left" ? PanelLeft : PanelLeftClose)
    : (position === "left" ? PanelLeftClose : PanelLeft);

  return (
    <div className={cn("relative", className)}>
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={toggleCollapsed}
        className={cn(
          "absolute z-30 h-8 px-2 gap-1.5 bg-background/95 backdrop-blur-sm shadow-md border-border/50",
          "hover:bg-muted transition-all",
          position === "left" ? "-right-3 top-4" : "-left-3 top-4",
          isCollapsed && position === "left" && "right-0 translate-x-full",
          isCollapsed && position === "right" && "left-0 -translate-x-full"
        )}
        title={isCollapsed ? `Show ${label || "sidebar"}` : `Hide ${label || "sidebar"}`}
      >
        <Icon className="h-4 w-4" />
        {isCollapsed && <span className="text-xs font-medium">{label || "Show"}</span>}
      </Button>

      {/* Sidebar Content */}
      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Hook to manage sidebar state
export function useSidebarState(defaultLeft = false, defaultRight = false) {
  const [leftCollapsed, setLeftCollapsed] = useState(defaultLeft);
  const [rightCollapsed, setRightCollapsed] = useState(defaultRight);

  const toggleLeft = () => setLeftCollapsed(!leftCollapsed);
  const toggleRight = () => setRightCollapsed(!rightCollapsed);

  // Calculate main content width class based on sidebar states
  const getMainWidth = () => {
    if (leftCollapsed && rightCollapsed) return "w-full";
    if (leftCollapsed) return "w-[80%] 2xl:w-[82%]";
    if (rightCollapsed) return "w-[80%] 2xl:w-[82%]";
    return "w-[60%] 2xl:w-[64%]";
  };

  return {
    leftCollapsed,
    rightCollapsed,
    setLeftCollapsed,
    setRightCollapsed,
    toggleLeft,
    toggleRight,
    getMainWidth,
  };
}
