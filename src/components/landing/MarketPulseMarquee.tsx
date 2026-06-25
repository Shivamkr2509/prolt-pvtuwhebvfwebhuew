import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Activity, Wifi, WifiOff } from 'lucide-react';
import { useIEXWebSocket } from '@/hooks/useIEXWebSocket';

interface PriceItem {
  id: string;
  exchange: string;
  segment: string;
  price: number;
  change: number;
  changePercent: number;
  unit: string;
}

// Generate simulated market data since real API might not be available
const generateMockData = (): PriceItem[] => {
  const baseData = [
    { id: '1', exchange: 'IEX', segment: 'DAM', basePrice: 4.85, unit: '₹/kWh' },
    { id: '2', exchange: 'IEX', segment: 'RTM', basePrice: 5.12, unit: '₹/kWh' },
    { id: '3', exchange: 'IEX', segment: 'G-DAM', basePrice: 4.65, unit: '₹/kWh' },
    { id: '4', exchange: 'PXIL', segment: 'DAM', basePrice: 4.78, unit: '₹/kWh' },
    { id: '5', exchange: 'PXIL', segment: 'RTM', basePrice: 5.05, unit: '₹/kWh' },
    { id: '6', exchange: 'IEX', segment: 'TAM', basePrice: 4.55, unit: '₹/kWh' },
  ];

  return baseData.map(item => {
    const variance = (Math.random() - 0.5) * 0.3;
    const price = +(item.basePrice + variance).toFixed(2);
    const change = +(variance).toFixed(2);
    const changePercent = +((change / item.basePrice) * 100).toFixed(2);
    
    return {
      ...item,
      price,
      change,
      changePercent,
    };
  });
};

interface MarketPulseMarqueeProps {
  className?: string;
}

export function MarketPulseMarquee({ className = '' }: MarketPulseMarqueeProps) {
  const { isConnected, latestMCP, segments, mcpHistory } = useIEXWebSocket(true);
  const [priceData, setPriceData] = useState<PriceItem[]>(generateMockData());
  const [isPaused, setIsPaused] = useState(false);

  // Update with real data if available, otherwise use simulated data
  useEffect(() => {
    if (segments && segments.length > 0) {
      const realData: PriceItem[] = segments.map((seg, idx) => ({
        id: `real-${idx}`,
        exchange: 'IEX',
        segment: seg.segment || 'DAM',
        price: seg.currentPrice || 0,
        change: seg.currentPrice - seg.previousPrice || 0,
        changePercent: seg.changePercent || 0,
        unit: '₹/kWh',
      }));
      setPriceData(realData);
    } else {
      // Update mock data periodically
      const interval = setInterval(() => {
        setPriceData(generateMockData());
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [segments]);

  const getTrendIcon = (change: number) => {
    if (change > 0.01) return <TrendingUp className="w-3 h-3" />;
    if (change < -0.01) return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const getTrendColor = (change: number) => {
    if (change > 0.01) return 'text-secondary';
    if (change < -0.01) return 'text-destructive';
    return 'text-muted-foreground';
  };

  // Duplicate data for seamless loop
  const duplicatedData = [...priceData, ...priceData, ...priceData];

  return (
    <div 
      className={`w-full bg-card/40 backdrop-blur-md border-y border-border/30 py-2 overflow-hidden relative z-20 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Connection Status Indicator */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 z-10 bg-card/80 backdrop-blur-sm px-2 py-1 rounded-full border border-border/30">
        {isConnected ? (
          <Wifi className="w-3 h-3 text-secondary" />
        ) : (
          <WifiOff className="w-3 h-3 text-muted-foreground" />
        )}
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
          {isConnected ? 'Live' : 'Simulated'}
        </span>
      </div>

      {/* Marquee Label */}
      <div className="absolute left-14 top-1/2 -translate-y-1/2 flex items-center gap-1.5 z-10 bg-card/80 backdrop-blur-sm px-2 py-1 rounded-full border border-secondary/30">
        <Activity className="w-3 h-3 text-secondary animate-pulse" />
        <span className="text-[10px] uppercase tracking-wider text-secondary font-semibold">
          Market Pulse
        </span>
      </div>

      {/* Gradient Fade Edges */}
      <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-card/90 to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-card/90 to-transparent z-10 pointer-events-none" />

      {/* Scrolling Content */}
      <motion.div
        className="flex items-center gap-8 pl-36"
        animate={{
          x: isPaused ? 0 : [0, -33.33 + '%'],
        }}
        transition={{
          x: {
            repeat: Infinity,
            repeatType: 'loop',
            duration: 30,
            ease: 'linear',
          },
        }}
        style={{
          width: 'fit-content',
        }}
      >
        {duplicatedData.map((item, index) => (
          <motion.div
            key={`${item.id}-${index}`}
            className="flex items-center gap-3 px-4 py-1 bg-card/30 backdrop-blur-sm rounded-lg border border-border/20 hover:border-secondary/40 transition-colors shrink-0"
            whileHover={{ scale: 1.02, y: -1 }}
          >
            {/* Exchange & Segment */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                {item.exchange}
              </span>
              <span className="text-xs font-medium text-foreground">
                {item.segment}
              </span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-foreground">
                {item.price.toFixed(2)}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {item.unit}
              </span>
            </div>

            {/* Change */}
            <div className={`flex items-center gap-1 ${getTrendColor(item.change)}`}>
              {getTrendIcon(item.change)}
              <span className="text-xs font-medium">
                {item.change > 0 ? '+' : ''}{item.changePercent.toFixed(1)}%
              </span>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Pause Indicator */}
      <AnimatePresence>
        {isPaused && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute right-8 top-1/2 -translate-y-1/2 z-20"
          >
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground bg-card/80 backdrop-blur-sm px-2 py-1 rounded border border-border/30">
              Paused
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}