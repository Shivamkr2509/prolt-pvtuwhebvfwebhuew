-- Add new columns to consumer_industries for enhanced Connection Details
ALTER TABLE public.consumer_industries 
ADD COLUMN IF NOT EXISTS address_line_2 text,
ADD COLUMN IF NOT EXISTS city_town text,
ADD COLUMN IF NOT EXISTS tariff text,
ADD COLUMN IF NOT EXISTS contact_name text,
ADD COLUMN IF NOT EXISTS contact_email text,
ADD COLUMN IF NOT EXISTS contact_phone text,
ADD COLUMN IF NOT EXISTS contact_alternate_phone text,
ADD COLUMN IF NOT EXISTS contact_whatsapp text,
ADD COLUMN IF NOT EXISTS billing_address_same boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS billing_address_line_1 text,
ADD COLUMN IF NOT EXISTS billing_address_line_2 text,
ADD COLUMN IF NOT EXISTS billing_city_town text,
ADD COLUMN IF NOT EXISTS billing_district text,
ADD COLUMN IF NOT EXISTS billing_state text,
ADD COLUMN IF NOT EXISTS billing_pin_code text;

-- Add OA start date column to consumer_profiles (date picker instead of dropdown)
ALTER TABLE public.consumer_profiles 
ADD COLUMN IF NOT EXISTS oa_start_date date,
ADD COLUMN IF NOT EXISTS trader_rm_name text;

-- Rename consumer_number comment for clarity (column stays same for backward compat)
COMMENT ON COLUMN public.consumer_industries.consumer_number IS 'Account Number for the connection';