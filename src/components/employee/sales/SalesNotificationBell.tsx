import { useState } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSalesNotificationsSafe } from "@/contexts/SalesNotificationContext";
import SalesNotificationPanel from "./SalesNotificationPanel";

const SalesNotificationBell = () => {
  const [open, setOpen] = useState(false);
  const ctx = useSalesNotificationsSafe();
  const unreadCount = ctx?.unreadCount ?? 0;
  const actionRequiredCount = ctx?.actionRequiredCount ?? 0;
  const hasAction = actionRequiredCount > 0;

  return (
    <>
      <Button variant="ghost" size="icon" className="relative" onClick={() => setOpen(true)}>
        <Bell className={cn("w-4 h-4", hasAction ? "text-amber-500" : "text-muted-foreground")} />
        {unreadCount > 0 && (
          <span className={cn(
            "absolute -top-0.5 -right-0.5 min-w-[16px] h-4 rounded-full text-[10px] font-bold flex items-center justify-center px-1",
            hasAction
              ? "bg-amber-500 text-white animate-pulse"
              : "bg-destructive text-destructive-foreground"
          )}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>
      {ctx && <SalesNotificationPanel open={open} onOpenChange={setOpen} />}
    </>
  );
};

export default SalesNotificationBell;
