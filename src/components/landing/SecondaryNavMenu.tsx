import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart3, 
  Activity, 
  FileText,
  Calculator,
  ClipboardList,
  TrendingUp
} from 'lucide-react';

const navItems = [
  { 
    id: 'audit',
    label: 'Audit Engine', 
    href: '/consumer-home', 
    icon: BarChart3,
    description: 'Energy audits & analysis'
  },
  { 
    id: 'bids',
    label: 'Bid Manager', 
    href: '/energy-request', 
    icon: Activity,
    description: 'Manage energy bids'
  },
  { 
    id: 'reports',
    label: 'Reports', 
    href: '/bills-documents', 
    icon: FileText,
    description: 'Bills & documents'
  },
  { 
    id: 'calculator',
    label: 'Savings Calc', 
    href: '/savings-assistant', 
    icon: Calculator,
    description: 'Estimate savings'
  },
  { 
    id: 'insights',
    label: 'Insights', 
    href: '/insights-explorer', 
    icon: TrendingUp,
    description: 'Deep analytics'
  },
  { 
    id: 'logs',
    label: 'Activity Logs', 
    href: '/logs', 
    icon: ClipboardList,
    description: 'Track actions'
  },
];

interface SecondaryNavMenuProps {
  className?: string;
}

export function SecondaryNavMenu({ className = '' }: SecondaryNavMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <motion.nav 
      className={`w-full bg-card/80 backdrop-blur-xl border-b border-border/50 ${className}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-center gap-1 py-2 overflow-x-auto scrollbar-hide">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            
            return (
              <motion.button
                key={item.id}
                onClick={() => navigate(item.href)}
                className={`
                  group relative flex items-center gap-2 px-4 py-2 rounded-lg 
                  text-sm font-medium whitespace-nowrap transition-all duration-200
                  ${isActive 
                    ? 'bg-secondary/20 text-secondary border border-secondary/30' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  }
                `}
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: 0.05 * index }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <Icon className={`w-4 h-4 transition-colors ${isActive ? 'text-secondary' : 'group-hover:text-accent'}`} />
                <span>{item.label}</span>
                
                {/* Active indicator line */}
                {isActive && (
                  <motion.div
                    className="absolute bottom-0 left-2 right-2 h-0.5 bg-secondary rounded-full"
                    layoutId="activeNavIndicator"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}

                {/* Hover tooltip */}
                <motion.div
                  className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-3 py-1.5 
                    bg-popover text-popover-foreground text-xs rounded-lg shadow-lg border border-border
                    opacity-0 group-hover:opacity-100 pointer-events-none z-50 whitespace-nowrap"
                  initial={{ opacity: 0, y: -5 }}
                  whileHover={{ opacity: 1, y: 0 }}
                >
                  {item.description}
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-popover border-l border-t border-border rotate-45" />
                </motion.div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.nav>
  );
}
