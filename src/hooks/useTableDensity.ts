import { useState, useCallback, createContext, useContext } from "react";

export type TableDensity = "comfortable" | "compact" | "dense";

interface TableDensityContextValue {
  density: TableDensity;
  setDensity: (density: TableDensity) => void;
  toggleDensity: () => void;
}

const TableDensityContext = createContext<TableDensityContextValue | undefined>(undefined);

export function useTableDensity() {
  const context = useContext(TableDensityContext);
  
  // Fallback for when used outside provider
  const [localDensity, setLocalDensity] = useState<TableDensity>("comfortable");
  
  const toggleDensity = useCallback(() => {
    if (context) {
      const densities: TableDensity[] = ["comfortable", "compact", "dense"];
      const currentIndex = densities.indexOf(context.density);
      const nextIndex = (currentIndex + 1) % densities.length;
      context.setDensity(densities[nextIndex]);
    } else {
      setLocalDensity(prev => {
        const densities: TableDensity[] = ["comfortable", "compact", "dense"];
        const currentIndex = densities.indexOf(prev);
        const nextIndex = (currentIndex + 1) % densities.length;
        return densities[nextIndex];
      });
    }
  }, [context]);

  if (context) {
    return context;
  }

  return {
    density: localDensity,
    setDensity: setLocalDensity,
    toggleDensity
  };
}

// Density-based styling classes
export const densityStyles = {
  comfortable: {
    cellPadding: "px-4 py-3",
    headerPadding: "px-4 py-3",
    fontSize: "text-sm",
    headerFontSize: "text-xs",
    rowHeight: "h-12",
    gap: "gap-3"
  },
  compact: {
    cellPadding: "px-3 py-2",
    headerPadding: "px-3 py-2",
    fontSize: "text-sm",
    headerFontSize: "text-xs",
    rowHeight: "h-10",
    gap: "gap-2"
  },
  dense: {
    cellPadding: "px-2 py-1.5",
    headerPadding: "px-2 py-1.5",
    fontSize: "text-xs",
    headerFontSize: "text-[10px]",
    rowHeight: "h-8",
    gap: "gap-1"
  }
};

export { TableDensityContext };
export type { TableDensityContextValue };
