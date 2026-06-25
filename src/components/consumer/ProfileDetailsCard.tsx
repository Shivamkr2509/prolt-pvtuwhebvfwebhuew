import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Building2, MapPin, Zap, Gauge, Eye } from "lucide-react";

interface ProfileDetailsCardProps {
  profile: {
    full_name?: string;
    email?: string;
    uses_open_access?: boolean;
    customer_id?: string;
  } | null;
  industry: {
    industry_name?: string;
    state?: string;
    discom?: string;
    voltage_level?: string;
    sanctioned_load?: string;
  } | null;
  profileCompletion?: number;
}

export function ProfileDetailsCard({ profile, industry, profileCompletion = 0 }: ProfileDetailsCardProps) {
  const navigate = useNavigate();
  
  const factoryName = industry?.industry_name || "Factory Name";
  const state = industry?.state || "—";
  const discom = industry?.discom || "—";
  const voltageLevel = industry?.voltage_level || "—";
  const sanctionedLoad = industry?.sanctioned_load || "—";
  const usesOpenAccess = profile?.uses_open_access ?? false;

  return (
    <Card className="border-border/40 bg-card/50 backdrop-blur-sm relative">
      {/* Eye icon to open profile */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 h-7 w-7 text-muted-foreground hover:text-foreground z-10"
        onClick={() => navigate("/consumer-profile")}
        title="View Profile"
      >
        <Eye className="w-4 h-4" />
      </Button>

      <CardContent className="p-5">
        {/* Account Number */}
        <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
          A/C: {profile?.customer_id || "PROLT-00000"}
        </p>
          
        {/* Profile Completion Progress */}
        <div className="w-full mt-2 mb-4">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-muted-foreground">Profile Completion</span>
            <span className={`font-medium ${profileCompletion >= 80 ? 'text-primary' : profileCompletion >= 50 ? 'text-amber-500' : 'text-muted-foreground'}`}>
              {profileCompletion}%
            </span>
          </div>
          <Progress 
            value={profileCompletion} 
            className="h-1.5"
          />
        </div>

        <Separator className="my-4" />

        {/* Factory Details Grid */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Building2 className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Company Name</p>
              <p className="text-sm font-medium text-foreground truncate">{factoryName}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">State & DISCOM</p>
              <p className="text-sm font-medium text-foreground">{state} • {discom}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Zap className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Supply Type</p>
              <p className="text-sm font-medium text-foreground">{voltageLevel}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Gauge className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wide">Sanctioned Load</p>
              <p className="text-sm font-medium text-foreground">{sanctionedLoad}</p>
            </div>
          </div>
        </div>

        {/* OA Status Badge */}
        <div className="mt-4">
          <Badge 
            variant={usesOpenAccess ? "default" : "secondary"}
            className={`w-full justify-center py-1.5 ${
              usesOpenAccess 
                ? "bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20" 
                : "bg-muted text-muted-foreground"
            }`}
          >
            <Zap className="w-3 h-3 mr-1.5" />
            Open Access: {usesOpenAccess ? "Active" : "Inactive"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
