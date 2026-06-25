-- Create consumer_bills table for storing all uploaded bills as a repository
CREATE TABLE public.consumer_bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES public.consumer_profiles(id) ON DELETE CASCADE,
  bill_type TEXT NOT NULL CHECK (bill_type IN ('discom', 'oa_settlement', 'daily_obligation')),
  bill_month DATE,
  bill_date DATE,
  file_url TEXT NOT NULL,
  file_name TEXT,
  file_size INTEGER,
  trade_breakdown JSONB,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.consumer_bills ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own bills" 
ON public.consumer_bills 
FOR SELECT 
USING (profile_id IN (
  SELECT id FROM consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their own bills" 
ON public.consumer_bills 
FOR INSERT 
WITH CHECK (profile_id IN (
  SELECT id FROM consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their own bills" 
ON public.consumer_bills 
FOR UPDATE 
USING (profile_id IN (
  SELECT id FROM consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete their own bills" 
ON public.consumer_bills 
FOR DELETE 
USING (profile_id IN (
  SELECT id FROM consumer_profiles WHERE user_id = auth.uid()
));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_consumer_bills_updated_at
BEFORE UPDATE ON public.consumer_bills
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for faster queries
CREATE INDEX idx_consumer_bills_profile_id ON public.consumer_bills(profile_id);
CREATE INDEX idx_consumer_bills_bill_type ON public.consumer_bills(bill_type);
CREATE INDEX idx_consumer_bills_bill_month ON public.consumer_bills(bill_month);