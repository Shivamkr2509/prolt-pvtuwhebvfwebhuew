import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X, Upload, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths } from "date-fns";
import { useNavigate } from "react-router-dom";

interface BillUploadReminderProps {
  profileId: string;
  usesOpenAccess?: boolean;
  oaStartDate?: string | null;
}

interface PendingReminder {
  type: 'discom' | 'oa_daily';
  month?: string;
  date?: string;
}

export function BillUploadReminder({ profileId }: BillUploadReminderProps) {
  const navigate = useNavigate();
  const [pendingReminder, setPendingReminder] = useState<PendingReminder | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const checkPendingBills = async () => {
      if (!profileId || profileId === 'demo') return;

      try {
        // Check if last month's DISCOM bill is uploaded
        const lastMonth = subMonths(new Date(), 1);
        const lastMonthStr = format(lastMonth, 'yyyy-MM');

        const { data: discomBill } = await (supabase
          .from('consumer_bills' as any)
          .select('id')
          .eq('profile_id', profileId)
          .eq('bill_type', 'discom') as any)
          .gte('bill_month', `${lastMonthStr}-01`)
          .lte('bill_month', `${lastMonthStr}-31`)
          .maybeSingle();

        if (!discomBill) {
          setPendingReminder({
            type: 'discom',
            month: format(lastMonth, 'MMMM yyyy')
          });
        }
      } catch (error) {
        console.error('Error checking pending bills:', error);
      }
    };

    checkPendingBills();
  }, [profileId]);

  if (!pendingReminder || isDismissed) return null;

  return (
    <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
      <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">
          {pendingReminder.type === 'discom' 
            ? `Upload pending: ${pendingReminder.month} DISCOM bill`
            : 'Upload yesterday\'s daily obligation report'
          }
        </p>
        <p className="text-xs text-muted-foreground">
          Keep your bills up to date for accurate savings insights
        </p>
      </div>
      <Button 
        size="sm" 
        className="gap-1"
        onClick={() => navigate('/consumer-profile')}
      >
        <Upload className="w-3 h-3" />
        Upload Now
      </Button>
      <Button 
        variant="ghost" 
        size="icon" 
        className="h-8 w-8"
        onClick={() => setIsDismissed(true)}
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
