
-- Enable RLS on all tables
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_order_items ENABLE ROW LEVEL SECURITY;

-- Public read access for stores (customers need to browse)
CREATE POLICY "Anyone can view active stores" ON public.stores FOR SELECT USING (is_active = true);
CREATE POLICY "Anyone can insert stores" ON public.stores FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update own store" ON public.stores FOR UPDATE USING (true);

-- Public read for store products (customers browse inventory)
CREATE POLICY "Anyone can view store products" ON public.store_products FOR SELECT USING (true);
CREATE POLICY "Anyone can manage store products" ON public.store_products FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update store products" ON public.store_products FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete store products" ON public.store_products FOR DELETE USING (true);

-- Orders: public insert (customers place orders), public read (filtered by store_id in app)
CREATE POLICY "Anyone can create orders" ON public.customer_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view orders" ON public.customer_orders FOR SELECT USING (true);
CREATE POLICY "Anyone can update orders" ON public.customer_orders FOR UPDATE USING (true);

-- Order items
CREATE POLICY "Anyone can manage order items" ON public.customer_order_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view order items" ON public.customer_order_items FOR SELECT USING (true);
