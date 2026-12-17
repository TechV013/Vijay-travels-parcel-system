-- Replace the old expense categories with the new daily-use list:
-- breakfast, lunch, dinner, tea, auto, other.
--
-- Legacy categories (fuel, driver_advance, maintenance, toll_parking,
-- loading_unloading, office) are folded into 'other' first so the new CHECK
-- constraint can be applied without losing the recorded description.

UPDATE public.expenses
   SET category = 'other'
 WHERE category NOT IN ('breakfast', 'lunch', 'dinner', 'tea', 'auto', 'other');

ALTER TABLE public.expenses
  DROP CONSTRAINT IF EXISTS expenses_category_allowed;

ALTER TABLE public.expenses
  ADD CONSTRAINT expenses_category_allowed
  CHECK (category IN ('breakfast', 'lunch', 'dinner', 'tea', 'auto', 'other'));
