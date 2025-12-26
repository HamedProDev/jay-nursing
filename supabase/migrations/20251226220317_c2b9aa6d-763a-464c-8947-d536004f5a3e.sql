-- Add policy for users to view other users' profiles (needed for chat user list and DMs)
CREATE POLICY "Users can view other profiles for chat"
ON public.profiles
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Create a unique constraint on user_presence to fix upsert conflicts
ALTER TABLE public.user_presence DROP CONSTRAINT IF EXISTS user_presence_user_id_key;
ALTER TABLE public.user_presence ADD CONSTRAINT user_presence_user_id_key UNIQUE (user_id);

-- Insert sample courses for testing
INSERT INTO public.courses (title, description, instructor_name, duration, level, price, is_published) VALUES
('Fundamentals of Nursing', 'Learn the core principles and practices of professional nursing care.', 'Dr. Sarah Johnson', '8 weeks', 'Beginner', 0, true),
('Advanced Patient Care', 'Master advanced techniques for critical patient care situations.', 'Prof. Michael Chen', '10 weeks', 'Advanced', 49, true),
('Pharmacology Essentials', 'Understanding medications, dosages, and drug interactions for nurses.', 'Dr. Emily Davis', '6 weeks', 'Intermediate', 29, true);