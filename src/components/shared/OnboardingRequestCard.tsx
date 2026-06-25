import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, ArrowRight } from "lucide-react";

interface OnboardingRequestCardProps {
  onRequestCall: () => void;
  heading?: string;
  subtext?: string;
  buttonLabel?: string;
}

export const OnboardingRequestCard = ({
  onRequestCall,
  heading = "Ready to Start Saving with Prolt?",
  subtext = "\"Connect with our onboarding team to fast-track your setup and installation process.\"",
  buttonLabel = "Get Started",
}: OnboardingRequestCardProps) => {
  return (
    <Card className="relative overflow-hidden border-secondary/30 bg-gradient-to-br from-secondary/10 via-background to-accent/5">
      <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />

      <div className="relative px-5 py-4 space-y-3">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Get Started</span>
          </div>
          <h3 className="text-base font-semibold text-foreground leading-snug">{heading}</h3>
        </div>

        <p className="text-sm text-muted-foreground">{subtext}</p>

        <div className="flex justify-end pt-1">
          <Button
            onClick={onRequestCall}
            className="bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-2 shadow-md hover:shadow-lg transition-all"
          >
            {buttonLabel}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default OnboardingRequestCard;
