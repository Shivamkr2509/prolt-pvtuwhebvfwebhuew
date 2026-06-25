-- Create storage bucket for lead documents (bills and OA reports)
INSERT INTO storage.buckets (id, name, public)
VALUES ('lead-documents', 'lead-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to lead-documents bucket
CREATE POLICY "Allow authenticated uploads to lead-documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'lead-documents');

-- Allow authenticated users to read from lead-documents bucket
CREATE POLICY "Allow authenticated reads from lead-documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'lead-documents');

-- Allow anon uploads for demo (since this is a mock auth app)
CREATE POLICY "Allow anon uploads to lead-documents"
ON storage.objects FOR INSERT
TO anon
WITH CHECK (bucket_id = 'lead-documents');

CREATE POLICY "Allow anon reads from lead-documents"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'lead-documents');