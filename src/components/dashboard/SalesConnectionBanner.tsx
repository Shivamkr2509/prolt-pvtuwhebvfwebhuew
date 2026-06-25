import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Phone, Sparkles, ArrowRight } from "lucide-react";

interface SalesConnectionBannerProps {
  onRequestCall: () => void;
}

export const SalesConnectionBanner = ({ onRequestCall }: SalesConnectionBannerProps) => {
  return (
    <Card className="relative overflow-hidden border-secondary/30 bg-gradient-to-br from-secondary/10 via-background to-accent/5">
      <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />

      <div className="relative px-5 py-4 space-y-3">
        {/* Header */}
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-secondary" />
            <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Get Started</span>
          </div>
          <h3 className="text-base font-semibold text-foreground leading-snug">
            Connect with our onboarding team
          </h3>
        </div>

        {/* Two concise lines */}
        <div className="space-y-0.5">
          <p className="text-sm text-muted-foreground">Activate your Prolt experience.</p>
          <p className="text-sm text-muted-foreground">Our team will guide you through setup.</p>
        </div>

        {/* Icon + CTA in one row */}
        <div className="flex items-center justify-between pt-1">
          <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center">
            <Phone className="w-5 h-5 text-secondary" />
          </div>
          <Button
            onClick={onRequestCall}
            className="bg-secondary hover:bg-secondary/90 text-secondary-foreground gap-2 shadow-md hover:shadow-lg transition-all"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};
