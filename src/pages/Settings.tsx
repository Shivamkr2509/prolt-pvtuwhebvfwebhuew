import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { User, Bell, Key, Shield, ArrowLeft, Copy, Eye, EyeOff, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import ProfileMenu from "@/components/ProfileMenu";
import { NotificationBell } from "@/components/consumer/NotificationBell";
import Breadcrumb from "@/components/Breadcrumb";

import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showApiKey, setShowApiKey] = useState(false);
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('prolt_notification_prefs');
      if (saved) return JSON.parse(saved);
    } catch { /* ignore */ }
    return {
      email: true,
      push: false,
      bills: true,
      statusUpdates: true,
      marketAlerts: true,
      reports: true,
      system: false,
      sound: true,
      soundVolume: 'medium',
    };
  });

  const updatePref = (key: string, value: any) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    localStorage.setItem('prolt_notification_prefs', JSON.stringify(updated));
  };

  const handleSaveProfile = () => {
    toast({
      title: "Profile Updated",
      description: "Your profile information has been saved successfully.",
    });
  };

  const handleCopyApiKey = () => {
    navigator.clipboard.writeText("pk_live_51234567890abcdef");
    toast({
      title: "API Key Copied",
      description: "API key has been copied to clipboard.",
    });
  };

  const handleGenerateNewKey = () => {
    toast({
      title: "New API Key Generated",
      description: "Your new API key has been generated. Please store it securely.",
    });
  };

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      {/* Navigation */}
      <nav className="border-b border-border/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="mr-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/help")}>
              Help
            </Button>
            <NotificationBell />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8 flex-1">
        <Breadcrumb items={[{ label: "Settings" }]} />

        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Settings</h1>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-muted">
              <TabsTrigger value="profile" className="gap-2 data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">
                <User className="w-4 h-4" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2 data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">
                <Bell className="w-4 h-4" />
                Notifications
              </TabsTrigger>
              <TabsTrigger value="apikeys" className="gap-2 data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">
                <Key className="w-4 h-4" />
                API Keys
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2 data-[state=active]:bg-secondary data-[state=active]:text-secondary-foreground">
                <Shield className="w-4 h-4" />
                Security
              </TabsTrigger>
            </TabsList>

            {/* Profile Tab */}
            <TabsContent value="profile" className="mt-6 space-y-6">
              <Card className="p-6 bg-card border-border/40">
                <h2 className="text-xl font-semibold mb-6">Profile Information</h2>
                
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input id="firstName" defaultValue="Admin" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input id="lastName" defaultValue="User" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" defaultValue="admin@probus.com" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" type="tel" defaultValue="+91 98765 43210" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="company">Company Name</Label>
                    <Input id="company" defaultValue="Probus SmartThings" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      placeholder="Tell us about yourself..."
                      className="min-h-[100px]"
                    />
                  </div>

                  <Button onClick={handleSaveProfile} variant="secondary">
                    Save Changes
                  </Button>
                </div>
              </Card>

              <Card className="p-6 glass-card border-border/50">
                <h2 className="text-xl font-semibold mb-6">Preferences</h2>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select defaultValue="en">
                      <SelectTrigger id="language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="hi">हिन्दी (Hindi)</SelectItem>
                        <SelectItem value="mr">मराठी (Marathi)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select defaultValue="ist">
                      <SelectTrigger id="timezone">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ist">IST (India Standard Time)</SelectItem>
                        <SelectItem value="utc">UTC</SelectItem>
                        <SelectItem value="est">EST (Eastern Time)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dateFormat">Date Format</Label>
                    <Select defaultValue="dmy">
                      <SelectTrigger id="dateFormat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dmy">DD/MM/YYYY</SelectItem>
                        <SelectItem value="mdy">MM/DD/YYYY</SelectItem>
                        <SelectItem value="ymd">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="mt-6 space-y-6">
              {/* Delivery Channels */}
              <Card className="p-6 bg-card border-border/40">
                <h2 className="text-xl font-semibold mb-6">Delivery Channels</h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Email Notifications</h3>
                      <p className="text-sm text-muted-foreground">Receive updates and alerts via email</p>
                    </div>
                    <Switch checked={notifications.email} onCheckedChange={(v) => updatePref('email', v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Push Notifications</h3>
                      <p className="text-sm text-muted-foreground">Get instant notifications in your browser</p>
                    </div>
                    <Switch checked={notifications.push} onCheckedChange={(v) => updatePref('push', v)} />
                  </div>
                </div>
              </Card>

              {/* Notification Categories */}
              <Card className="p-6 bg-card border-border/40">
                <h2 className="text-xl font-semibold mb-6">Notification Categories</h2>
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium">Bill Alerts</h4>
                      <p className="text-sm text-muted-foreground">DISCOM bill upload reminders, bill processing status</p>
                    </div>
                    <Switch checked={notifications.bills} onCheckedChange={(v) => updatePref('bills', v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium">Status Updates</h4>
                      <p className="text-sm text-muted-foreground">Energy request status changes, onboarding progress</p>
                    </div>
                    <Switch checked={notifications.statusUpdates} onCheckedChange={(v) => updatePref('statusUpdates', v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium">Market Alerts</h4>
                      <p className="text-sm text-muted-foreground">IEX price spikes, demand surcharges, renewable forecasts</p>
                    </div>
                    <Switch checked={notifications.marketAlerts} onCheckedChange={(v) => updatePref('marketAlerts', v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium">Reports & Exports</h4>
                      <p className="text-sm text-muted-foreground">Monthly savings reports, PDF exports ready</p>
                    </div>
                    <Switch checked={notifications.reports} onCheckedChange={(v) => updatePref('reports', v)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium">System Updates</h4>
                      <p className="text-sm text-muted-foreground">Platform maintenance, feature announcements</p>
                    </div>
                    <Switch checked={notifications.system} onCheckedChange={(v) => updatePref('system', v)} />
                  </div>
                </div>
              </Card>

              {/* Sound Preferences */}
              <Card className="p-6 bg-card border-border/40">
                <h2 className="text-xl font-semibold mb-6">Sound Preferences</h2>
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">Notification Sound</h3>
                      <p className="text-sm text-muted-foreground">Play a sound when notifications arrive</p>
                    </div>
                    <Switch checked={notifications.sound} onCheckedChange={(v) => updatePref('sound', v)} />
                  </div>
                  {notifications.sound && (
                    <div className="space-y-2">
                      <Label>Volume</Label>
                      <Select value={notifications.soundVolume} onValueChange={(v) => updatePref('soundVolume', v)}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </Card>
            </TabsContent>

            {/* API Keys Tab */}
            <TabsContent value="apikeys" className="mt-6">
              <Card className="p-6 glass-card border-border/50">
                <h2 className="text-xl font-semibold mb-2">API Keys</h2>
                <p className="text-sm text-muted-foreground mb-6">
                  Manage your API keys for integrations and external services. Keep these secure and never share them publicly.
                </p>

                <div className="space-y-6">
                  <div className="p-4 rounded-lg bg-secondary/30 border border-border/50">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-medium mb-1">Production API Key</h3>
                        <p className="text-sm text-muted-foreground">
                          Created on Jan 20, 2025 • Last used 2 hours ago
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        type={showApiKey ? "text" : "password"}
                        value="pk_live_51234567890abcdef"
                        className="font-mono text-sm"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setShowApiKey(!showApiKey)}
                      >
                        {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                      <Button variant="outline" size="icon" onClick={handleCopyApiKey}>
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border-2 border-dashed border-border">
                    <h3 className="font-medium mb-2">Need a new API key?</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Generate a new API key for testing or production use. Make sure to store it securely.
                    </p>
                    <Button variant="outline" onClick={handleGenerateNewKey}>
                      <Key className="w-4 h-4 mr-2" />
                      Generate New API Key
                    </Button>
                  </div>

                  <div className="p-4 rounded-lg bg-warning/10 border border-warning/30">
                    <h3 className="font-medium text-warning mb-2">Security Warning</h3>
                    <p className="text-sm text-muted-foreground">
                      Never share your API keys or commit them to version control. If you believe a key has been compromised, revoke it immediately and generate a new one.
                    </p>
                  </div>
                </div>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="mt-6 space-y-6">
              <Card className="p-6 glass-card border-border/50">
                <h2 className="text-xl font-semibold mb-6">Change Password</h2>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword">Current Password</Label>
                    <Input id="currentPassword" type="password" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newPassword">New Password</Label>
                    <Input id="newPassword" type="password" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                    <Input id="confirmPassword" type="password" />
                  </div>

                  <Button className="bg-success hover:bg-success/90">
                    Update Password
                  </Button>
                </div>
              </Card>

              <Card className="p-6 glass-card border-border/50">
                <h2 className="text-xl font-semibold mb-6">Two-Factor Authentication</h2>
                
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium mb-2">Enable 2FA</h3>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <Button variant="outline">Enable 2FA</Button>
                </div>
              </Card>

              <Card className="p-6 glass-card border-destructive/30">
                <h2 className="text-xl font-semibold text-destructive mb-2">Danger Zone</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Irreversible actions that will permanently affect your account
                </p>
                
                <div className="space-y-4">
                  <div className="flex items-start justify-between p-4 rounded-lg border border-border">
                    <div>
                      <h3 className="font-medium mb-1">Delete Account</h3>
                      <p className="text-sm text-muted-foreground">
                        Permanently delete your account and all associated data
                      </p>
                    </div>
                    <Button variant="destructive">Delete Account</Button>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Settings;
