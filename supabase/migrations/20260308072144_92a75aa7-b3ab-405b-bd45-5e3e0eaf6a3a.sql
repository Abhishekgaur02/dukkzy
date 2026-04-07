ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS delivery_charge numeric DEFAULT 0;

ALTER TABLE public.customer_orders ADD COLUMN IF NOT EXISTS subtotal numeric DEFAULT 0;
ALTER TABLE public.customer_orders ADD COLUMN IF NOT EXISTS delivery_charge numeric DEFAULT 0;