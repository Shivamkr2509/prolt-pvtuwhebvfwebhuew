CREATE EXTENSION IF NOT EXISTS "pg_graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql";
CREATE EXTENSION IF NOT EXISTS "supabase_vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: credit_alert_severity; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.credit_alert_severity AS ENUM (
    'info',
    'warning',
    'critical'
);


--
-- Name: credit_alert_type; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.credit_alert_type AS ENUM (
    'insufficient_balance',
    'payment_due',
    'overdue'
);


--
-- Name: reminder_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.reminder_status AS ENUM (
    'pending',
    'sent',
    'failed',
    'cancelled'
);


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: consumer_credits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consumer_credits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    consumer_id text NOT NULL,
    consumer_name text NOT NULL,
    trader_id uuid,
    current_balance numeric(15,2) DEFAULT 0 NOT NULL,
    credit_limit numeric(15,2) DEFAULT 0 NOT NULL,
    daily_consumption_estimate numeric(15,2) DEFAULT 0 NOT NULL,
    days_of_balance_remaining integer GENERATED ALWAYS AS (
CASE
    WHEN (daily_consumption_estimate > (0)::numeric) THEN (floor((current_balance / daily_consumption_estimate)))::integer
    ELSE 9999
END) STORED,
    last_payment_date timestamp with time zone,
    status text DEFAULT 'active'::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: consumer_industries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consumer_industries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    profile_id uuid NOT NULL,
    industry_name text NOT NULL,
    address text NOT NULL,
    state text NOT NULL,
    district text,
    pin_code text,
    division text,
    sub_division text,
    discom text NOT NULL,
    voltage_level text,
    sanctioned_load text,
    is_primary boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: consumer_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consumer_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    customer_id text NOT NULL,
    full_name text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    has_parent_company boolean DEFAULT false,
    parent_company_name text,
    gst_number text,
    gst_verified boolean DEFAULT false,
    gst_legal_name text,
    gst_principal_address text,
    profile_completion_percentage integer DEFAULT 0,
    has_prolt_meter boolean,
    prolt_meter_number text,
    onboarding_completed boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    uses_open_access boolean,
    oa_duration text,
    trader_company_name text,
    trader_contact_name text,
    trader_contact_phone text,
    trader_contact_email text,
    discom_meter_number text
);


--
-- Name: credit_alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.credit_alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    consumer_credit_id uuid NOT NULL,
    alert_type public.credit_alert_type NOT NULL,
    severity public.credit_alert_severity DEFAULT 'warning'::public.credit_alert_severity NOT NULL,
    message text NOT NULL,
    amount numeric(15,2),
    days_remaining integer,
    overdue_days integer,
    is_resolved boolean DEFAULT false,
    resolved_at timestamp with time zone,
    action_taken text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: meter_request_tickets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.meter_request_tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    profile_id uuid NOT NULL,
    ticket_number text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: payment_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    consumer_credit_id uuid NOT NULL,
    invoice_number text,
    amount numeric(15,2) NOT NULL,
    payment_date timestamp with time zone DEFAULT now() NOT NULL,
    due_date timestamp with time zone,
    days_overdue integer GENERATED ALWAYS AS (
CASE
    WHEN ((due_date IS NOT NULL) AND (payment_date > due_date)) THEN (EXTRACT(day FROM (payment_date - due_date)))::integer
    ELSE 0
END) STORED,
    status text DEFAULT 'paid'::text,
    payment_method text,
    reference_number text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: scheduled_reminders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.scheduled_reminders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    consumer_credit_id uuid NOT NULL,
    reminder_type text NOT NULL,
    scheduled_for timestamp with time zone NOT NULL,
    status public.reminder_status DEFAULT 'pending'::public.reminder_status,
    message_template text,
    sent_at timestamp with time zone,
    error_message text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: consumer_credits consumer_credits_consumer_id_trader_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_credits
    ADD CONSTRAINT consumer_credits_consumer_id_trader_id_key UNIQUE (consumer_id, trader_id);


--
-- Name: consumer_credits consumer_credits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_credits
    ADD CONSTRAINT consumer_credits_pkey PRIMARY KEY (id);


--
-- Name: consumer_industries consumer_industries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_industries
    ADD CONSTRAINT consumer_industries_pkey PRIMARY KEY (id);


--
-- Name: consumer_profiles consumer_profiles_customer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_profiles
    ADD CONSTRAINT consumer_profiles_customer_id_key UNIQUE (customer_id);


--
-- Name: consumer_profiles consumer_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_profiles
    ADD CONSTRAINT consumer_profiles_pkey PRIMARY KEY (id);


--
-- Name: consumer_profiles consumer_profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_profiles
    ADD CONSTRAINT consumer_profiles_user_id_key UNIQUE (user_id);


--
-- Name: credit_alerts credit_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_alerts
    ADD CONSTRAINT credit_alerts_pkey PRIMARY KEY (id);


--
-- Name: meter_request_tickets meter_request_tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_request_tickets
    ADD CONSTRAINT meter_request_tickets_pkey PRIMARY KEY (id);


--
-- Name: meter_request_tickets meter_request_tickets_ticket_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_request_tickets
    ADD CONSTRAINT meter_request_tickets_ticket_number_key UNIQUE (ticket_number);


--
-- Name: payment_history payment_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_history
    ADD CONSTRAINT payment_history_pkey PRIMARY KEY (id);


--
-- Name: scheduled_reminders scheduled_reminders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_reminders
    ADD CONSTRAINT scheduled_reminders_pkey PRIMARY KEY (id);


