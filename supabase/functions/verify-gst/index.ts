import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GSTVerifyRequest {
  gst_number: string;
}

interface GSTVerifyResponse {
  success: boolean;
  legal_name?: string;
  principal_address?: string;
  message?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { gst_number } = await req.json() as GSTVerifyRequest;

    console.log('Verifying GST number:', gst_number);

    if (!gst_number || gst_number.length !== 15) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Invalid GST number format' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Validate GST format: 2 digit state code + 10 digit PAN + 1 digit entity + Z + 1 check digit
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (!gstRegex.test(gst_number.toUpperCase())) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Invalid GST number format' 
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // For demo purposes, we'll simulate GST verification
    // In production, this would call an actual GST verification API
    // such as GST Portal API, MasterGST, or similar services

    // Extract state code from GST (first 2 digits)
    const stateCode = gst_number.substring(0, 2);
    
    // State code to state name mapping (sample)
    const stateCodes: Record<string, string> = {
      '01': 'Jammu and Kashmir',
      '02': 'Himachal Pradesh',
      '03': 'Punjab',
      '04': 'Chandigarh',
      '05': 'Uttarakhand',
      '06': 'Haryana',
      '07': 'Delhi',
      '08': 'Rajasthan',
      '09': 'Uttar Pradesh',
      '10': 'Bihar',
      '11': 'Sikkim',
      '12': 'Arunachal Pradesh',
      '13': 'Nagaland',
      '14': 'Manipur',
      '15': 'Mizoram',
      '16': 'Tripura',
      '17': 'Meghalaya',
      '18': 'Assam',
      '19': 'West Bengal',
      '20': 'Jharkhand',
      '21': 'Odisha',
      '22': 'Chhattisgarh',
      '23': 'Madhya Pradesh',
      '24': 'Gujarat',
      '27': 'Maharashtra',
      '29': 'Karnataka',
      '30': 'Goa',
      '32': 'Kerala',
      '33': 'Tamil Nadu',
      '36': 'Telangana',
      '37': 'Andhra Pradesh',
    };

    const stateName = stateCodes[stateCode] || 'Unknown State';

    // Extract PAN from GST (characters 3-12)
    const pan = gst_number.substring(2, 12);
    
    // Simulate company name based on PAN characters
    // In reality, this would come from the GST API response
    const companyPrefix = pan.substring(0, 5);
    const simulatedLegalName = `${companyPrefix} Industries Private Limited`;

    // Simulate address
    const simulatedAddress = `Industrial Area, Sector 42, ${stateName} - 400001`;

    console.log('GST verification successful for:', gst_number);

    const response: GSTVerifyResponse = {
      success: true,
      legal_name: simulatedLegalName,
      principal_address: simulatedAddress
    };

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('GST verification error:', error);
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        message: 'Failed to verify GST. Please try again later.' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
