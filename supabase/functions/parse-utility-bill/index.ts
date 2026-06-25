import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ExtractedBillData {
  discom_name: string;
  voltage_level: string;
  sanctioned_load: string;
  consumer_number: string;
  meter_number: string;
  billing_address: string;
  state: string;
  district: string;
  pin_code: string;
  factory_name: string;
  tariff_code: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const { pdf_base64, pdf_url } = await req.json();

    if (!pdf_base64 && !pdf_url) {
      return new Response(
        JSON.stringify({ success: false, message: 'No PDF data provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Processing utility bill PDF for OCR extraction');

    // Build the content for the AI request
    const imageContent = pdf_url 
      ? { type: "image_url", image_url: { url: pdf_url } }
      : { type: "image_url", image_url: { url: `data:application/pdf;base64,${pdf_base64}` } };

    const systemPrompt = `You are an expert at extracting structured data from Indian electricity utility bills. 
Extract the following information from the bill image/PDF:

1. DISCOM Name (the electricity distribution company)
2. Voltage Level (e.g., 11 kV, 33 kV, 132 kV, etc.)
3. Sanctioned Load (in kVA or kW)
4. Consumer Number / Account Number
5. Meter Number
6. Billing Address (the service address)
7. State
8. District  
9. Pin Code
10. Factory Name / Consumer Name (look for "Name" / "नाम/ Name" / "Consumer Name" field - this is the company/factory/individual name the connection is registered to)
11. Tariff Code / Supply Type (look for "Supply Type" / "सपलाई टाइप" / "Tariff" / "Tariff Category" / "Category" field - e.g., H21T, HT-1A, LT-2, etc.)

Be precise and extract only what you can clearly see in the document. If a field is not visible, return an empty string for that field.
For factory_name, look specifically for the "Name" or "नाम" field which shows the registered consumer/company name.
For tariff_code, look for "Supply Type" or "Tariff Category" which shows codes like H21T, HT-1A, LT-2, etc.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { 
            role: 'user', 
            content: [
              { type: 'text', text: 'Extract the utility bill information from this document and return the data in the specified format.' },
              imageContent
            ]
          }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'extract_bill_data',
              description: 'Extract structured data from an Indian electricity utility bill',
              parameters: {
                type: 'object',
                properties: {
                  discom_name: { type: 'string', description: 'Name of the electricity distribution company (DISCOM)' },
                  voltage_level: { type: 'string', description: 'Voltage level (e.g., 11 kV, 33 kV)' },
                  sanctioned_load: { type: 'string', description: 'Sanctioned load in kVA or kW' },
                  consumer_number: { type: 'string', description: 'Consumer account number' },
                  meter_number: { type: 'string', description: 'Electricity meter number' },
                  billing_address: { type: 'string', description: 'Service/billing address' },
                  state: { type: 'string', description: 'State name' },
                  district: { type: 'string', description: 'District name' },
                  pin_code: { type: 'string', description: '6-digit pin code' },
                  factory_name: { type: 'string', description: 'Factory/Company/Consumer name - the registered name from "Name" or "नाम" field' },
                  tariff_code: { type: 'string', description: 'Tariff code/category from "Supply Type" or "Tariff" field (e.g., H21T, HT-1A)' }
                },
                required: ['discom_name', 'consumer_number'],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: 'function', function: { name: 'extract_bill_data' } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ success: false, message: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ success: false, message: 'AI credits exhausted. Please add credits to continue.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log('AI Response:', JSON.stringify(data, null, 2));

    // Extract the tool call result
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== 'extract_bill_data') {
      console.error('Unexpected response format:', data);
      return new Response(
        JSON.stringify({ success: false, message: 'Failed to extract bill data' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const extractedData: ExtractedBillData = JSON.parse(toolCall.function.arguments);
    console.log('Extracted bill data:', extractedData);

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: extractedData 
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error parsing utility bill:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        message: error instanceof Error ? error.message : 'Failed to parse utility bill' 
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});