import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Copy, CheckCircle2, Database } from "lucide-react";
import { useState } from "react";

export interface MeterProfileRecord {
  id: string;
  timestamp: string;
  profileType: "D2" | "D3" | "D4" | "D5" | "D6";
  data: Record<string, any>;
  rawHex?: string;
}

const profileTypeLabels = {
  D2: "Instant Profile",
  D3: "Billing Profile",
  D4: "Load Profile",
  D5: "Event Profile",
  D6: "Midnight Profile",
};

interface ProfileDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: MeterProfileRecord | null;
}

export const ProfileDetailDrawer = ({ open, onOpenChange, profile }: ProfileDetailDrawerProps) => {
  const [showRawHex, setShowRawHex] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!profile) return null;

  const handleCopy = () => {
    const data = showRawHex ? profile.rawHex : JSON.stringify(profile.data, null, 2);
    navigator.clipboard.writeText(data || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper to render data values nicely
  const renderValue = (key: string, value: any): React.ReactNode => {
    if (typeof value === "object" && value !== null) {
      return (
        <div className="space-y-1 pl-4 border-l border-border/40">
          {Object.entries(value).map(([k, v]) => (
            <div key={k} className="flex justify-between text-xs">
              <span className="text-muted-foreground capitalize">{k}:</span>
              <span className="font-mono text-foreground">{String(v)}</span>
            </div>
          ))}
        </div>
      );
    }
    return <span className="font-mono text-foreground">{String(value)}</span>;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg w-full">
        <SheetHeader className="pb-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" />
            Profile Data Details
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-180px)] pr-4">
          <div className="space-y-6 py-4">
            {/* Profile Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Profile Type</p>
                <Badge variant="outline" className="font-medium">
                  {profile.profileType} - {profileTypeLabels[profile.profileType]}
                </Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Timestamp</p>
                <p className="text-sm text-foreground">{profile.timestamp}</p>
              </div>
            </div>

            {/* Toggle for Raw Hex */}
            {profile.rawHex && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/40">
                <Label htmlFor="raw-hex-toggle" className="text-sm text-muted-foreground">
                  Show Raw Hex Data
                </Label>
                <Switch
                  id="raw-hex-toggle"
                  checked={showRawHex}
                  onCheckedChange={setShowRawHex}
                />
              </div>
            )}

            {/* Decoded Data / Raw Hex */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">
                  {showRawHex ? "Raw Hex Data" : "Decoded DLMS Attributes"}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Copy
                </Button>
              </div>

              {showRawHex ? (
                <pre className="bg-muted/50 rounded-lg p-3 text-xs overflow-x-auto border border-border/40 font-mono break-all">
                  {profile.rawHex}
                </pre>
              ) : (
                <div className="bg-muted/50 rounded-lg p-4 border border-border/40 space-y-3">
                  {Object.entries(profile.data).map(([key, value]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between items-start">
                        <span className="text-xs text-muted-foreground capitalize">
                          {key.replace(/([A-Z])/g, " $1").trim()}:
                        </span>
                        {typeof value !== "object" && renderValue(key, value)}
                      </div>
                      {typeof value === "object" && value !== null && renderValue(key, value)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};
