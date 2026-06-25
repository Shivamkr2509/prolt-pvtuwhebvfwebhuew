import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, Settings2 } from "lucide-react";
import { useState } from "react";
import { PortfolioSettings as PortfolioSettingsType } from "./types";

interface PortfolioSettingsProps {
  settings: PortfolioSettingsType;
  onSettingsChange: (settings: PortfolioSettingsType) => void;
}

export function PortfolioSettings({ settings, onSettingsChange }: PortfolioSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Card className="bg-card border-border/40">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/30 transition-colors">
            <CardTitle className="flex items-center justify-between text-base">
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-secondary" />
                <span>Portfolio Settings</span>
              </div>
              <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </CardTitle>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 space-y-6">
            {/* Grouping Preference */}
            <div className="space-y-3">
              <Label className="text-sm font-medium">Portfolio Grouping Preference</Label>
              <RadioGroup
                value={settings.groupingPreference}
                onValueChange={(value) => onSettingsChange({ 
                  ...settings, 
                  groupingPreference: value as PortfolioSettingsType['groupingPreference'] 
                })}
                className="grid grid-cols-2 md:grid-cols-4 gap-3"
              >
                <div className="flex items-center space-x-2 bg-muted/30 rounded-lg p-3">
                  <RadioGroupItem value="portfolio" id="portfolio" />
                  <Label htmlFor="portfolio" className="text-sm cursor-pointer">Portfolio View</Label>
                </div>
                <div className="flex items-center space-x-2 bg-muted/30 rounded-lg p-3">
                  <RadioGroupItem value="state" id="state" />
                  <Label htmlFor="state" className="text-sm cursor-pointer">Group by State</Label>
                </div>
                <div className="flex items-center space-x-2 bg-muted/30 rounded-lg p-3">
                  <RadioGroupItem value="discom" id="discom" />
                  <Label htmlFor="discom" className="text-sm cursor-pointer">Group by DISCOM</Label>
                </div>
                <div className="flex items-center space-x-2 bg-muted/30 rounded-lg p-3">
                  <RadioGroupItem value="category" id="category" />
                  <Label htmlFor="category" className="text-sm cursor-pointer">Group by Category</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Toggles */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">Display Options</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3">
                  <Label htmlFor="lostSavings" className="text-sm cursor-pointer">
                    Show customer ranking by "lost savings opportunity"
                  </Label>
                  <Switch
                    id="lostSavings"
                    checked={settings.showLostSavingsRanking}
                    onCheckedChange={(checked) => onSettingsChange({ ...settings, showLostSavingsRanking: checked })}
                  />
                </div>
                <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3">
                  <Label htmlFor="anomalies" className="text-sm cursor-pointer">
                    Show anomalies in OA vs DISCOM spend
                  </Label>
                  <Switch
                    id="anomalies"
                    checked={settings.showAnomalies}
                    onCheckedChange={(checked) => onSettingsChange({ ...settings, showAnomalies: checked })}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}
