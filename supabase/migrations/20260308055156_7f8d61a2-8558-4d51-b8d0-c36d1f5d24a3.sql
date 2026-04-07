
CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_name text NOT NULL,
  user_type text NOT NULL DEFAULT 'customer',
  message text NOT NULL,
  rating integer NOT NULL DEFAULT 5,
  admin_response text,
  is_resolved boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert feedback" ON public.feedback
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can view feedback" ON public.feedback
  FOR SELECT USING (true);

CREATE POLICY "Anyone can update feedback" ON public.feedback
  FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete feedback" ON public.feedback
  FOR DELETE USING (true);
