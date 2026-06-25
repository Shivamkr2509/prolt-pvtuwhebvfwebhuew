-- Drop the conflicting policies if they exist and recreate with unique names
DROP POLICY IF EXISTS "Users can upload their own bills" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own bill files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own bill files" ON storage.objects;

-- Storage policies for consumer-bills bucket with unique names
CREATE POLICY "Consumer bills upload policy"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'consumer-bills' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Consumer bills view policy"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'consumer-bills' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Consumer bills delete policy"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'consumer-bills' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);