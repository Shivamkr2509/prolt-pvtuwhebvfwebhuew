import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Mail, Clock, Bell, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface EmailPreferencesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface EmailPreferences {
  enabled: boolean;
  email: string;
  dailySummary: boolean;
  weeklySummary: boolean;
  summaryTime: string;
  summaryDay: string;
  criticalAlerts: boolean;
  profitOpportunities: boolean;
  bidFailureAlerts: boolean;
}

const defaultPreferences: EmailPreferences = {
  enabled: false,
  email: "",
  dailySummary: false,
  weeklySummary: true,
  summaryTime: "09:00",
  summaryDay: "monday",
  criticalAlerts: true,
  profitOpportunities: true,
  bidFailureAlerts: true,
};

export function EmailPreferencesModal({ open, onOpenChange }: EmailPreferencesModalProps) {
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<EmailPreferences>(() => {
    const saved = localStorage.getItem("traderEmailPreferences");
    return saved ? JSON.parse(saved) : defaultPreferences;
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    
    // Validate email if enabled
    if (preferences.enabled && !preferences.email) {
      toast({
        title: "Email Required",
        description: "Please enter an email address to receive notifications.",
        variant: "destructive",
      });
      setIsSaving(false);
      return;
    }

    // Save to localStorage (in production, this would go to backend)
    localStorage.setItem("traderEmailPreferences", JSON.stringify(preferences));
    
    setTimeout(() => {
      setIsSaving(false);
      toast({
        title: "Preferences Saved",
        description: "Your email notification preferences have been updated.",
      });
      onOpenChange(false);
    }, 500);
  };

  const updatePreference = <K extends keyof EmailPreferences>(key: K, value: EmailPreferences[K]) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-cockpit-card border-cockpit-border text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Mail className="w-5 h-5 text-cockpit-profit" />
            Email Notification Preferences
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Configure how you receive profit reports and alerts via email.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Master Enable */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-cockpit-border">
            <div className="flex items-center gap-3">
              <Bell className="w-4 h-4 text-cockpit-profit" />
              <Label htmlFor="email-enabled" className="text-sm font-medium">
                Enable Email Notifications
              </Label>
            </div>
            <Switch
              id="email-enabled"
              checked={preferences.enabled}
              onCheckedChange={(checked) => updatePreference("enabled", checked)}
              className="data-[state=checked]:bg-cockpit-profit"
            />
          </div>

          {preferences.enabled && (
            <>
              {/* Email Address */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm text-muted-foreground">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="trader@company.com"
                  value={preferences.email}
                  onChange={(e) => updatePreference("email", e.target.value)}
                  className="bg-cockpit-border border-cockpit-hover text-foreground placeholder:text-muted-foreground"
                />
              </div>

              {/* Summary Reports */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Summary Reports
                </h4>
                
                <div className="space-y-3 pl-6">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="daily-summary" className="text-sm">
                      Daily Profit Summary
                    </Label>
                    <Switch
                      id="daily-summary"
                      checked={preferences.dailySummary}
                      onCheckedChange={(checked) => updatePreference("dailySummary", checked)}
                      className="data-[state=checked]:bg-cockpit-profit"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="weekly-summary" className="text-sm">
                      Weekly Profit Summary
                    </Label>
                    <Switch
                      id="weekly-summary"
                      checked={preferences.weeklySummary}
                      onCheckedChange={(checked) => updatePreference("weeklySummary", checked)}
                      className="data-[state=checked]:bg-cockpit-profit"
                    />
                  </div>

                  {(preferences.dailySummary || preferences.weeklySummary) && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Send at</Label>
                        <Select
                          value={preferences.summaryTime}
                          onValueChange={(value) => updatePreference("summaryTime", value)}
                        >
                          <SelectTrigger className="bg-cockpit-border border-cockpit-hover text-foreground">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-cockpit-border border-cockpit-hover">
                            <SelectItem value="06:00">6:00 AM</SelectItem>
                            <SelectItem value="09:00">9:00 AM</SelectItem>
                            <SelectItem value="12:00">12:00 PM</SelectItem>
                            <SelectItem value="18:00">6:00 PM</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {preferences.weeklySummary && (
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Weekly on</Label>
                          <Select
                            value={preferences.summaryDay}
                            onValueChange={(value) => updatePreference("summaryDay", value)}
                          >
                            <SelectTrigger className="bg-cockpit-border border-cockpit-hover text-foreground">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-cockpit-border border-cockpit-hover">
                              <SelectItem value="monday">Monday</SelectItem>
                              <SelectItem value="tuesday">Tuesday</SelectItem>
                              <SelectItem value="wednesday">Wednesday</SelectItem>
                              <SelectItem value="thursday">Thursday</SelectItem>
                              <SelectItem value="friday">Friday</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Real-time Alerts */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Real-time Alerts
                </h4>
                
                <div className="space-y-3 pl-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="critical-alerts" className="text-sm">Critical Alerts</Label>
                      <p className="text-xs text-muted-foreground">Bid failures, major revenue drops</p>
                    </div>
                    <Switch
                      id="critical-alerts"
                      checked={preferences.criticalAlerts}
                      onCheckedChange={(checked) => updatePreference("criticalAlerts", checked)}
                      className="data-[state=checked]:bg-cockpit-profit"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="profit-opportunities" className="text-sm">Profit Opportunities</Label>
                      <p className="text-xs text-muted-foreground">High-value untapped gaps</p>
                    </div>
                    <Switch
                      id="profit-opportunities"
                      checked={preferences.profitOpportunities}
                      onCheckedChange={(checked) => updatePreference("profitOpportunities", checked)}
                      className="data-[state=checked]:bg-cockpit-profit"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="bid-failure" className="text-sm">Bid Failure Alerts</Label>
                      <p className="text-xs text-muted-foreground">When bid success drops below 90%</p>
                    </div>
                    <Switch
                      id="bid-failure"
                      checked={preferences.bidFailureAlerts}
                      onCheckedChange={(checked) => updatePreference("bidFailureAlerts", checked)}
                      className="data-[state=checked]:bg-cockpit-profit"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="bg-cockpit-border border-cockpit-hover text-muted-foreground hover:text-foreground"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-cockpit-profit hover:bg-cockpit-profit/90 text-white"
          >
            {isSaving ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Preferences"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}