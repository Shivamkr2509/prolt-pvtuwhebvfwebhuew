import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Loader2, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ProltLoaderAnimation } from "@/components/ProltLoaderAnimation";

interface ProcessingStep {
  id: number;
  title: string;
  description: string;
  duration: number;
  completed: boolean;
}

const PROCESSING_STEPS: ProcessingStep[] = [
  { id: 1, title: "Reading DISCOM bills", description: "Parsing uploaded DISCOM CSV data...", duration: 2000, completed: false },
  { id: 2, title: "Extracting ToD patterns", description: "Analyzing time-of-day consumption...", duration: 2000, completed: false },
  { id: 3, title: "Aggregating OA bills", description: "Processing OA charges and obligations...", duration: 2500, completed: false },
  { id: 4, title: "Applying predictive model", description: "Running optimization algorithms...", duration: 3000, completed: false },
  { id: 5, title: "Reconciling OA vs DISCOM", description: "Computing energy source mix...", duration: 2000, completed: false },
  { id: 6, title: "Computing consumer-wise savings", description: "Calculating per-consumer opportunities...", duration: 2500, completed: false },
  { id: 7, title: "Computing portfolio-wide savings", description: "Aggregating portfolio analytics...", duration: 2000, completed: false },
  { id: 8, title: "Preparing dashboard", description: "Finalizing your savings report...", duration: 2000, completed: false },
];

interface ProcessingAnimationProps {
  isActive: boolean;
  onCancel: () => void;
  onComplete: () => void;
}

export function ProcessingAnimation({ isActive, onCancel, onComplete }: ProcessingAnimationProps) {
  const [progress, setProgress] = useState(0);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [steps, setSteps] = useState<ProcessingStep[]>(PROCESSING_STEPS.map(s => ({ ...s, completed: false })));
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setProgress(0);
      setCurrentStepIndex(0);
      setSteps(PROCESSING_STEPS.map(s => ({ ...s, completed: false })));
      setCancelled(false);
      return;
    }

    if (cancelled) return;

    const totalDuration = PROCESSING_STEPS.reduce((sum, s) => sum + s.duration, 0);
    let elapsed = 0;

    const progressInterval = setInterval(() => {
      if (cancelled) return;
      elapsed += 100;
      const newProgress = Math.min((elapsed / totalDuration) * 100, 100);
      setProgress(newProgress);
      
      if (newProgress >= 100) {
        clearInterval(progressInterval);
      }
    }, 100);

    let stepDelay = 0;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    
    PROCESSING_STEPS.forEach((step, index) => {
      stepDelay += step.duration;
      const timeout = setTimeout(() => {
        if (cancelled) return;
        setSteps(prev => prev.map((s, i) => 
          i === index ? { ...s, completed: true } : s
        ));
        setCurrentStepIndex(index + 1);
        
        if (index === PROCESSING_STEPS.length - 1) {
          setTimeout(() => {
            if (!cancelled) onComplete();
          }, 500);
        }
      }, stepDelay);
      timeouts.push(timeout);
    });

    return () => {
      clearInterval(progressInterval);
      timeouts.forEach(t => clearTimeout(t));
    };
  }, [isActive, cancelled, onComplete]);

  const handleCancel = () => {
    setCancelled(true);
    onCancel();
  };

  if (!isActive) return null;

  return (
    <Card className="border-accent/30 shadow-xl">
      <CardContent className="p-6">
        <div className="flex items-center gap-6">
          {/* Compact Loader */}
          <div className="flex-shrink-0">
            <ProltLoaderAnimation progress={progress} size="sm" />
          </div>
          
          {/* Progress Content */}
          <div className="flex-1 space-y-4">
            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">Processing Portfolio Data...</span>
                <span className="text-muted-foreground">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
            
            {/* Current Step */}
            <div className="flex items-center gap-3 p-3 bg-accent/10 rounded-lg">
              {currentStepIndex < PROCESSING_STEPS.length ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  <div>
                    <p className="text-sm font-medium">{steps[currentStepIndex]?.title}</p>
                    <p className="text-xs text-muted-foreground">{steps[currentStepIndex]?.description}</p>
                  </div>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-green-500" />
                  <p className="text-sm font-medium text-green-500">Processing Complete!</p>
                </>
              )}
            </div>
            
            {/* Step indicators */}
            <div className="flex gap-1">
              {steps.map((step, index) => (
                <div 
                  key={step.id}
                  className={`flex-1 h-1.5 rounded-full transition-all ${
                    step.completed 
                      ? 'bg-green-500' 
                      : index === currentStepIndex 
                      ? 'bg-accent animate-pulse' 
                      : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          </div>
          
          {/* Cancel Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCancel}
            className="flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
