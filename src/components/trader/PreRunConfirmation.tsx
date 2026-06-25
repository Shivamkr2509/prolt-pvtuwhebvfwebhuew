import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Calendar, 
  Building2, 
  Zap, 
  AlertTriangle,
  Rocket
} from "lucide-react";
import { TraderSummary } from "./types";

interface PreRunConfirmationProps {
  summary: TraderSummary;
  onRunEngine: () => void;
  hasErrors: boolean;
}

export function PreRunConfirmation({ summary, onRunEngine, hasErrors }: PreRunConfirmationProps) {
  return (
    <Card className="bg-card border-border/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Rocket className="w-5 h-5 text-secondary" />
          Pre-Run Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-muted/30 rounded-xl p-4 text-center">
            <Users className="w-8 h-8 mx-auto mb-2 text-secondary" />
            <p className="text-2xl font-bold">{summary.totalConsumers}</p>
            <p className="text-xs text-muted-foreground">Total Consumers</p>
          </div>
          <div className="bg-muted/30 rounded-xl p-4 text-center">
            <Calendar className="w-8 h-8 mx-auto mb-2 text-secondary" />
            <p className="text-2xl font-bold">{summary.totalMonths}</p>
            <p className="text-xs text-muted-foreground">Months of Data</p>
          </div>
          <div className="bg-muted/30 rounded-xl p-4 text-center">
            <Building2 className="w-8 h-8 mx-auto mb-2 text-blue-500" />
            <p className="text-2xl font-bold">{summary.discomBillsDetected}</p>
            <p className="text-xs text-muted-foreground">DISCOM Bills</p>
          </div>
          <div className="bg-muted/30 rounded-xl p-4 text-center">
            <Zap className="w-8 h-8 mx-auto mb-2 text-amber-500" />
            <p className="text-2xl font-bold">{summary.oaBillsDetected}</p>
            <p className="text-xs text-muted-foreground">OA Bills</p>
          </div>
          <div className="bg-muted/30 rounded-xl p-4 text-center">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-2xl font-bold">{summary.missingOaBills}</p>
            <p className="text-xs text-muted-foreground">Missing OA Bills</p>
          </div>
        </div>

        {summary.missingOaBills > 0 && (
          <div className="flex items-center gap-2 text-sm text-amber-600 bg-amber-500/10 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {summary.missingOaBills} consumer(s) don't have OA bills attached. 
              The analysis will proceed using DISCOM-only data for these entries.
            </span>
          </div>
        )}

        <div className="flex justify-center pt-4">
          <Button 
            size="lg" 
            variant="secondary"
            onClick={onRunEngine}
            disabled={hasErrors}
            className="px-8"
          >
            <Rocket className="w-5 h-5 mr-2" />
            Run Savings Engine (Phase 2)
          </Button>
        </div>

        {hasErrors && (
          <p className="text-center text-sm text-destructive">
            Please fix validation errors before running the engine
          </p>
        )}
      </CardContent>
    </Card>
  );
}
