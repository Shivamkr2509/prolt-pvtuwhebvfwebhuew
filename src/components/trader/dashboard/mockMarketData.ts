import {
  MCPDataPoint,
  MarketSegmentData,
  MarketMover,
  CreditAlert,
  MarketIntelligenceData,
  PricePredictionData,
  MLIndicator,
} from '../types';

// Generate 96 time blocks (15-min intervals)
const generateTimeBlocks = (): string[] => {
  const blocks: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      blocks.push(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`);
    }
  }
  return blocks;
};

// Generate realistic IEX MCP data with daily patterns
const generateMCPData = (date: Date, isYesterday: boolean = false): MCPDataPoint[] => {
  const timeBlocks = generateTimeBlocks();
  const basePrice = isYesterday ? 3.2 : 3.35;
  
  return timeBlocks.map((time, index) => {
    const hour = Math.floor(index / 4);
    let priceMultiplier = 1;
    
    // Morning peak (6-10 AM)
    if (hour >= 6 && hour < 10) {
      priceMultiplier = 1.15 + Math.random() * 0.15;
    }
    // Afternoon dip (12-16)
    else if (hour >= 12 && hour < 16) {
      priceMultiplier = 0.85 + Math.random() * 0.1;
    }
    // Evening peak (18-22)
    else if (hour >= 18 && hour < 22) {
      priceMultiplier = 1.25 + Math.random() * 0.2;
    }
    // Night low (22-6)
    else {
      priceMultiplier = 0.75 + Math.random() * 0.1;
    }
    
    const price = basePrice * priceMultiplier + (Math.random() - 0.5) * 0.3;
    
    return {
      blockNumber: index + 1,
      time,
      price: Math.max(1.5, Math.min(6, price)),
      timestamp: new Date(date.getTime() + index * 15 * 60 * 1000),
    };
  });
};

// Generate predicted prices with ML indicators
const generatePredictedMCP = (actualData: MCPDataPoint[]): MCPDataPoint[] => {
  return actualData.map((point, index) => {
    // Predicted values with some variance and lead
    const prediction = point.price * (0.95 + Math.random() * 0.1);
    return {
      ...point,
      price: prediction,
    };
  });
};

// Generate market segment data
const generateMarketSegments = (): MarketSegmentData[] => {
  const damPrice = 3.45 + Math.random() * 0.3;
  const rtmPrice = 3.55 + Math.random() * 0.4;
  const gDamPrice = 4.25 + Math.random() * 0.5;
  
  return [
    {
      segment: 'DAM',
      currentPrice: damPrice,
      previousPrice: damPrice * (0.95 + Math.random() * 0.1),
      changePercent: (Math.random() - 0.5) * 8,
    },
    {
      segment: 'RTM',
      currentPrice: rtmPrice,
      previousPrice: rtmPrice * (0.95 + Math.random() * 0.1),
      changePercent: (Math.random() - 0.5) * 12,
    },
    {
      segment: 'G-DAM',
      currentPrice: gDamPrice,
      previousPrice: gDamPrice * (0.95 + Math.random() * 0.1),
      changePercent: (Math.random() - 0.5) * 6,
      premiumDiscount: ((gDamPrice - damPrice) / damPrice) * 100,
    },
  ];
};

// Generate top market movers
const generateMarketMovers = (): { buyers: MarketMover[]; sellers: MarketMover[] } => {
  const buyerNames = [
    'Tata Steel Ltd.',
    'Hindalco Industries',
    'JSW Steel',
    'Vedanta Limited',
    'Ultratech Cement',
  ];
  
  const sellerNames = [
    'Adani Green Energy',
    'ReNew Power',
    'Azure Power',
    'Tata Power Solar',
    'Greenko Group',
  ];
  
  const buyers: MarketMover[] = buyerNames.map((name, i) => ({
    id: `buyer-${i}`,
    entityName: name,
    volumeMw: Math.floor(150 + Math.random() * 350),
    marketSharePercent: 15 - i * 2.5 + Math.random() * 3,
    type: 'buyer',
    trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)] as 'up' | 'down' | 'stable',
  }));
  
  const sellers: MarketMover[] = sellerNames.map((name, i) => ({
    id: `seller-${i}`,
    entityName: name,
    volumeMw: Math.floor(200 + Math.random() * 400),
    marketSharePercent: 18 - i * 3 + Math.random() * 4,
    type: 'seller',
    trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)] as 'up' | 'down' | 'stable',
  }));
  
  return { buyers, sellers };
};

// Generate credit alerts
const generateCreditAlerts = (): CreditAlert[] => {
  const alerts: CreditAlert[] = [
    {
      id: 'alert-1',
      customerId: 'CUST001',
      customerName: 'Bajaj Auto Ltd.',
      type: 'insufficient_balance',
      severity: 'critical',
      message: 'Less than 1 day of trade balance remaining',
      daysRemaining: 0,
      amount: 15000,
      actionType: 'pause_trade',
    },
    {
      id: 'alert-2',
      customerId: 'CUST002',
      customerName: 'Hero MotoCorp',
      type: 'payment_due',
      severity: 'warning',
      message: 'Invoice #1024 due in 24 hours',
      daysRemaining: 1,
      amount: 245000,
      actionType: 'send_reminder',
    },
    {
      id: 'alert-3',
      customerId: 'CUST003',
      customerName: 'Mahindra Electric',
      type: 'overdue',
      severity: 'critical',
      message: 'Payment overdue by 18 days',
      overdueDays: 18,
      amount: 380000,
      actionType: 'pause_trade',
    },
    {
      id: 'alert-4',
      customerId: 'CUST004',
      customerName: 'Suzuki Motors',
      type: 'insufficient_balance',
      severity: 'warning',
      message: 'Balance will last only 3 days at current rate',
      daysRemaining: 3,
      amount: 85000,
      actionType: 'send_reminder',
    },
    {
      id: 'alert-5',
      customerId: 'CUST005',
      customerName: 'TVS Electronics',
      type: 'payment_due',
      severity: 'warning',
      message: 'Invoice #1089 due in 48 hours',
      daysRemaining: 2,
      amount: 175000,
      actionType: 'send_reminder',
    },
  ];
  
  return alerts.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1 };
    return severityOrder[a.severity] - severityOrder[b.severity];
  });
};

// Generate price prediction data with ML indicators
export const generatePricePredictions = (mcpData: MCPDataPoint[]): PricePredictionData[] => {
  return mcpData.map((point, index) => {
    const predicted = point.price * (0.92 + Math.random() * 0.16);
    const confidence = 65 + Math.random() * 30;
    const volatility = Math.abs(point.price - predicted) / point.price * 100;
    
    let trend: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    if (predicted > point.price * 1.02) trend = 'bullish';
    else if (predicted < point.price * 0.98) trend = 'bearish';
    
    return {
      blockNumber: point.blockNumber,
      time: point.time,
      actual: point.price,
      predicted,
      confidence,
      trend,
      volatilityIndex: volatility,
    };
  });
};

// Generate ML indicators
export const generateMLIndicators = (): MLIndicator[] => {
  return [
    {
      name: 'RSI (14)',
      value: 45 + Math.random() * 30,
      signal: Math.random() > 0.6 ? 'buy' : Math.random() > 0.3 ? 'hold' : 'sell',
      strength: 60 + Math.random() * 30,
    },
    {
      name: 'MACD',
      value: (Math.random() - 0.5) * 0.5,
      signal: Math.random() > 0.5 ? 'buy' : 'sell',
      strength: 50 + Math.random() * 40,
    },
    {
      name: 'Moving Avg (20)',
      value: 3.2 + Math.random() * 0.4,
      signal: 'hold',
      strength: 70 + Math.random() * 20,
    },
    {
      name: 'Bollinger Bands',
      value: Math.random() * 100,
      signal: Math.random() > 0.7 ? 'buy' : Math.random() > 0.4 ? 'hold' : 'sell',
      strength: 55 + Math.random() * 35,
    },
    {
      name: 'Volume Trend',
      value: 1.2 + Math.random() * 0.6,
      signal: Math.random() > 0.5 ? 'buy' : 'hold',
      strength: 65 + Math.random() * 25,
    },
  ];
};

// Main function to generate all market intelligence data
export const generateMarketIntelligenceData = (): MarketIntelligenceData => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const mcpToday = generateMCPData(today, false);
  const mcpYesterday = generateMCPData(yesterday, true);
  const mcpPredicted = generatePredictedMCP(mcpToday);
  const { buyers, sellers } = generateMarketMovers();
  
  return {
    mcpToday,
    mcpYesterday,
    mcpPredicted,
    marketSegments: generateMarketSegments(),
    topBuyers: buyers,
    topSellers: sellers,
    creditAlerts: generateCreditAlerts(),
    lastUpdated: new Date(),
  };
};

// Export for historical data (1W, 1M, 1Y views)
export const generateHistoricalMCPData = (range: 'today' | 'yesterday' | '1w' | '1m' | '1y'): MCPDataPoint[] => {
  const today = new Date();
  
  switch (range) {
    case 'today':
      return generateMCPData(today, false);
    case 'yesterday':
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      return generateMCPData(yesterday, true);
    case '1w':
      // Return daily averages for a week
      return Array.from({ length: 7 }, (_, i) => {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        return {
          blockNumber: i + 1,
          time: date.toLocaleDateString('en-IN', { weekday: 'short' }),
          price: 3.2 + Math.random() * 0.6,
          timestamp: date,
        };
      }).reverse();
    case '1m':
      // Return daily averages for a month
      return Array.from({ length: 30 }, (_, i) => {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        return {
          blockNumber: i + 1,
          time: `${date.getDate()}/${date.getMonth() + 1}`,
          price: 3.1 + Math.random() * 0.7,
          timestamp: date,
        };
      }).reverse();
    case '1y':
      // Return monthly averages for a year
      return Array.from({ length: 12 }, (_, i) => {
        const date = new Date(today);
        date.setMonth(date.getMonth() - i);
        return {
          blockNumber: i + 1,
          time: date.toLocaleDateString('en-IN', { month: 'short' }),
          price: 3.0 + Math.random() * 0.8,
          timestamp: date,
        };
      }).reverse();
    default:
      return generateMCPData(today, false);
  }
};