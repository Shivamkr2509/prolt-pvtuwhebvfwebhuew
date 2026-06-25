import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface StatusNotificationRequest {
  requestId: string;
  oldStatus: string;
  newStatus: string;
  userEmail?: string;
  userName?: string;
  marketType?: string;
}

const statusMessages: Record<string, { subject: string; emoji: string; color: string }> = {
  acknowledged: {
    subject: "Your Energy Request Has Been Acknowledged",
    emoji: "✅",
    color: "#00b2ae",
  },
  processing: {
    subject: "Your Energy Request is Being Processed",
    emoji: "⏳",
    color: "#3b82f6",
  },
  approved: {
    subject: "Great News! Your Energy Request Has Been Approved",
    emoji: "🎉",
    color: "#22c55e",
  },
  rejected: {
    subject: "Update on Your Energy Request",
    emoji: "❌",
    color: "#ef4444",
  },
  completed: {
    subject: "Your Energy Request Has Been Completed",
    emoji: "🏆",
    color: "#00b2ae",
  },
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    if (!resendApiKey) {
      console.error("RESEND_API_KEY is not configured");
      return new Response(
        JSON.stringify({ error: "Email service not configured. Please add RESEND_API_KEY secret." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
    const { 
      requestId, 
      oldStatus, 
      newStatus, 
      userEmail, 
      userName,
      marketType 
    }: StatusNotificationRequest = await req.json();

    // Validate required fields
    if (!requestId || !newStatus) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: requestId and newStatus" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // If no email provided, try to fetch from database
    let email = userEmail;
    let name = userName || "User";
    
    if (!email) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      
      const supabase = createClient(supabaseUrl, supabaseServiceKey);
      
      // Fetch user email from energy_requests -> consumer_profiles
      const { data: request, error: fetchError } = await supabase
        .from("energy_requests")
        .select(`
          profile_id,
          consumer_profiles!inner(email, full_name)
        `)
        .eq("id", requestId)
        .single();
      
      if (fetchError || !request) {
        console.error("Could not fetch user email:", fetchError);
        return new Response(
          JSON.stringify({ error: "Could not find user email for this request" }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
      
      email = (request.consumer_profiles as any).email;
      name = (request.consumer_profiles as any).full_name || "User";
    }

    const statusConfig = statusMessages[newStatus] || {
      subject: `Update on Your Energy Request`,
      emoji: "📋",
      color: "#64748b",
    };

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${statusConfig.subject}</title>
        </head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px;">
          <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
            
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #08291d 0%, #0d3d2e 100%); padding: 30px 40px; text-align: center;">
              <h1 style="color: #f2f2c5; margin: 0; font-size: 24px; font-weight: 600;">
                PROLT
              </h1>
              <p style="color: #00b2ae; margin: 5px 0 0 0; font-size: 12px; letter-spacing: 2px; text-transform: uppercase;">
                Energy Intelligence Platform
              </p>
            </div>
            
            <!-- Content -->
            <div style="padding: 40px;">
              <div style="text-align: center; margin-bottom: 30px;">
                <span style="font-size: 48px;">${statusConfig.emoji}</span>
              </div>
              
              <h2 style="color: #08291d; margin: 0 0 20px 0; font-size: 22px; text-align: center;">
                Hello, ${name}!
              </h2>
              
              <p style="color: #64748b; font-size: 16px; line-height: 1.6; text-align: center; margin-bottom: 30px;">
                Your ${marketType || 'energy'} request status has been updated.
              </p>
              
              <!-- Status Card -->
              <div style="background-color: #f8fafc; border-radius: 8px; padding: 24px; margin-bottom: 30px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                  <span style="color: #64748b; font-size: 14px;">Request ID</span>
                  <span style="color: #08291d; font-size: 14px; font-weight: 600;">${requestId.slice(0, 8)}...</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                  <span style="color: #64748b; font-size: 14px;">Previous Status</span>
                  <span style="color: #94a3b8; font-size: 14px; text-transform: capitalize;">${oldStatus}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <span style="color: #64748b; font-size: 14px;">New Status</span>
                  <span style="color: ${statusConfig.color}; font-size: 14px; font-weight: 600; text-transform: capitalize;">${newStatus}</span>
                </div>
              </div>
              
              <!-- CTA Button -->
              <div style="text-align: center; margin-bottom: 30px;">
                <a href="https://clear-save-insight.lovable.app/energy-request" 
                   style="display: inline-block; background-color: #00b2ae; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-size: 16px; font-weight: 600; transition: background-color 0.3s;">
                  View Request Details
                </a>
              </div>
              
              <p style="color: #94a3b8; font-size: 14px; text-align: center; line-height: 1.6;">
                If you have any questions, please don't hesitate to contact our support team.
              </p>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #f1f5f9; padding: 24px 40px; text-align: center;">
              <p style="color: #64748b; font-size: 12px; margin: 0 0 8px 0;">
                © ${new Date().getFullYear()} Probus SmartThings Pvt. Ltd. All rights reserved.
              </p>
              <p style="color: #94a3b8; font-size: 11px; margin: 0;">
                This is an automated notification. Please do not reply to this email.
              </p>
            </div>
            
          </div>
        </body>
      </html>
    `;

    // Send email using Resend API via fetch
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Prolt <notifications@prolt.in>",
        to: [email],
        subject: statusConfig.subject,
        html: emailHtml,
      }),
    });

    const emailResult = await emailResponse.json();

    if (!emailResponse.ok) {
      console.error("Resend API error:", emailResult);
      return new Response(
        JSON.stringify({ error: emailResult.message || "Failed to send email" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Email sent successfully:", emailResult);

    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: emailResult.id,
        sentTo: email 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in send-status-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);