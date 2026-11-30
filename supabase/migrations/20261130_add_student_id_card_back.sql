-- Add back side columns for student national ID cards (dual-sided ID card support)
ALTER TABLE academy_students
  ADD COLUMN IF NOT EXISTS id_card_back_url TEXT,
  ADD COLUMN IF NOT EXISTS id_card_back_key TEXT;
