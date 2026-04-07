import { supabase } from '@/integrations/supabase/client';
import { getProducts } from './store';
import { ShopUser, Product } from './types';

// Sync store info to cloud
export async function syncStoreToCloud(user: ShopUser) {
  const { error } = await supabase.from('stores').upsert({
    id: user.id,
    shop_name: user.shopName,
    owner_phone: user.phone,
    shop_id: user.shopId,
    is_active: true,
  }, { onConflict: 'id' });

  if (error) console.error('Store sync error:', error);
}

// Sync products to cloud
export async function syncProductsToCloud(storeId: string) {
  const products = getProducts();

  // Delete existing products for this store first
  await supabase.from('store_products').delete().eq('store_id', storeId);

  if (products.length === 0) return;

  const rows = products.map(p => ({
    id: `${storeId}_${p.id}`,
    store_id: storeId,
    name: p.name,
    category: p.category,
    price: p.price,
    cost_price: p.costPrice,
    quantity: p.quantity,
    min_stock_alert: p.minStockAlert,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase.from('store_products').upsert(rows, { onConflict: 'id' });
  if (error) console.error('Products sync error:', error);
}

// Fetch store products for customer view
export async function getStoreProducts(storeId: string) {
  const { data, error } = await supabase
    .from('store_products')
    .select('*')
    .eq('store_id', storeId)
    .gt('quantity', 0)
    .order('name');

  if (error) { console.error('Fetch products error:', error); return []; }
  return data || [];
}

// Fetch store info
export async function getStoreInfo(shopId: string) {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('shop_id', shopId)
    .maybeSingle();

  if (error) { console.error('Fetch store error:', error); return null; }
  return data;
}

// Fetch all active stores (with fallback for pending local stores)
export async function getActiveStores() {
  const { data, error } = await supabase
    .from('stores')
    .select('*')
    .eq('is_active', true)
    .order('shop_name');

  if (error) {
    console.error('Fetch stores error:', error);
    // Return pending local store if cloud is unavailable
    const pending = localStorage.getItem('ds_pending_store_sync');
    if (pending) {
      const store = JSON.parse(pending);
      return [{ ...store, is_active: true, is_delivery_available: false, created_at: new Date().toISOString() }];
    }
    return [];
  }
  return data || [];
}

// Place an order
export async function placeOrder(order: {
  store_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  preferred_time: string;
  total_amount: number;
  subtotal?: number;
  delivery_charge?: number;
  items: { product_id: string; product_name: string; quantity: number; price: number; total: number }[];
}) {
  const { data: orderData, error: orderError } = await supabase
    .from('customer_orders')
    .insert({
      store_id: order.store_id,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      delivery_address: order.delivery_address,
      preferred_time: order.preferred_time,
      total_amount: order.total_amount,
      subtotal: order.subtotal || order.total_amount,
      delivery_charge: order.delivery_charge || 0,
      status: 'pending',
    })
    .select()
    .single();

  if (orderError || !orderData) { console.error('Order error:', orderError); return null; }

  const itemRows = order.items.map(i => ({
    order_id: orderData.id,
    product_id: i.product_id,
    product_name: i.product_name,
    quantity: i.quantity,
    price: i.price,
    total: i.total,
  }));

  await supabase.from('customer_order_items').insert(itemRows);

  return orderData;
}

// Get orders for a store
export async function getStoreOrders(storeId: string) {
  const { data, error } = await supabase
    .from('customer_orders')
    .select('*, customer_order_items(*)')
    .eq('store_id', storeId)
    .order('created_at', { ascending: false });

  if (error) { console.error('Fetch orders error:', error); return []; }
  return data || [];
}

// Update order status
export async function updateOrderStatus(orderId: string, status: string) {
  const { error } = await supabase
    .from('customer_orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId);

  if (error) console.error('Update order error:', error);
  return !error;
}

// Get order by ID for customer tracking
export async function getOrderById(orderId: string) {
  const { data, error } = await supabase
    .from('customer_orders')
    .select('*, customer_order_items(*)')
    .eq('id', orderId)
    .maybeSingle();

  if (error) { console.error('Fetch order error:', error); return null; }
  return data;
}
