-- Enable realtime for energy_requests table to support status change notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.energy_requests;