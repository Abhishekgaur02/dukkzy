import { useState, useEffect } from 'react';
import { ArrowLeft, Check, X, ChefHat, Truck, Package, RefreshCw, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { getStoreOrders, updateOrderStatus } from '@/lib/storeSync';
import { supabase } from '@/integrations/supabase/client';
import AppLayout from '@/components/AppLayout';
import { toast } from 'sonner';

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: '🟡 Pending', color: 'bg-warning/10 text-warning-foreground border-warning/30', icon: Bell },
  accepted: { label: '🟢 Accepted', color: 'bg-accent/10 text-accent-foreground border-accent/30', icon: Check },
  preparing: { label: '👨‍🍳 Preparing', color: 'bg-info/10 text-info-foreground border-info/30', icon: ChefHat },
  ready: { label: '📦 Ready', color: 'bg-primary/10 text-primary-foreground border-primary/30', icon: Package },
  delivered: { label: '🚚 Delivered', color: 'bg-accent/10 text-accent-foreground border-accent/30', icon: Truck },
  rejected: { label: '❌ Rejected', color: 'bg-destructive/10 text-destructive-foreground border-destructive/30', icon: X },
};

const OrdersPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (user) loadOrders();
  }, [user]);

  // Realtime subscription for new orders
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('orders-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_orders' }, () => {
        loadOrders();
        toast.info('📦 Order update received!');
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const loadOrders = async () => {
    if (!user) return;
    setLoading(true);
    const data = await getStoreOrders(user.id);
    setOrders(data);
    setLoading(false);
  };

  const handleStatus = async (orderId: string, status: string, customerPhone?: string, customerName?: string) => {
    const ok = await updateOrderStatus(orderId, status);
    if (ok) {
      toast.success(`Order ${status}!`);
      loadOrders();

      // WhatsApp notification to customer
      if (customerPhone) {
        let msg = '';
        if (status === 'accepted') {
          msg = `✅ Your order has been accepted by ${user?.shopName}!\n\n📞 Store Contact: ${user?.phone}\n\nWe're getting it ready. You can contact the store for updates.`;
        } else {
          const statusMsg: Record<string, string> = {
            preparing: `👨‍🍳 Your order is being prepared at ${user?.shopName}!`,
            ready: `📦 Your order is ready for pickup/delivery from ${user?.shopName}!`,
            delivered: `🚚 Your order from ${user?.shopName} has been delivered. Thank you!`,
            rejected: `😔 Sorry, your order from ${user?.shopName} could not be fulfilled at this time.`,
          };
          msg = statusMsg[status] || `Order status updated to: ${status}`;
        }
        window.open(`https://wa.me/91${customerPhone}?text=${encodeURIComponent(msg)}`, '_blank');
      }
    }
  };

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);
  const pendingCount = orders.filter(o => o.status === 'pending').length;
  const filters = ['all', 'pending', 'accepted', 'preparing', 'ready', 'delivered', 'rejected'];

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold flex-1">Customer Orders</h1>
          {pendingCount > 0 && (
            <span className="bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded-full animate-pulse">
              {pendingCount} new
            </span>
          )}
          <button onClick={loadOrders}><RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>

        {/* Filters */}
        <div className="px-4 py-3 flex gap-2 overflow-x-auto scrollbar-hide">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filter === f ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-muted-foreground border-border'
              }`}
            >
              {f === 'all' ? `All (${orders.length})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${orders.filter(o => o.status === f).length})`}
            </button>
          ))}
        </div>

        {/* Orders */}
        <div className="p-4 space-y-3">
          {loading ? (
            <div className="text-center py-10 text-muted-foreground">Loading orders...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No orders yet</p>
              <p className="text-sm text-muted-foreground mt-1">Share your store QR code to start receiving orders!</p>
            </div>
          ) : (
            filtered.map(order => {
              const items = order.customer_order_items || [];
              const cfg = statusConfig[order.status] || statusConfig.pending;
              return (
                <div key={order.id} className="stat-card space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-bold text-foreground">{order.customer_name}</p>
                      <p className="text-xs text-muted-foreground">📱 {order.customer_phone}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full border ${cfg.color}`}>
                      {cfg.label}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="bg-secondary/50 rounded-xl p-3 space-y-1">
                    {items.map((item: any) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.product_name} × {item.quantity}</span>
                        <span className="font-medium">₹{item.total}</span>
                      </div>
                    ))}
                    {(order.subtotal > 0 || order.delivery_charge > 0) ? (
                      <div className="border-t border-border pt-1 mt-1 space-y-0.5">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Subtotal</span><span>₹{order.subtotal || order.total_amount}</span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>🚚 Delivery</span><span>₹{order.delivery_charge || 0}</span>
                        </div>
                        <div className="flex justify-between font-bold text-sm pt-1">
                          <span>Total</span><span>₹{order.total_amount}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="border-t border-border pt-1 mt-1 flex justify-between font-bold text-sm">
                        <span>Total</span><span>₹{order.total_amount}</span>
                      </div>
                    )}
                  </div>

                  {/* Delivery Info */}
                  {order.delivery_address && (
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      <p>📍 {order.delivery_address}</p>
                      {order.preferred_time && <p>🕐 {order.preferred_time}</p>}
                    </div>
                  )}

                  {/* Action Buttons */}
                  {order.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleStatus(order.id, 'accepted', order.customer_phone, order.customer_name)}
                        className="flex-1 py-2 bg-accent text-accent-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-1"
                      >
                        <Check className="h-4 w-4" /> Accept
                      </button>
                      <button
                        onClick={() => handleStatus(order.id, 'rejected', order.customer_phone, order.customer_name)}
                        className="flex-1 py-2 bg-destructive text-destructive-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-1"
                      >
                        <X className="h-4 w-4" /> Reject
                      </button>
                    </div>
                  )}
                  {order.status === 'accepted' && (
                    <button
                      onClick={() => handleStatus(order.id, 'preparing', order.customer_phone)}
                      className="w-full py-2 bg-info text-info-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-1"
                    >
                      <ChefHat className="h-4 w-4" /> Start Preparing
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button
                      onClick={() => handleStatus(order.id, 'ready', order.customer_phone)}
                      className="w-full py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-1"
                    >
                      <Package className="h-4 w-4" /> Mark Ready
                    </button>
                  )}
                  {order.status === 'ready' && (
                    <button
                      onClick={() => handleStatus(order.id, 'delivered', order.customer_phone)}
                      className="w-full py-2 bg-accent text-accent-foreground rounded-xl text-sm font-medium flex items-center justify-center gap-1"
                    >
                      <Truck className="h-4 w-4" /> Mark Delivered
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default OrdersPage;
