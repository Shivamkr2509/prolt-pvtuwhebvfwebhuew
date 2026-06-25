import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// IEX Realtime WebSocket Handler
// Provides live streaming of market clearing prices every 15 minutes

interface MCPDataPoint {
  blockNumber: number;
  time: string;
  price: number;
  timestamp: string;
}

// Generate current block data based on time
function getCurrentBlock(): MCPDataPoint {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  const blockNumber = hour * 4 + Math.floor(minute / 15) + 1;
  const blockMinute = Math.floor(minute / 15) * 15;
  const time = `${hour.toString().padStart(2, '0')}:${blockMinute.toString().padStart(2, '0')}`;
  
  const basePrice = 3.2 + Math.random() * 0.3;
  let priceMultiplier = 1;
  
  if (hour >= 5 && hour < 9) {
    priceMultiplier = 1.1 + (hour - 5) * 0.05 + Math.random() * 0.1;
  } else if (hour >= 9 && hour < 12) {
    priceMultiplier = 1.25 + Math.random() * 0.15;
  } else if (hour >= 12 && hour < 16) {
    priceMultiplier = 0.85 + Math.random() * 0.1;
  } else if (hour >= 17 && hour < 21) {
    priceMultiplier = 1.35 + Math.random() * 0.2;
  } else if (hour >= 21) {
    priceMultiplier = 1.0 - (hour - 21) * 0.1 + Math.random() * 0.1;
  } else {
    priceMultiplier = 0.7 + Math.random() * 0.1;
  }
  
  const price = basePrice * priceMultiplier + (Math.random() - 0.5) * 0.2;
  
  return {
    blockNumber,
    time,
    price: Math.max(1.5, Math.min(6.5, price)),
    timestamp: now.toISOString(),
  };
}

// Generate market segment update
function getMarketSegmentUpdate() {
  const damPrice = 3.35 + Math.random() * 0.4;
  const rtmPrice = damPrice + (Math.random() - 0.3) * 0.5;
  const gDamPrice = damPrice * (1.2 + Math.random() * 0.15);
  
  return {
    segments: [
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
    ],
    timestamp: new Date().toISOString(),
  };
}

serve(async (req) => {
  const { headers } = req;
  const upgradeHeader = headers.get("upgrade") || "";
  
  // Check if this is a WebSocket upgrade request
  if (upgradeHeader.toLowerCase() === "websocket") {
    console.log("WebSocket connection requested");
    
    const { socket, response } = Deno.upgradeWebSocket(req);
    
    let intervalId: number | null = null;
    let segmentIntervalId: number | null = null;
    
    socket.onopen = () => {
      console.log("WebSocket connection opened");
      
      // Send initial data immediately
      const initialData = {
        type: 'initial',
        mcp: getCurrentBlock(),
        segments: getMarketSegmentUpdate(),
        timestamp: new Date().toISOString(),
      };
      socket.send(JSON.stringify(initialData));
      
      // Send MCP updates every 15 minutes (simulated as every 30 seconds for demo)
      intervalId = setInterval(() => {
        const mcpUpdate = {
          type: 'mcp_update',
          data: getCurrentBlock(),
          timestamp: new Date().toISOString(),
        };
        socket.send(JSON.stringify(mcpUpdate));
        console.log(`Sent MCP update: Block ${mcpUpdate.data.blockNumber}`);
      }, 30000); // 30 seconds for demo, would be 900000 (15 min) in production
      
      // Send segment updates every 5 seconds for real-time feel
      segmentIntervalId = setInterval(() => {
        const segmentUpdate = {
          type: 'segment_update',
          data: getMarketSegmentUpdate(),
          timestamp: new Date().toISOString(),
        };
        socket.send(JSON.stringify(segmentUpdate));
      }, 5000);
    };
    
    socket.onmessage = (event) => {
      console.log("Received message:", event.data);
      try {
        const message = JSON.parse(event.data);
        
        if (message.action === 'subscribe') {
          socket.send(JSON.stringify({
            type: 'subscribed',
            channels: message.channels || ['mcp', 'segments'],
            timestamp: new Date().toISOString(),
          }));
        } else if (message.action === 'ping') {
          socket.send(JSON.stringify({
            type: 'pong',
            timestamp: new Date().toISOString(),
          }));
        }
      } catch (e) {
        console.error("Error parsing message:", e);
      }
    };
    
    socket.onerror = (e) => {
      console.error("WebSocket error:", e);
    };
    
    socket.onclose = () => {
      console.log("WebSocket connection closed");
      if (intervalId) clearInterval(intervalId);
      if (segmentIntervalId) clearInterval(segmentIntervalId);
    };
    
    return response;
  }
  
  // Handle regular HTTP requests with CORS
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  };
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  
  return new Response(
    JSON.stringify({
      message: "IEX Realtime WebSocket endpoint. Connect via WebSocket for live updates.",
      wsUrl: `wss://${req.headers.get('host')}/functions/v1/iex-realtime`,
    }),
    {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
});
