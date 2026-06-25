import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface ProfileEditFormProps {
  title: string;
  onBack: () => void;
  onSave: () => void;
  isSaving?: boolean;
  hasChanges?: boolean;
  children: React.ReactNode;
  className?: string;
}

export const ProfileEditForm = ({
  title,
  onBack,
  onSave,
  isSaving = false,
  hasChanges = false,
  children,
  className,
}: ProfileEditFormProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={cn("space-y-6", className)}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <span className="text-muted-foreground">|</span>
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        </div>
      </div>

      {/* Form Legend */}
      <div className="flex items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border-2 border-warning bg-warning/10" />
          <span className="text-muted-foreground">Modified (unsaved)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded border-2 border-success bg-success/10" />
          <span className="text-muted-foreground">Saved</span>
        </div>
      </div>

      {/* Form Content */}
      <Card>
        <CardContent className="pt-6">
          {children}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
        <Button variant="outline" onClick={onBack} disabled={isSaving}>
          Cancel
        </Button>
        <Button 
          onClick={onSave} 
          disabled={isSaving || !hasChanges}
          className="gap-2"
        >
          {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Changes
        </Button>
      </div>
    </motion.div>
  );
};
