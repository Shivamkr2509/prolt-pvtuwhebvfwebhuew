import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, Loader2, X } from "lucide-react";

interface TraderParsingProgressProps {
  onComplete: () => void;
  onCancel: () => void;
}

const STEPS = [
  { label: "Parsing customer files", duration: 2500 },
  { label: "Parsing DISCOM bills", duration: 2000 },
  { label: "Parsing OA bills", duration: 2000 },
  { label: "Mapping OA daily obligations", duration: 2500 },
  { label: "Matching IEX prices", duration: 2500 },
  { label: "Running predicted price model", duration: 3000 },
  { label: "Generating OA settlement", duration: 2500 },
  { label: "Calculating savings opportunities", duration: 2000 },
];

export function TraderParsingProgress({ onComplete, onCancel }: TraderParsingProgressProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let totalTime = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];

    STEPS.forEach((step, index) => {
      const timer = setTimeout(() => {
        setCurrentStep(index + 1);
        setProgress(((index + 1) / STEPS.length) * 100);
      }, totalTime + step.duration);
      timers.push(timer);
      totalTime += step.duration;
    });

    // Complete after all steps
    const completeTimer = setTimeout(() => {
      onComplete();
    }, totalTime + 500);
    timers.push(completeTimer);

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [onComplete]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="w-full max-w-xl">
        <CardContent className="pt-8 pb-6">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/20 mb-4">
              <Loader2 className="w-8 h-8 text-secondary animate-spin" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Processing Your Portfolio</h2>
            <p className="text-muted-foreground mt-1">
              Analyzing {currentStep} of {STEPS.length} steps
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <Progress value={progress} className="h-2" />
            <p className="text-center text-sm text-muted-foreground mt-2">
              {Math.round(progress)}% Complete
            </p>
          </div>

          {/* Steps List */}
          <div className="space-y-3">
            {STEPS.map((step, index) => {
              const isComplete = index < currentStep;
              const isCurrent = index === currentStep;
              
              return (
                <div 
                  key={index}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    isComplete ? 'bg-secondary/10' : 
                    isCurrent ? 'bg-muted' : 
                    'opacity-50'
                  }`}
                >
                  {isComplete ? (
                    <CheckCircle className="w-5 h-5 text-secondary flex-shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-secondary animate-spin flex-shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 flex-shrink-0" />
                  )}
                  <span className={`text-sm ${isComplete || isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Cancel Button */}
          <div className="text-center mt-6">
            <Button variant="ghost" size="sm" onClick={onCancel}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
