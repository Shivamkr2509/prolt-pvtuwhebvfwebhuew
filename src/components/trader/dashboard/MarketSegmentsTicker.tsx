import { useEffect, useState, useRef } from 'react';
import { TrendingUp, TrendingDown, Minus, Zap, Clock, Leaf } from 'lucide-react';
import { MarketSegmentData } from '../types';
import { cn } from '@/lib/utils';

interface MarketSegmentsTickerProps {
  segments: MarketSegmentData[];
  isPaused?: boolean;
}

export function MarketSegmentsTicker({ segments, isPaused = false }: MarketSegmentsTickerProps) {
  const [isHovered, setIsHovered] = useState(false);
  const tickerRef = useRef<HTMLDivElement>(null);

  const getSegmentIcon = (segment: string) => {
    switch (segment) {
      case 'DAM':
        return <Clock className="w-4 h-4" />;
      case 'RTM':
        return <Zap className="w-4 h-4" />;
      case 'G-DAM':
        return <Leaf className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  const getSegmentLabel = (segment: string) => {
    switch (segment) {
      case 'DAM':
        return 'Day Ahead Market';
      case 'RTM':
        return 'Real-Time Market';
      case 'G-DAM':
        return 'Green DAM';
      default:
        return segment;
    }
  };

  const getTrendIcon = (change: number) => {
    if (change > 0.5) return <TrendingUp className="w-3.5 h-3.5" />;
    if (change < -0.5) return <TrendingDown className="w-3.5 h-3.5" />;
    return <Minus className="w-3.5 h-3.5" />;
  };

  const getChangeColor = (change: number) => {
    if (change > 0.5) return 'text-secondary';
    if (change < -0.5) return 'text-destructive';
    return 'text-muted-foreground';
  };

  // Duplicate segments for seamless scroll
  const tickerContent = [...segments, ...segments, ...segments];

  return (
    <div 
      className="bg-cockpit-bg border-b border-cockpit-border overflow-hidden py-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative">
        <div 
          ref={tickerRef}
          className={cn(
            "flex gap-8 whitespace-nowrap",
            !isHovered && !isPaused && "animate-ticker"
          )}
          style={{
            animationPlayState: isHovered || isPaused ? 'paused' : 'running',
          }}
        >
          {tickerContent.map((segment, index) => (
            <div 
              key={`${segment.segment}-${index}`}
              className="flex items-center gap-4 px-4 py-2 rounded-lg bg-cockpit-card/50 border border-cockpit-border/50 hover:border-secondary/30 transition-colors cursor-pointer group"
            >
              {/* Segment Icon & Name */}
              <div className="flex items-center gap-2">
                <div className={cn(
                  "p-1.5 rounded-md",
                  segment.segment === 'G-DAM' 
                    ? "bg-emerald-500/20 text-emerald-400"
                    : segment.segment === 'RTM'
                    ? "bg-amber-500/20 text-amber-400"
                    : "bg-secondary/20 text-secondary"
                )}>
                  {getSegmentIcon(segment.segment)}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{segment.segment}</p>
                  <p className="text-[10px] text-muted-foreground hidden lg:block">{getSegmentLabel(segment.segment)}</p>
                </div>
              </div>

              {/* Divider */}
              <div className="h-8 w-px bg-cockpit-card" />

              {/* Price */}
              <div className="text-right">
                <p className="text-lg font-bold text-white">
                  ₹{segment.currentPrice.toFixed(2)}
                </p>
                <p className="text-[10px] text-muted-foreground">/kWh</p>
              </div>

              {/* Change */}
              <div className={cn(
                "flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium",
                segment.changePercent >= 0 
                  ? "bg-secondary/10" 
                  : "bg-destructive/10",
                getChangeColor(segment.changePercent)
              )}>
                {getTrendIcon(segment.changePercent)}
                <span>{segment.changePercent >= 0 ? '+' : ''}{segment.changePercent.toFixed(2)}%</span>
              </div>

              {/* Premium/Discount for G-DAM */}
              {segment.premiumDiscount !== undefined && (
                <>
                  <div className="h-8 w-px bg-cockpit-card" />
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground">vs DAM</p>
                    <p className={cn(
                      "text-sm font-semibold",
                      segment.premiumDiscount >= 0 ? "text-emerald-400" : "text-amber-400"
                    )}>
                      {segment.premiumDiscount >= 0 ? '+' : ''}{segment.premiumDiscount.toFixed(1)}%
                    </p>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes ticker {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.333%);
          }
        }
        .animate-ticker {
          animation: ticker 30s linear infinite;
        }
      `}</style>
    </div>
  );
}