--
-- Name: consumer_credits update_consumer_credits_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_consumer_credits_updated_at BEFORE UPDATE ON public.consumer_credits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: consumer_industries update_consumer_industries_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_consumer_industries_updated_at BEFORE UPDATE ON public.consumer_industries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: consumer_profiles update_consumer_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_consumer_profiles_updated_at BEFORE UPDATE ON public.consumer_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: credit_alerts update_credit_alerts_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_credit_alerts_updated_at BEFORE UPDATE ON public.credit_alerts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: meter_request_tickets update_meter_request_tickets_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_meter_request_tickets_updated_at BEFORE UPDATE ON public.meter_request_tickets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: scheduled_reminders update_scheduled_reminders_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_scheduled_reminders_updated_at BEFORE UPDATE ON public.scheduled_reminders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: consumer_credits consumer_credits_trader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_credits
    ADD CONSTRAINT consumer_credits_trader_id_fkey FOREIGN KEY (trader_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: consumer_industries consumer_industries_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumer_industries
    ADD CONSTRAINT consumer_industries_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.consumer_profiles(id) ON DELETE CASCADE;


--
-- Name: credit_alerts credit_alerts_consumer_credit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.credit_alerts
    ADD CONSTRAINT credit_alerts_consumer_credit_id_fkey FOREIGN KEY (consumer_credit_id) REFERENCES public.consumer_credits(id) ON DELETE CASCADE;


--
-- Name: meter_request_tickets meter_request_tickets_profile_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.meter_request_tickets
    ADD CONSTRAINT meter_request_tickets_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.consumer_profiles(id) ON DELETE CASCADE;


--
-- Name: payment_history payment_history_consumer_credit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_history
    ADD CONSTRAINT payment_history_consumer_credit_id_fkey FOREIGN KEY (consumer_credit_id) REFERENCES public.consumer_credits(id) ON DELETE CASCADE;


--
-- Name: scheduled_reminders scheduled_reminders_consumer_credit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.scheduled_reminders
    ADD CONSTRAINT scheduled_reminders_consumer_credit_id_fkey FOREIGN KEY (consumer_credit_id) REFERENCES public.consumer_credits(id) ON DELETE CASCADE;


--
-- Name: consumer_credits Traders can delete their consumer credits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can delete their consumer credits" ON public.consumer_credits FOR DELETE USING ((trader_id = auth.uid()));


--
-- Name: credit_alerts Traders can insert credit alerts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can insert credit alerts" ON public.credit_alerts FOR INSERT WITH CHECK ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: payment_history Traders can insert payment history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can insert payment history" ON public.payment_history FOR INSERT WITH CHECK ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: consumer_credits Traders can insert their consumer credits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can insert their consumer credits" ON public.consumer_credits FOR INSERT WITH CHECK ((trader_id = auth.uid()));


--
-- Name: scheduled_reminders Traders can manage scheduled reminders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can manage scheduled reminders" ON public.scheduled_reminders USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: credit_alerts Traders can update credit alerts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can update credit alerts" ON public.credit_alerts FOR UPDATE USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: payment_history Traders can update payment history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can update payment history" ON public.payment_history FOR UPDATE USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: consumer_credits Traders can update their consumer credits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can update their consumer credits" ON public.consumer_credits FOR UPDATE USING ((trader_id = auth.uid()));


--
-- Name: credit_alerts Traders can view credit alerts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can view credit alerts" ON public.credit_alerts FOR SELECT USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: payment_history Traders can view payment history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can view payment history" ON public.payment_history FOR SELECT USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: scheduled_reminders Traders can view scheduled reminders; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can view scheduled reminders" ON public.scheduled_reminders FOR SELECT USING ((consumer_credit_id IN ( SELECT consumer_credits.id
   FROM public.consumer_credits
  WHERE (consumer_credits.trader_id = auth.uid()))));


--
-- Name: consumer_credits Traders can view their consumer credits; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Traders can view their consumer credits" ON public.consumer_credits FOR SELECT USING ((trader_id = auth.uid()));


--
-- Name: consumer_industries Users can delete their industries; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can delete their industries" ON public.consumer_industries FOR DELETE USING ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_industries Users can insert their industries; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their industries" ON public.consumer_industries FOR INSERT WITH CHECK ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_profiles Users can insert their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their own profile" ON public.consumer_profiles FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: meter_request_tickets Users can insert their tickets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can insert their tickets" ON public.meter_request_tickets FOR INSERT WITH CHECK ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_industries Users can update their industries; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their industries" ON public.consumer_industries FOR UPDATE USING ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_profiles Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.consumer_profiles FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: meter_request_tickets Users can update their tickets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their tickets" ON public.meter_request_tickets FOR UPDATE USING ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_industries Users can view their industries; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their industries" ON public.consumer_industries FOR SELECT USING ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_profiles Users can view their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own profile" ON public.consumer_profiles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: meter_request_tickets Users can view their tickets; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their tickets" ON public.meter_request_tickets FOR SELECT USING ((profile_id IN ( SELECT consumer_profiles.id
   FROM public.consumer_profiles
  WHERE (consumer_profiles.user_id = auth.uid()))));


--
-- Name: consumer_credits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.consumer_credits ENABLE ROW LEVEL SECURITY;

--
-- Name: consumer_industries; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.consumer_industries ENABLE ROW LEVEL SECURITY;

--
-- Name: consumer_profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.consumer_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: credit_alerts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.credit_alerts ENABLE ROW LEVEL SECURITY;

--
-- Name: meter_request_tickets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.meter_request_tickets ENABLE ROW LEVEL SECURITY;

--
-- Name: payment_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.payment_history ENABLE ROW LEVEL SECURITY;

--
-- Name: scheduled_reminders; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.scheduled_reminders ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;