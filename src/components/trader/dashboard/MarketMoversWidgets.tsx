import { TrendingUp, TrendingDown, Minus, Users, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MarketMover } from '../types';
import { cn } from '@/lib/utils';

interface MarketMoversWidgetsProps {
  buyers: MarketMover[];
  sellers: MarketMover[];
}

export function MarketMoversWidgets({ buyers, sellers }: MarketMoversWidgetsProps) {
  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="w-3.5 h-3.5 text-secondary" />;
      case 'down':
        return <TrendingDown className="w-3.5 h-3.5 text-destructive" />;
      default:
        return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const getVolumeColor = (volume: number, maxVolume: number): string => {
    const ratio = volume / maxVolume;
    if (ratio > 0.8) return 'bg-secondary';
    if (ratio > 0.6) return 'bg-success';
    if (ratio > 0.4) return 'bg-amber-500';
    if (ratio > 0.2) return 'bg-orange-500';
    return 'bg-destructive';
  };

  const renderMoverList = (movers: MarketMover[], type: 'buyer' | 'seller') => {
    const maxVolume = Math.max(...movers.map(m => m.volumeMw));
    
    return (
      <div className="space-y-3">
        {movers.map((mover, index) => (
          <div 
            key={mover.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-cockpit-card/50 border border-cockpit-border/50 hover:border-secondary/30 transition-all cursor-pointer group"
          >
            {/* Rank Badge */}
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
              index === 0 && "bg-amber-500/20 text-amber-400 border border-amber-500/30",
              index === 1 && "bg-muted-foreground/20 text-muted-foreground border border-muted-foreground/30",
              index === 2 && "bg-orange-600/20 text-orange-400 border border-orange-600/30",
              index > 2 && "bg-cockpit-card text-muted-foreground"
            )}>
              {index + 1}
            </div>

            {/* Entity Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-white truncate group-hover:text-secondary transition-colors">
                  {mover.entityName}
                </p>
                {getTrendIcon(mover.trend)}
              </div>
              
              {/* Volume Bar */}
              <div className="mt-1.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-cockpit-card rounded-full overflow-hidden">
                  <div 
                    className={cn("h-full rounded-full transition-all", getVolumeColor(mover.volumeMw, maxVolume))}
                    style={{ width: `${(mover.volumeMw / maxVolume) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground w-8 text-right">
                  {mover.marketSharePercent.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Volume */}
            <div className="text-right">
              <p className="text-sm font-bold text-white">{mover.volumeMw}</p>
              <p className="text-[10px] text-muted-foreground">MW</p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Top Buyers */}
      <Card className="bg-cockpit-bg border-cockpit-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-secondary/10">
                <Users className="w-4 h-4 text-secondary" />
              </div>
              <CardTitle className="text-sm font-semibold text-white">
                Top 5 Volume Buyers
              </CardTitle>
            </div>
            <Badge 
              variant="outline" 
              className="text-[10px] border-secondary/30 text-secondary bg-secondary/5"
            >
              Today
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {renderMoverList(buyers.slice(0, 5), 'buyer')}
        </CardContent>
      </Card>

      {/* Top Sellers */}
      <Card className="bg-cockpit-bg border-cockpit-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Building2 className="w-4 h-4 text-emerald-400" />
              </div>
              <CardTitle className="text-sm font-semibold text-white">
                Top 5 Sellers (Traders/GenCos)
              </CardTitle>
            </div>
            <Badge 
              variant="outline" 
              className="text-[10px] border-emerald-500/30 text-emerald-400 bg-emerald-500/5"
            >
              Current Block
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {renderMoverList(sellers.slice(0, 5), 'seller')}
        </CardContent>
      </Card>
    </div>
  );
}