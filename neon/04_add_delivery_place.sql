-- Optional manual delivery place / "To" note (between route).
ALTER TABLE public.parcels
  ADD COLUMN IF NOT EXISTS delivery_place TEXT;
