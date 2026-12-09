-- Track last candidate activity and distinguish abandoned/incomplete placement exams from active in-progress exams.

ALTER TABLE public.placement_exams
  ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ DEFAULT now();

ALTER TABLE public.placement_exams
  ALTER COLUMN status SET DEFAULT 'in_progress';

UPDATE public.placement_exams
SET last_activity_at = COALESCE(last_activity_at, created_at)
WHERE last_activity_at IS NULL;

UPDATE public.placement_exams
SET status = 'abandoned'
WHERE COALESCE(is_completed, false) = false
  AND final_level IS NULL;
