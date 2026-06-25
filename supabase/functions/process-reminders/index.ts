import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ScheduledReminder {
  id: string;
  consumer_credit_id: string;
  reminder_type: string;
  scheduled_for: string;
  message_template: string | null;
  status: string;
}

interface ConsumerCredit {
  id: string;
  consumer_id: string;
  consumer_name: string;
  current_balance: number;
  credit_limit: number;
  status: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    console.log("Processing scheduled reminders...");
    
    // Get pending reminders that are due
    const now = new Date().toISOString();
    const { data: pendingReminders, error: fetchError } = await supabase
      .from('scheduled_reminders')
      .select(`
        *,
        consumer_credits (
          id,
          consumer_id,
          consumer_name,
          current_balance,
          credit_limit,
          status
        )
      `)
      .eq('status', 'pending')
      .lte('scheduled_for', now)
      .limit(50);
    
    if (fetchError) {
      console.error("Error fetching reminders:", fetchError);
      throw fetchError;
    }
    
    console.log(`Found ${pendingReminders?.length || 0} pending reminders`);
    
    const results = {
      processed: 0,
      sent: 0,
      failed: 0,
      details: [] as any[],
    };
    
    if (pendingReminders && pendingReminders.length > 0) {
      for (const reminder of pendingReminders) {
        results.processed++;
        
        try {
          const consumer = reminder.consumer_credits as ConsumerCredit;
          
          // Generate message based on type and template
          let message = reminder.message_template || '';
          if (!message) {
            switch (reminder.reminder_type) {
              case 'payment_due':
                message = `Dear ${consumer.consumer_name}, your payment of ₹${consumer.current_balance.toLocaleString()} is due soon. Please clear your dues to continue trading.`;
                break;
              case 'low_balance':
                message = `Dear ${consumer.consumer_name}, your trade balance is running low (₹${consumer.current_balance.toLocaleString()}). Please top up to avoid trading interruption.`;
                break;
              case 'overdue':
                message = `URGENT: Dear ${consumer.consumer_name}, your payment is overdue. Please clear ₹${consumer.current_balance.toLocaleString()} immediately to resume trading.`;
                break;
              default:
                message = `Dear ${consumer.consumer_name}, this is a reminder regarding your account.`;
            }
          }
          
          // Replace template variables
          message = message
            .replace('{consumer_name}', consumer.consumer_name)
            .replace('{balance}', consumer.current_balance.toLocaleString())
            .replace('{limit}', consumer.credit_limit.toLocaleString());
          
          // Log the reminder action (in production, integrate with email/WhatsApp APIs)
          console.log(`Sending ${reminder.reminder_type} reminder to ${consumer.consumer_name}:`, message);
          
          // Simulate sending (in production, call Resend/Twilio/WhatsApp Business API)
          const sendSuccess = true; // Would be actual API call result
          
          if (sendSuccess) {
            // Update reminder status to sent
            await supabase
              .from('scheduled_reminders')
              .update({
                status: 'sent',
                sent_at: new Date().toISOString(),
              })
              .eq('id', reminder.id);
            
            results.sent++;
            results.details.push({
              id: reminder.id,
              consumer: consumer.consumer_name,
              type: reminder.reminder_type,
              status: 'sent',
            });
          }
        } catch (sendError) {
          console.error(`Failed to send reminder ${reminder.id}:`, sendError);
          
          // Update reminder status to failed
          await supabase
            .from('scheduled_reminders')
            .update({
              status: 'failed',
              error_message: sendError instanceof Error ? sendError.message : 'Unknown error',
            })
            .eq('id', reminder.id);
          
          results.failed++;
          results.details.push({
            id: reminder.id,
            status: 'failed',
            error: sendError instanceof Error ? sendError.message : 'Unknown error',
          });
        }
      }
    }
    
    // Also check for consumers with critical balance and auto-create reminders
    const { data: criticalConsumers } = await supabase
      .from('consumer_credits')
      .select('*')
      .or('days_of_balance_remaining.lte.1,status.eq.insufficient_balance')
      .limit(20);
    
    if (criticalConsumers && criticalConsumers.length > 0) {
      for (const consumer of criticalConsumers) {
        // Check if a reminder was already scheduled recently
        const { data: existingReminder } = await supabase
          .from('scheduled_reminders')
          .select('id')
          .eq('consumer_credit_id', consumer.id)
          .eq('status', 'pending')
          .gte('scheduled_for', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
          .maybeSingle();
        
        if (!existingReminder) {
          // Create a new urgent reminder
          await supabase
            .from('scheduled_reminders')
            .insert({
              consumer_credit_id: consumer.id,
              reminder_type: 'low_balance',
              scheduled_for: new Date().toISOString(),
              message_template: `URGENT: Your trade balance for ${consumer.consumer_name} is critically low. Please top up immediately.`,
            });
          
          console.log(`Auto-created urgent reminder for ${consumer.consumer_name}`);
        }
      }
    }
    
    console.log("Reminder processing complete:", results);
    
    return new Response(
      JSON.stringify({
        success: true,
        results,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
    
  } catch (error) {
    console.error("Reminder processing error:", error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
