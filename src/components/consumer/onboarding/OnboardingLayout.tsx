import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ArrowLeft, CheckCircle2, HelpCircle, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ProfileCompletionBadge } from "@/components/consumer/ProfileCompletionBadge";

interface OnboardingStep {
  id: string;
  label: string;
  completed: boolean;
  active: boolean;
}

interface OnboardingLayoutProps {
  steps: OnboardingStep[];
  currentStepIndex: number;
  completionPercentage: number;
  customerId: string;
  children: React.ReactNode;
  /** Show full navigation (back, help, settings, profile) - used in profile edit mode */
  showFullNav?: boolean;
}

const OnboardingLayout = ({
  steps,
  currentStepIndex,
  completionPercentage,
  customerId,
  children,
  showFullNav = false
}: OnboardingLayoutProps) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 font-outfit">
      {/* Simplified Header - Only Logo + Theme + Profile */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            {/* Left: Back button (if full nav) + Logo */}
            <div className="flex items-center gap-3">
              {showFullNav && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/consumer-home")}
                    className="text-muted-foreground hover:text-foreground h-8"
                  >
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    <span className="hidden sm:inline">Back</span>
                  </Button>
                  <div className="h-4 w-px bg-border hidden sm:block" />
                </>
              )}
              <ProltLogo size="md" onClick={() => navigate("/")} />
            </div>

            {/* Right: Theme + Profile */}
            <div className="flex items-center gap-2">
              {showFullNav && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/help")}
                    className="hidden sm:flex h-8"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/settings")}
                    className="hidden sm:flex h-8"
                  >
                    <Settings className="w-4 h-4" />
                  </Button>
                </>
              )}
              <ThemeToggle />
              {showFullNav && <ProfileMenu />}
            </div>
          </div>
        </div>
      </header>

      {/* Page Heading with Steps - Inside content area */}
      <div className="bg-muted/30 border-b border-border">
        <div className="w-[95%] max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {/* Left: Title + Customer ID */}
            <div>
              <h1 className="text-xl font-semibold">Consumer Profile</h1>
              {customerId && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono bg-background text-muted-foreground border border-border/50 mt-1">
                  {customerId}
                </span>
              )}
            </div>

            {/* Center: Step Indicators - Desktop */}
            <div className="hidden md:flex items-center gap-2">
              {steps.map((step, index) => (
                <div key={step.id} className="flex items-center gap-2">
                  <div className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all
                    ${step.completed 
                      ? 'bg-primary text-primary-foreground' 
                      : step.active 
                        ? 'bg-primary/20 text-primary border-2 border-primary' 
                        : 'bg-muted text-muted-foreground'
                    }
                  `}>
                    {step.completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : index + 1}
                  </div>
                  <span className={`text-sm ${step.active ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                    {step.label}
                  </span>
                  {index < steps.length - 1 && (
                    <div className={`w-6 h-0.5 ${step.completed ? 'bg-primary' : 'bg-border'}`} />
                  )}
                </div>
              ))}
            </div>

            {/* Right: Profile Completion Badge */}
            <ProfileCompletionBadge 
              percentage={completionPercentage} 
              size="sm"
            />
          </div>

          {/* Mobile Step Indicator */}
          <div className="md:hidden mt-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-muted-foreground">
                Step {currentStepIndex + 1} of {steps.length}
              </span>
              <span className="text-xs font-medium">{steps[currentStepIndex]?.label}</span>
            </div>
            <div className="flex gap-1">
              {steps.map((step) => (
                <div 
                  key={step.id}
                  className={`h-1 flex-1 rounded-full transition-colors ${
                    step.completed ? 'bg-primary' : step.active ? 'bg-primary/50' : 'bg-border'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area - Expanded to use more screen width */}
      <div className="w-[95%] max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </div>
    </div>
  );
};

export default OnboardingLayout;
