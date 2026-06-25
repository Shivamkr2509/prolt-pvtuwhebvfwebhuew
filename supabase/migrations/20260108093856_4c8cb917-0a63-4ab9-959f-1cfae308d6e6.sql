-- Add bill upload tracking to consumer_profiles
ALTER TABLE public.consumer_profiles
ADD COLUMN IF NOT EXISTS bill_pdf_url text,
ADD COLUMN IF NOT EXISTS bill_ocr_data jsonb,
ADD COLUMN IF NOT EXISTS bill_uploaded_at timestamp with time zone;

-- Add consumer/meter number and bill source to consumer_industries
ALTER TABLE public.consumer_industries
ADD COLUMN IF NOT EXISTS consumer_number text,
ADD COLUMN IF NOT EXISTS meter_number text,
ADD COLUMN IF NOT EXISTS bill_source text DEFAULT 'manual';

-- Create storage bucket for utility bills
INSERT INTO storage.buckets (id, name, public)
VALUES ('utility-bills', 'utility-bills', false)
ON CONFLICT (id) DO NOTHING;

-- RLS policy: Users can upload their own bills
CREATE POLICY "Users can upload their own bills"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'utility-bills' AND auth.uid()::text = (storage.foldername(name))[1]);

-- RLS policy: Users can view their own bills
CREATE POLICY "Users can view their own bills"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'utility-bills' AND auth.uid()::text = (storage.foldername(name))[1]);

-- RLS policy: Users can delete their own bills
CREATE POLICY "Users can delete their own bills"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'utility-bills' AND auth.uid()::text = (storage.foldername(name))[1]);