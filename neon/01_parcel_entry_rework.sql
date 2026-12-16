-- Parcel entry rework:
-- - add bill_number
-- - drop sender_name, receiver_name, receiver_phone
-- - keep origin/destination (origin fixed to Agra in app), keep driver_payable
-- Safe to run more than once.

BEGIN;

ALTER TABLE public.parcels
  ADD COLUMN IF NOT EXISTS bill_number TEXT;

UPDATE public.parcels
SET bill_number = COALESCE(NULLIF(btrim(bill_number), ''), 'LEGACY-' || parcel_number)
WHERE bill_number IS NULL OR btrim(bill_number) = '';

ALTER TABLE public.parcels
  ALTER COLUMN bill_number SET NOT NULL;

ALTER TABLE public.parcels
  DROP COLUMN IF EXISTS sender_name,
  DROP COLUMN IF EXISTS receiver_name,
  DROP COLUMN IF EXISTS receiver_phone;

-- Rebuild constraints to match the new shape.
ALTER TABLE public.parcels DROP CONSTRAINT IF EXISTS parcels_identity_text;
ALTER TABLE public.parcels DROP CONSTRAINT IF EXISTS parcels_phone_format;
ALTER TABLE public.parcels DROP CONSTRAINT IF EXISTS parcels_bill_number_format;

ALTER TABLE public.parcels
  ADD CONSTRAINT parcels_identity_text CHECK (
    char_length(btrim(bill_number)) BETWEEN 1 AND 60
    AND char_length(btrim(origin)) BETWEEN 2 AND 120
    AND char_length(btrim(destination)) BETWEEN 2 AND 120
    AND char_length(btrim(goods_description)) BETWEEN 2 AND 200
  );

ALTER TABLE public.parcels
  ADD CONSTRAINT parcels_phone_format CHECK (
    sender_phone ~ '^[0-9+() -]{6,20}$'
    AND length(regexp_replace(sender_phone, '[^0-9]', '', 'g')) >= 6
  );

COMMIT;
