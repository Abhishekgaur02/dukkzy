CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view settings" ON public.platform_settings FOR SELECT USING (true);
CREATE POLICY "Anyone can update settings" ON public.platform_settings FOR UPDATE USING (true);
CREATE POLICY "Anyone can insert settings" ON public.platform_settings FOR INSERT WITH CHECK (true);

INSERT INTO public.platform_settings (key, value) VALUES ('customer_section_enabled', 'false');