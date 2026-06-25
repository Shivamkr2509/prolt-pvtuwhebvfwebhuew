-- Create trader_ledger_entries table for settlement tracking
CREATE TABLE public.trader_ledger_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES public.consumer_profiles(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('credit', 'debit')),
  amount NUMERIC NOT NULL CHECK (amount > 0),
  reference_number TEXT,
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('pending', 'confirmed')),
  running_balance NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.trader_ledger_entries ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own ledger entries"
ON public.trader_ledger_entries
FOR SELECT
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their own ledger entries"
ON public.trader_ledger_entries
FOR INSERT
WITH CHECK (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their own ledger entries"
ON public.trader_ledger_entries
FOR UPDATE
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete their own ledger entries"
ON public.trader_ledger_entries
FOR DELETE
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

-- Create trigger for updated_at
CREATE TRIGGER update_trader_ledger_entries_updated_at
BEFORE UPDATE ON public.trader_ledger_entries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();