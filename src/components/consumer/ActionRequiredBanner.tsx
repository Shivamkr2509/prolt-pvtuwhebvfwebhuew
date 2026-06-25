import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '@/contexts/NotificationContext';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ActionRequiredBanner() {
  const { hasHighPriorityPending } = useNotifications();
  const [dismissed, setDismissed] = useState(false);
  const navigate = useNavigate();

  if (!hasHighPriorityPending || dismissed) return null;

  return (
    <div className="w-full bg-orange-500/15 border border-orange-500/30 rounded-lg px-4 py-2.5 flex items-center gap-3">
      <AlertTriangle className="h-4 w-4 text-orange-500 shrink-0" />
      <p className="text-sm text-foreground flex-1">
        <span className="font-semibold">Action Needed:</span>{' '}
        Your Onboarding is 60% complete. Upload missing documents to proceed.
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:bg-orange-500/10"
        onClick={() => navigate('/bills-documents')}
      >
        Upload Now
      </Button>
      <button
        onClick={() => setDismissed(true)}
        className="text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss banner"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
