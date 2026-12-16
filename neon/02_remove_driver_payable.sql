-- Remove driver payable permanently.
ALTER TABLE public.parcels DROP COLUMN IF EXISTS driver_payable;
