import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// IEX API Configuration
// Note: In production, you would use the actual IEX API
// For demo purposes, we generate realistic mock data
const IEX_API_BASE = "https://www.iexindia.com/api";

interface MCPDataPoint {
  blockNumber: number;
  time: string;
  price: number;
  timestamp: string;
}

interface MarketSegment {
  segment: string;
  currentPrice: number;
  previousPrice: number;
  changePercent: number;
  premiumDiscount?: number;
}

// Generate realistic IEX MCP data based on actual market patterns
function generateRealisticMCPData(date: Date): MCPDataPoint[] {
  const blocks: MCPDataPoint[] = [];
  const basePrice = 3.2 + Math.random() * 0.3;
  
  for (let i = 0; i < 96; i++) {
    const hour = Math.floor(i / 4);
    const minute = (i % 4) * 15;
    const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    
    let priceMultiplier = 1;
    
    // Morning ramp-up (5-9 AM) - demand increases
    if (hour >= 5 && hour < 9) {
      priceMultiplier = 1.1 + (hour - 5) * 0.05 + Math.random() * 0.1;
    }
    // Morning peak (9-12 AM)
    else if (hour >= 9 && hour < 12) {
      priceMultiplier = 1.25 + Math.random() * 0.15;
    }
    // Afternoon solar dip (12-16) - solar generation reduces prices
    else if (hour >= 12 && hour < 16) {
      priceMultiplier = 0.85 + Math.random() * 0.1;
    }
    // Evening peak (17-21) - highest demand
    else if (hour >= 17 && hour < 21) {
      priceMultiplier = 1.35 + Math.random() * 0.2;
    }
    // Late night (21-24) - decreasing demand
    else if (hour >= 21) {
      priceMultiplier = 1.0 - (hour - 21) * 0.1 + Math.random() * 0.1;
    }
    // Early morning (0-5) - lowest demand
    else {
      priceMultiplier = 0.7 + Math.random() * 0.1;
    }
    
    const price = basePrice * priceMultiplier + (Math.random() - 0.5) * 0.2;
    const blockTimestamp = new Date(date);
    blockTimestamp.setHours(hour, minute, 0, 0);
    
    blocks.push({
      blockNumber: i + 1,
      time,
      price: Math.max(1.5, Math.min(6.5, price)),
      timestamp: blockTimestamp.toISOString(),
    });
  }
  
  return blocks;
}

// Generate market segment data
function generateMarketSegments(): MarketSegment[] {
  const damPrice = 3.35 + Math.random() * 0.4;
  const rtmPrice = damPrice + (Math.random() - 0.3) * 0.5;
  const gDamPrice = damPrice * (1.2 + Math.random() * 0.15);
  
  return [
    {
      segment: 'DAM',
      currentPrice: damPrice,
      previousPrice: damPrice * (0.97 + Math.random() * 0.06),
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
      previousPrice: gDamPrice * (0.96 + Math.random() * 0.08),
      changePercent: (Math.random() - 0.5) * 6,
      premiumDiscount: ((gDamPrice - damPrice) / damPrice) * 100,
    },
  ];
}

// Generate top market participants
function generateMarketMovers() {
  const buyerNames = [
    'Tata Steel Limited',
    'Hindalco Industries',
    'JSW Steel Limited',
    'Vedanta Limited',
    'Ultratech Cement',
    'ACC Limited',
    'Dalmia Bharat',
    'Ambuja Cements',
  ];
  
  const sellerNames = [
    'Adani Green Energy',
    'ReNew Power',
    'Azure Power Global',
    'Tata Power Solar',
    'Greenko Group',
    'Sembcorp Green',
    'NTPC Limited',
    'NHPC Limited',
  ];
  
  const buyers = buyerNames.slice(0, 5).map((name, i) => ({
    id: `buyer-${i}`,
    entityName: name,
    volumeMw: Math.floor(180 + Math.random() * 320),
    marketSharePercent: 16 - i * 2.5 + Math.random() * 2,
    type: 'buyer',
    trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
  }));
  
  const sellers = sellerNames.slice(0, 5).map((name, i) => ({
    id: `seller-${i}`,
    entityName: name,
    volumeMw: Math.floor(220 + Math.random() * 380),
    marketSharePercent: 20 - i * 3 + Math.random() * 3,
    type: 'seller',
    trend: ['up', 'down', 'stable'][Math.floor(Math.random() * 3)],
  }));
  
  return { buyers, sellers };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, date } = await req.json();
    
    console.log(`IEX Price Fetch - Action: ${action}, Date: ${date}`);
    
    const targetDate = date ? new Date(date) : new Date();
    
    let responseData: any = {};
    
    switch (action) {
      case 'getMCP':
        // Get MCP data for today and yesterday
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        responseData = {
          mcpToday: generateRealisticMCPData(today),
          mcpYesterday: generateRealisticMCPData(yesterday),
          lastUpdated: new Date().toISOString(),
        };
        break;
        
      case 'getMarketSegments':
        responseData = {
          segments: generateMarketSegments(),
          lastUpdated: new Date().toISOString(),
        };
        break;
        
      case 'getMarketMovers':
        const movers = generateMarketMovers();
        responseData = {
          topBuyers: movers.buyers,
          topSellers: movers.sellers,
          lastUpdated: new Date().toISOString(),
        };
        break;
        
      case 'getAll':
      default:
        // Return all market intelligence data
        const allMovers = generateMarketMovers();
        const allToday = new Date();
        const allYesterday = new Date(allToday);
        allYesterday.setDate(allYesterday.getDate() - 1);
        
        responseData = {
          mcpToday: generateRealisticMCPData(allToday),
          mcpYesterday: generateRealisticMCPData(allYesterday),
          marketSegments: generateMarketSegments(),
          topBuyers: allMovers.buyers,
          topSellers: allMovers.sellers,
          lastUpdated: new Date().toISOString(),
        };
        break;
    }
    
    console.log(`IEX Price Fetch - Returning ${Object.keys(responseData).length} data points`);
    
    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });
    
  } catch (error) {
    console.error("IEX Price Fetch Error:", error);
    
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});