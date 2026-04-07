import { supabase } from '@/integrations/supabase/client';

export const storeService = {
  async getAll() {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('is_suspended', false);
    if (error) throw error;
    return data;
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw error;
    return data;
  },

  async getProducts(storeId: string) {
    const { data, error } = await supabase
      .from('store_products')
      .select('*')
      .eq('store_id', storeId);
    if (error) throw error;
    return data;
  },

  async upsert(storeData: any) {
    const { data, error } = await supabase
      .from('stores')
      .upsert(storeData, { onConflict: 'id' });
    if (error) throw error;
    return data;
  },
};

export const orderService = {
  async create(order: any, items: any[]) {
    const { data: orderData, error: orderError } = await supabase
      .from('customer_orders')
      .insert(order)
      .select()
      .single();
    if (orderError) throw orderError;

    if (items.length > 0) {
      const orderItems = items.map((item) => ({
        ...item,
        order_id: orderData.id,
      }));
      const { error: itemsError } = await supabase
        .from('customer_order_items')
        .insert(orderItems);
      if (itemsError) throw itemsError;
    }
    return orderData;
  },

  async getByStore(storeId: string) {
    const { data, error } = await supabase
      .from('customer_orders')
      .select('*')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async getByCustomer(phone: string) {
    const { data, error } = await supabase
      .from('customer_orders')
      .select('*')
      .eq('customer_phone', phone)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async updateStatus(orderId: string, status: string) {
    const { error } = await supabase
      .from('customer_orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId);
    if (error) throw error;
  },
};

export const userService = {
  async getProfile(phone: string) {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('phone', phone)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async upsertProfile(profile: any) {
    const { data, error } = await supabase
      .from('user_profiles')
      .upsert(profile, { onConflict: 'phone' });
    if (error) throw error;
    return data;
  },
};

export const subscriptionService = {
  async getActive(storeId: string) {
    const { data, error } = await supabase
      .from('store_subscriptions')
      .select('*')
      .eq('store_id', storeId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async create(subscription: any) {
    const { data, error } = await supabase
      .from('store_subscriptions')
      .insert(subscription)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};
