-- Add payment mode (cash / upi). No default; existing rows remain NULL (not set).
ALTER TABLE public.parcels
  ADD COLUMN IF NOT EXISTS payment_mode TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'parcels_payment_mode_check'
  ) THEN
    ALTER TABLE public.parcels
      ADD CONSTRAINT parcels_payment_mode_check
      CHECK (payment_mode IS NULL OR payment_mode IN ('cash', 'upi'));
  END IF;
END $$;
