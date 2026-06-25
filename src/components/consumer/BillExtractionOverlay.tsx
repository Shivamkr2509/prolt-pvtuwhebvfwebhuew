import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";
import { ProltLoaderAnimation } from "@/components/ProltLoaderAnimation";
import { cn } from "@/lib/utils";

export type ExtractionStatus = 'idle' | 'extracting' | 'success' | 'error';

interface BillExtractionOverlayProps {
  isOpen: boolean;
  status: ExtractionStatus;
  onCancel: () => void;
  onRetry: () => void;
  onDismiss: () => void;
}

export function BillExtractionOverlay({
  isOpen,
  status,
  onCancel,
  onRetry,
  onDismiss,
}: BillExtractionOverlayProps) {
  // Add cursor-wait to body when extracting
  useEffect(() => {
    if (isOpen && status === 'extracting') {
      document.body.style.cursor = 'wait';
      return () => {
        document.body.style.cursor = '';
      };
    }
  }, [isOpen, status]);

  // Handle escape key for cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && status === 'extracting') {
        onCancel();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, status, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center",
        "bg-background/80 backdrop-blur-sm",
        "animate-in fade-in duration-200"
      )}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="extraction-title"
      aria-describedby="extraction-description"
    >
      <div className="flex flex-col items-center gap-6 p-8 max-w-md text-center animate-in zoom-in-95 duration-200">
        {status === 'extracting' && (
          <>
            <ProltLoaderAnimation size="lg" showScanLine />
            
            <div className="space-y-2">
              <h2 
                id="extraction-title" 
                className="text-xl font-semibold text-foreground"
                aria-live="polite"
              >
                Extracting bill details…
              </h2>
              <p 
                id="extraction-description" 
                className="text-sm text-muted-foreground"
              >
                We're reading your DISCOM bill and auto-filling connection details. 
                This may take up to 30 seconds.
              </p>
              <p className="text-xs text-muted-foreground/80 mt-2">
                Please don't close or refresh this page.
              </p>
            </div>

            <button
              onClick={onCancel}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
            >
              Cancel Extraction
            </button>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="p-4 rounded-full bg-destructive/10">
              <XCircle className="w-12 h-12 text-destructive" />
            </div>
            
            <div className="space-y-2">
              <h2 
                id="extraction-title" 
                className="text-xl font-semibold text-foreground"
              >
                Couldn't extract bill details
              </h2>
              <p 
                id="extraction-description" 
                className="text-sm text-muted-foreground"
              >
                Please enter details manually or try uploading again.
              </p>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={onRetry}>
                Try Again
              </Button>
              <Button onClick={onDismiss}>
                Enter Manually
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
