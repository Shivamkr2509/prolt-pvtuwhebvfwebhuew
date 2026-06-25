import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, X, MapPin } from "lucide-react";
import { getTradingStates, addTradingState, removeTradingState } from "@/lib/techMockData";
import { logEmployeeAction } from "@/lib/employeeAuth";
import { toast } from "sonner";
import { INDIAN_STATES } from "@/lib/onboardingConfig";

const StateConfiguration = () => {
  const [states, setStates] = useState(getTradingStates);
  const [selectedState, setSelectedState] = useState("");

  const availableStates = useMemo(
    () => INDIAN_STATES.filter((s) => !states.includes(s)),
    [states]
  );

  const handleAdd = () => {
    if (!selectedState) return;
    addTradingState(selectedState);
    setStates(getTradingStates());
    logEmployeeAction("Trading State Added", selectedState, "success", { category: "Tech-StateConfig" });
    toast.success(`"${selectedState}" added to trading states`);
    setSelectedState("");
  };

  const handleRemove = (state: string) => {
    removeTradingState(state);
    setStates(getTradingStates());
    logEmployeeAction("Trading State Removed", state, "success", { category: "Tech-StateConfig" });
    toast.success(`"${state}" removed from trading states`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">State Configuration</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage the list of states for which the platform conducts trading. Changes propagate to Open Access Charges and DISCOM/TOD screens.
        </p>
      </div>

      <Card className="bg-card/80 border-border/40 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Add Trading State</h3>
        <div className="flex items-center gap-2 max-w-md">
          <Select value={selectedState} onValueChange={setSelectedState}>
            <SelectTrigger className="h-9 flex-1">
              <SelectValue placeholder="Select a state..." />
            </SelectTrigger>
            <SelectContent>
              {availableStates.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
              {availableStates.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">All states added</div>
              )}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleAdd} disabled={!selectedState} className="gap-1.5 bg-secondary hover:bg-secondary/90 text-secondary-foreground shrink-0">
            <Plus className="w-3.5 h-3.5" /> Add
          </Button>
        </div>
      </Card>

      <Card className="bg-card/80 border-border/40 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-secondary" />
          <h3 className="text-sm font-semibold text-foreground">Active Trading States ({states.length})</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {states.map((s) => (
            <Badge key={s} variant="outline" className="text-sm py-1.5 px-3 gap-2">
              {s}
              <button onClick={() => handleRemove(s)} className="text-muted-foreground hover:text-destructive transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </Badge>
          ))}
          {states.length === 0 && (
            <p className="text-sm text-muted-foreground">No trading states configured. Add one above.</p>
          )}
        </div>
      </Card>
    </div>
  );
};

export default StateConfiguration;
