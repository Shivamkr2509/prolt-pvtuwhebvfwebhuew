import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { TableDensityToggle } from "./table-density-toggle";
import { type TableDensity, densityStyles } from "@/hooks/useTableDensity";

interface ResponsiveTableProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Show scroll indicators when content overflows */
  showScrollIndicators?: boolean;
  /** Minimum table width before horizontal scroll kicks in */
  minWidth?: string;
  /** Sticky first column for row headers */
  stickyFirstColumn?: boolean;
  /** Enable density toggle */
  showDensityToggle?: boolean;
  /** Current density mode */
  density?: TableDensity;
  /** Density change callback */
  onDensityChange?: (density: TableDensity) => void;
}

const ResponsiveTable = React.forwardRef<HTMLDivElement, ResponsiveTableProps>(
  ({ 
    className, 
    children, 
    showScrollIndicators = true, 
    minWidth = "800px", 
    stickyFirstColumn = false,
    showDensityToggle = false,
    density = "comfortable",
    onDensityChange,
    ...props 
  }, ref) => {
    const scrollRef = React.useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = React.useState(false);
    const [canScrollRight, setCanScrollRight] = React.useState(false);

    const checkScroll = React.useCallback(() => {
      const el = scrollRef.current;
      if (!el) return;
      setCanScrollLeft(el.scrollLeft > 0);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 1);
    }, []);

    React.useEffect(() => {
      const el = scrollRef.current;
      if (!el) return;
      
      checkScroll();
      el.addEventListener("scroll", checkScroll);
      window.addEventListener("resize", checkScroll);
      
      return () => {
        el.removeEventListener("scroll", checkScroll);
        window.removeEventListener("resize", checkScroll);
      };
    }, [checkScroll]);

    const scrollTo = (direction: "left" | "right") => {
      const el = scrollRef.current;
      if (!el) return;
      const scrollAmount = el.clientWidth * 0.5;
      el.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    };

    return (
      <div ref={ref} className={cn("relative group", className)} {...props}>
        {/* Density toggle */}
        {showDensityToggle && onDensityChange && (
          <div className="absolute -top-12 right-0 z-20">
            <TableDensityToggle 
              density={density} 
              onDensityChange={onDensityChange} 
            />
          </div>
        )}

        {/* Scroll indicators */}
        {showScrollIndicators && canScrollLeft && (
          <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        )}
        {showScrollIndicators && canScrollRight && (
          <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />
        )}
        
        {/* Scroll buttons */}
        {showScrollIndicators && canScrollLeft && (
          <Button
            variant="outline"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
            onClick={() => scrollTo("left")}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
        {showScrollIndicators && canScrollRight && (
          <Button
            variant="outline"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
            onClick={() => scrollTo("right")}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}

        {/* Scrollable container */}
        <div
          ref={scrollRef}
          className={cn(
            "w-full overflow-x-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent",
            stickyFirstColumn && "sticky-first-col"
          )}
        >
          <div style={{ minWidth }}>
            {children}
          </div>
        </div>
      </div>
    );
  }
);
ResponsiveTable.displayName = "ResponsiveTable";

// Enhanced table components with better column sizing
const WideTable = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <table
      ref={ref}
      className={cn(
        "w-full caption-bottom text-sm border-collapse",
        className
      )}
      {...props}
    />
  )
);
WideTable.displayName = "WideTable";

const WideTableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <thead
      ref={ref}
      className={cn(
        "bg-muted/50 sticky top-0 z-10 [&_tr]:border-b",
        className
      )}
      {...props}
    />
  )
);
WideTableHeader.displayName = "WideTableHeader";

const WideTableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...props }, ref) => (
    <tbody
      ref={ref}
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
);
WideTableBody.displayName = "WideTableBody";

interface WideTableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  /** Column width - use Tailwind classes like w-32, w-48, min-w-[200px] */
  width?: string;
  /** Prevent text wrapping */
  noWrap?: boolean;
  /** Density mode for styling */
  density?: TableDensity;
}

const WideTableHead = React.forwardRef<HTMLTableCellElement, WideTableHeadProps>(
  ({ className, width, noWrap = true, density = "comfortable", ...props }, ref) => {
    const styles = densityStyles[density];
    return (
      <th
        ref={ref}
        className={cn(
          styles.headerPadding,
          styles.headerFontSize,
          "text-left align-middle font-semibold text-muted-foreground uppercase tracking-wider",
          "[&:has([role=checkbox])]:pr-0",
          noWrap && "whitespace-nowrap",
          width,
          className
        )}
        {...props}
      />
    );
  }
);
WideTableHead.displayName = "WideTableHead";

interface WideTableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  /** Prevent text wrapping */
  noWrap?: boolean;
  /** Truncate with ellipsis (requires max-width) */
  truncate?: boolean;
  /** Density mode for styling */
  density?: TableDensity;
}

const WideTableCell = React.forwardRef<HTMLTableCellElement, WideTableCellProps>(
  ({ className, noWrap = false, truncate = false, density = "comfortable", ...props }, ref) => {
    const styles = densityStyles[density];
    return (
      <td
        ref={ref}
        className={cn(
          styles.cellPadding,
          styles.fontSize,
          "align-middle",
          "[&:has([role=checkbox])]:pr-0",
          noWrap && "whitespace-nowrap",
          truncate && "max-w-[200px] truncate",
          className
        )}
        {...props}
      />
    );
  }
);
WideTableCell.displayName = "WideTableCell";

const WideTableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      className={cn(
        "border-b border-border/50 transition-colors",
        "hover:bg-muted/30 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  )
);
WideTableRow.displayName = "WideTableRow";

export {
  ResponsiveTable,
  WideTable,
  WideTableHeader,
  WideTableBody,
  WideTableHead,
  WideTableCell,
  WideTableRow,
};

export type { TableDensity };
export { densityStyles };
