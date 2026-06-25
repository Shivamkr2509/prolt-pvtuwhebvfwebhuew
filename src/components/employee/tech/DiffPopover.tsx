import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { GitCompareArrows } from "lucide-react";

interface DiffPopoverProps {
  oldValue?: string;
  newValue?: string;
}

const DiffPopover = ({ oldValue, newValue }: DiffPopoverProps) => {
  if (!oldValue && !newValue) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="w-7 h-7">
          <GitCompareArrows className="w-3.5 h-3.5 text-secondary" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3 space-y-2">
        <h4 className="text-xs font-semibold text-foreground">Value Diff</h4>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="space-y-1">
            <span className="text-muted-foreground">Old Value</span>
            <div className="bg-destructive/10 text-destructive rounded px-2 py-1.5 font-mono tabular-nums break-all">
              {oldValue || "—"}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-muted-foreground">New Value</span>
            <div className="bg-green-500/10 text-green-500 rounded px-2 py-1.5 font-mono tabular-nums break-all">
              {newValue || "—"}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default DiffPopover;
