import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, ArrowRight, User, Building2, Factory, FileCheck, Gauge, Sparkles } from "lucide-react";

interface CompletionStepProps {
  profileData: {
    full_name: string;
    email: string;
    phone: string;
    has_parent_company: boolean;
    parent_company_name: string;
    gst_number: string;
    gst_verified: boolean;
    has_prolt_meter: boolean | null;
    prolt_meter_number: string;
  };
  industriesCount: number;
  completionPercentage: number;
  onGoToDashboard: () => void;
  onEditProfile: () => void;
}

const CompletionStep = ({ 
  profileData, 
  industriesCount, 
  completionPercentage, 
  onGoToDashboard,
  onEditProfile
}: CompletionStepProps) => {
  const sections = [
    {
      icon: User,
      title: "Basic Information",
      complete: !!(profileData.full_name && profileData.email && profileData.phone),
      details: profileData.full_name || "Not provided"
    },
    {
      icon: Building2,
      title: "Company Structure",
      complete: true,
      details: profileData.has_parent_company 
        ? profileData.parent_company_name 
        : "Individual Industry"
    },
    {
      icon: Factory,
      title: "Industries",
      complete: industriesCount > 0,
      details: industriesCount > 0 
        ? `${industriesCount} ${industriesCount === 1 ? 'industry' : 'industries'} added` 
        : "No industries added"
    },
    {
      icon: FileCheck,
      title: "GST Verification",
      complete: profileData.gst_verified,
      details: profileData.gst_verified 
        ? "Verified" 
        : profileData.gst_number 
          ? "Pending verification" 
          : "Not provided"
    },
    {
      icon: Gauge,
      title: "Prolt Meter",
      complete: profileData.has_prolt_meter !== null,
      details: profileData.has_prolt_meter === true 
        ? profileData.prolt_meter_number || "Meter connected" 
        : profileData.has_prolt_meter === false 
          ? "Request submitted" 
          : "Not configured"
    }
  ];

  return (
    <div className="max-w-xl mx-auto">
      <Card className="border-primary/20">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
            <Sparkles className="w-8 h-8 text-green-500" />
          </div>
          <CardTitle className="text-2xl">Profile Setup Complete!</CardTitle>
          <CardDescription className="text-base mt-2">
            You're all set to start managing your energy with Prolt
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Completion Progress */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="text-3xl font-bold text-primary">{completionPercentage}%</span>
              <span className="text-muted-foreground">complete</span>
            </div>
            <Progress value={completionPercentage} className="h-2" />
            {completionPercentage < 100 && (
              <p className="text-sm text-muted-foreground">
                Complete more sections to unlock all features
              </p>
            )}
          </div>

          {/* Sections Summary */}
          <div className="space-y-2">
            {sections.map((section, index) => (
              <div 
                key={index}
                className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  section.complete 
                    ? 'bg-green-500/10 text-green-500' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {section.complete ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <section.icon className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{section.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{section.details}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-2">
            <Button 
              onClick={onGoToDashboard}
              size="lg"
              className="gap-2"
            >
              Go to Dashboard
              <ArrowRight className="w-4 h-4" />
            </Button>
            {completionPercentage < 100 && (
              <Button 
                variant="outline" 
                onClick={onEditProfile}
              >
                Complete Remaining Sections
              </Button>
            )}
          </div>

          <p className="text-xs text-center text-muted-foreground">
            You can update your profile anytime from "My Profile" in the menu
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CompletionStep;
