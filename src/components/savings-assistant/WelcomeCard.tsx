import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, PenLine, Search } from "lucide-react";

interface WelcomeCardProps {
  onUploadPath: () => void;
  onManualPath: () => void;
}

export function WelcomeCard({ onUploadPath, onManualPath }: WelcomeCardProps) {
  return (
    <Card className="border-0 shadow-lg bg-card">
      <CardContent className="p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
            <Search className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Smart Savings Calculator
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter your ToD consumption data. We'll show how much you could save by mixing IEX (OA) and DISCOM purchases.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={onUploadPath}
            size="default"
            className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2 flex-1"
          >
            <Upload className="w-4 h-4" />
            Upload Bills
          </Button>
          
          <Button
            onClick={onManualPath}
            variant="outline"
            size="default"
            className="gap-2 flex-1"
          >
            <PenLine className="w-4 h-4" />
            Enter ToD Manually
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
