import { useState, useEffect } from "react";
import { X, Type, LayoutGrid, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { type TableDensity } from "@/hooks/useTableDensity";

// Local storage keys
const STORAGE_KEYS = {
  fontSize: "prolt-settings-font-size",
  tableDensity: "prolt-settings-table-density",
  compactMode: "prolt-settings-compact-mode",
  highContrast: "prolt-settings-high-contrast",
};

export interface QuickSettings {
  fontSize: number; // 14-22px range
  tableDensity: TableDensity;
  compactMode: boolean;
  highContrast: boolean;
}

const DEFAULT_SETTINGS: QuickSettings = {
  fontSize: 18,
  tableDensity: "comfortable",
  compactMode: false,
  highContrast: false,
};

// Hook to manage settings with persistence
export function useQuickSettings() {
  const [settings, setSettings] = useState<QuickSettings>(() => {
    // Load from localStorage on init
    if (typeof window !== "undefined") {
      return {
        fontSize: parseInt(localStorage.getItem(STORAGE_KEYS.fontSize) || "18"),
        tableDensity: (localStorage.getItem(STORAGE_KEYS.tableDensity) as TableDensity) || "comfortable",
        compactMode: localStorage.getItem(STORAGE_KEYS.compactMode) === "true",
        highContrast: localStorage.getItem(STORAGE_KEYS.highContrast) === "true",
      };
    }
    return DEFAULT_SETTINGS;
  });

  // Apply font size to document
  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
  }, [settings.fontSize]);

  // Apply high contrast class
  useEffect(() => {
    if (settings.highContrast) {
      document.documentElement.classList.add("high-contrast");
    } else {
      document.documentElement.classList.remove("high-contrast");
    }
  }, [settings.highContrast]);

  const updateSetting = <K extends keyof QuickSettings>(key: K, value: QuickSettings[K]) => {
    setSettings((prev) => {
      const newSettings = { ...prev, [key]: value };
      // Persist to localStorage
      localStorage.setItem(STORAGE_KEYS[key], String(value));
      return newSettings;
    });
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    Object.entries(STORAGE_KEYS).forEach(([key, storageKey]) => {
      localStorage.removeItem(storageKey);
    });
    document.documentElement.style.fontSize = "18px";
    document.documentElement.classList.remove("high-contrast");
  };

  return { settings, updateSetting, resetSettings };
}

interface QuickSettingsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuickSettingsPanel({ open, onOpenChange }: QuickSettingsPanelProps) {
  const { settings, updateSetting, resetSettings } = useQuickSettings();

  const densityOptions: { value: TableDensity; label: string }[] = [
    { value: "comfortable", label: "Comfortable" },
    { value: "compact", label: "Compact" },
    { value: "dense", label: "Dense" },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[320px] sm:w-[380px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Type className="w-5 h-5" />
            Display Settings
          </SheetTitle>
          <SheetDescription>
            Customize the display for your preferences. Changes are saved automatically.
          </SheetDescription>
        </SheetHeader>

        <div className="py-6 space-y-6">
          {/* Font Size Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Font Size</Label>
              <span className="text-sm text-muted-foreground font-mono">{settings.fontSize}px</span>
            </div>
            <Slider
              value={[settings.fontSize]}
              onValueChange={([value]) => updateSetting("fontSize", value)}
              min={14}
              max={22}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Smaller</span>
              <span>Larger</span>
            </div>
          </div>

          <Separator />

          {/* Table Density */}
          <div className="space-y-3">
            <Label className="text-sm font-medium flex items-center gap-2">
              <LayoutGrid className="w-4 h-4" />
              Table Density
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {densityOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={settings.tableDensity === option.value ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => updateSetting("tableDensity", option.value)}
                  className="text-xs"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          {/* Toggle Options */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">Compact Mode</Label>
                <p className="text-xs text-muted-foreground">Reduce spacing throughout the UI</p>
              </div>
              <Switch
                checked={settings.compactMode}
                onCheckedChange={(checked) => updateSetting("compactMode", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label className="text-sm font-medium">High Contrast</Label>
                <p className="text-xs text-muted-foreground">Increase text contrast for visibility</p>
              </div>
              <Switch
                checked={settings.highContrast}
                onCheckedChange={(checked) => updateSetting("highContrast", checked)}
              />
            </div>
          </div>

          <Separator />

          {/* Reset Button */}
          <Button
            variant="outline"
            className="w-full gap-2"
            onClick={resetSettings}
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
