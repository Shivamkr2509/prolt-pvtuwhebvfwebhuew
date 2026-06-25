import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  User, 
  UserPlus, 
  Users,
  Eye,
  X
} from 'lucide-react';

export type LandingState = 'unlogged' | 'first-time' | 'returning';

interface LandingStateToggleProps {
  currentState: LandingState;
  onChange: (state: LandingState) => void;
  onClose: () => void;
}

export function LandingStateToggle({ currentState, onChange, onClose }: LandingStateToggleProps) {
  const states: { value: LandingState; label: string; icon: React.ElementType; description: string }[] = [
    { 
      value: 'unlogged', 
      label: 'Unlogged', 
      icon: Eye, 
      description: 'Public view for visitors' 
    },
    { 
      value: 'first-time', 
      label: 'First-Time Login', 
      icon: UserPlus, 
      description: 'New user onboarding' 
    },
    { 
      value: 'returning', 
      label: 'Returning User', 
      icon: Users, 
      description: 'The operational cockpit' 
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="bg-secondary/20 text-secondary border-0">
            DEV MODE
          </Badge>
          <span className="text-sm font-medium">Landing Page State</span>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="flex gap-2">
        {states.map((state) => {
          const Icon = state.icon;
          const isActive = currentState === state.value;
          
          return (
            <button
              key={state.value}
              onClick={() => onChange(state.value)}
              className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all ${
                isActive
                  ? 'bg-secondary/20 border-secondary/50 text-secondary'
                  : 'bg-muted/30 border-border/50 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-xs font-medium whitespace-nowrap">{state.label}</span>
            </button>
          );
        })}
      </div>
      
      <p className="text-xs text-muted-foreground mt-3 text-center">
        {states.find(s => s.value === currentState)?.description}
      </p>
    </motion.div>
  );
}
