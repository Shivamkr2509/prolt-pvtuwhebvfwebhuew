import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, Plus, LucideIcon } from "lucide-react";
import { GlowPillBadge } from "./GlowPillBadge";
import { cn } from "@/lib/utils";

export interface ProfileDataItem {
  label: string;
  value: string | null | undefined;
  verified?: boolean;
  showAddLink?: boolean;
  addLabel?: string;
}

interface ProfileViewCardProps {
  title: string;
  icon: LucideIcon;
  data: ProfileDataItem[];
  onEdit: () => void;
  className?: string;
  hideEditButton?: boolean;
  variant?: "default" | "grid";
}

export const ProfileViewCard = ({
  title,
  icon: Icon,
  data,
  onEdit,
  className,
  hideEditButton = false,
  variant = "default",
}: ProfileViewCardProps) => {
  return (
    <Card className={cn("relative bg-card border-border", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2 text-secondary">
            <Icon className="w-5 h-5 text-secondary" />
            {title}
          </CardTitle>
          {!hideEditButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="text-secondary hover:text-secondary/80 hover:bg-secondary/10 gap-1.5 h-8"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {variant === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {data.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.value || "—"}
                  </p>
                  {item.verified && (
                    <GlowPillBadge variant="success" showIcon className="text-[10px] px-1.5 py-0.5">
                      ✓
                    </GlowPillBadge>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-0">
            {data.map((item, index) => (
              <div
                key={item.label}
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center py-3",
                  index < data.length - 1 && "border-b border-border/40"
                )}
              >
                <span className="text-sm text-muted-foreground w-40 shrink-0">
                  {item.label}
                </span>
                <div className="flex items-center gap-2 flex-1">
                  {item.value ? (
                    <>
                      <span className="text-sm font-medium text-foreground">
                        {item.value}
                      </span>
                      {item.verified && (
                        <GlowPillBadge variant="success" showIcon>
                          Verified
                        </GlowPillBadge>
                      )}
                    </>
                  ) : item.showAddLink ? (
                    <button
                      onClick={onEdit}
                      className="text-sm text-secondary hover:text-secondary/80 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {item.addLabel || `Add ${item.label}`}
                    </button>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
