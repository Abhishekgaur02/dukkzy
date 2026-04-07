
-- Subscriptions table
CREATE TABLE public.store_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id text NOT NULL,
  owner_phone text NOT NULL,
  plan_type text NOT NULL DEFAULT 'free',
  amount_paid numeric NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'pending',
  payment_reference text,
  starts_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '30 days'),
  is_active boolean NOT NULL DEFAULT true,
  coupon_code text,
  discount_amount numeric DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.store_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view subscriptions" ON public.store_subscriptions FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can insert subscriptions" ON public.store_subscriptions FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can update subscriptions" ON public.store_subscriptions FOR UPDATE TO public USING (true);

-- Coupons table
CREATE TABLE public.admin_coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL DEFAULT 'flat',
  discount_value numeric NOT NULL DEFAULT 0,
  max_discount numeric,
  max_uses integer NOT NULL DEFAULT 100,
  used_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  valid_from timestamp with time zone NOT NULL DEFAULT now(),
  valid_until timestamp with time zone NOT NULL DEFAULT (now() + interval '30 days'),
  created_by text NOT NULL DEFAULT '9599420359',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active coupons" ON public.admin_coupons FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can insert coupons" ON public.admin_coupons FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Anyone can update coupons" ON public.admin_coupons FOR UPDATE TO public USING (true);
CREATE POLICY "Anyone can delete coupons" ON public.admin_coupons FOR DELETE TO public USING (true);

-- Coupon usage tracking
CREATE TABLE public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.admin_coupons(id) ON DELETE CASCADE,
  store_id text NOT NULL,
  owner_phone text NOT NULL,
  discount_applied numeric NOT NULL DEFAULT 0,
  redeemed_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view redemptions" ON public.coupon_redemptions FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can insert redemptions" ON public.coupon_redemptions FOR INSERT TO public WITH CHECK (true);
