
-- 1. Drop dead 'consumer-bills' policies (bucket doesn't exist)
DROP POLICY IF EXISTS "Consumer bills upload policy" ON storage.objects;
DROP POLICY IF EXISTS "Consumer bills view policy" ON storage.objects;
DROP POLICY IF EXISTS "Consumer bills delete policy" ON storage.objects;

-- 2. Add missing INSERT policy for utility-bills (folder-scoped to user)
CREATE POLICY "Users can upload their own bills"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'utility-bills'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own bills"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'utility-bills'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- 3. Lock down lead-documents: drop anon + overly broad authenticated policies
DROP POLICY IF EXISTS "Allow anon uploads to lead-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow anon reads from lead-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to lead-documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated reads from lead-documents" ON storage.objects;

CREATE POLICY "Users can read their own lead-documents"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'lead-documents'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can upload their own lead-documents"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'lead-documents'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own lead-documents"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'lead-documents'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own lead-documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'lead-documents'
  AND (auth.uid())::text = (storage.foldername(name))[1]
);

-- 4. Enforce NOT NULL on consumer_credits.trader_id
DELETE FROM public.consumer_credits WHERE trader_id IS NULL;
ALTER TABLE public.consumer_credits ALTER COLUMN trader_id SET NOT NULL;
