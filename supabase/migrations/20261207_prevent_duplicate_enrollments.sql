-- Prevent duplicate active enrollments for the same student in the same course group.
-- Allows re-enrollment if a previous enrollment was refunded or cancelled.

CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_enrollment_per_student_group
  ON public.course_enrollments (group_id, student_id)
  WHERE student_id IS NOT NULL AND status NOT IN ('refunded', 'cancelled');

CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_enrollment_null_student_name
  ON public.course_enrollments (group_id, LOWER(TRIM(student_name)))
  WHERE student_id IS NULL AND status NOT IN ('refunded', 'cancelled');
