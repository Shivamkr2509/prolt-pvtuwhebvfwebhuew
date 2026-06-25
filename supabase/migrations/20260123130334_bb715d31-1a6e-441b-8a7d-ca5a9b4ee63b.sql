-- Create energy_requests table for storing consumer load requests to traders
CREATE TABLE public.energy_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID NOT NULL,
  delivery_date_start DATE NOT NULL,
  delivery_date_end DATE NOT NULL,
  market_type TEXT NOT NULL DEFAULT 'DAM',
  tod_slots JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_load_mw NUMERIC NOT NULL DEFAULT 0,
  priority TEXT NOT NULL DEFAULT 'medium',
  remarks TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create energy_request_logs table for tracking request history
CREATE TABLE public.energy_request_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.energy_requests(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  details TEXT,
  created_by UUID NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.energy_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_request_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies for energy_requests
CREATE POLICY "Users can view their own energy requests"
ON public.energy_requests
FOR SELECT
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their own energy requests"
ON public.energy_requests
FOR INSERT
WITH CHECK (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their own energy requests"
ON public.energy_requests
FOR UPDATE
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete their own energy requests"
ON public.energy_requests
FOR DELETE
USING (profile_id IN (
  SELECT id FROM public.consumer_profiles WHERE user_id = auth.uid()
));

-- RLS policies for energy_request_logs
CREATE POLICY "Users can view their own request logs"
ON public.energy_request_logs
FOR SELECT
USING (request_id IN (
  SELECT er.id FROM public.energy_requests er
  JOIN public.consumer_profiles cp ON er.profile_id = cp.id
  WHERE cp.user_id = auth.uid()
));

CREATE POLICY "Users can insert their own request logs"
ON public.energy_request_logs
FOR INSERT
WITH CHECK (request_id IN (
  SELECT er.id FROM public.energy_requests er
  JOIN public.consumer_profiles cp ON er.profile_id = cp.id
  WHERE cp.user_id = auth.uid()
));

-- Create trigger for automatic timestamp updates on energy_requests
CREATE TRIGGER update_energy_requests_updated_at
BEFORE UPDATE ON public.energy_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();