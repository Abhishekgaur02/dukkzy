import { useState, useEffect } from 'react';
import { Users, Store, ShoppingCart, Truck, Activity, TrendingUp, Bell, BarChart3, MapPin, Package, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from './AdminLayout';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalCustomers: 0, totalRetailers: 0, totalOrders: 0,
    activeStores: 0, inactiveStores: 0, deliveryEnabled: 0, deliveryDisabled: 0,
    pendingOrders: 0, acceptedOrders: 0, deliveredOrders: 0, cancelledOrders: 0,
  });
  const [orderChart, setOrderChart] = useState<any[]>([]);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [storesList, setStoresList] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    const [ordersRes, storesRes, notifsRes] = await Promise.all([
      supabase.from('customer_orders').select('*').order('created_at', { ascending: false }),
      supabase.from('stores').select('*').order('created_at', { ascending: false }),
      supabase.from('admin_notifications').select('*').order('created_at', { ascending: false }).limit(5),
    ]);

    const orders = ordersRes.data || [];
    const stores = storesRes.data || [];
    const uniqueCustomers = new Set(orders.map(o => o.customer_phone));
    const activeStores = stores.filter(s => s.is_active).length;
    const deliveryEnabled = stores.filter(s => s.is_delivery_available).length;

    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const acceptedOrders = orders.filter(o => ['accepted', 'preparing'].includes(o.status)).length;
    const deliveredOrders = orders.filter(o => o.status === 'delivered').length;
    const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;

    // Chart data (last 7 days)
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().slice(0, 10);
    });

    const ordersByDay = days.map(day => ({
      date: new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      orders: orders.filter(o => o.created_at?.slice(0, 10) === day).length,
      delivered: orders.filter(o => o.created_at?.slice(0, 10) === day && o.status === 'delivered').length,
    }));

    setStats({
      totalCustomers: uniqueCustomers.size,
      totalRetailers: stores.length,
      totalOrders: orders.length,
      activeStores,
      inactiveStores: stores.length - activeStores,
      deliveryEnabled,
      deliveryDisabled: stores.length - deliveryEnabled,
      pendingOrders,
      acceptedOrders,
      deliveredOrders,
      cancelledOrders,
    });
    setOrderChart(ordersByDay);
    setRecentNotifications(notifsRes.data || []);
    setStoresList(stores.slice(0, 6));
    setRecentOrders(orders.slice(0, 5));
    setLoading(false);
  };

  const statCards = [
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Total Retailers', value: stats.totalRetailers, icon: Store, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Active Stores', value: stats.activeStores, icon: Activity, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Delivery Enabled', value: stats.deliveryEnabled, icon: Truck, color: 'text-info', bg: 'bg-info/10' },
    { label: 'Total Orders', value: stats.totalOrders, icon: ShoppingCart, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Pending Orders', value: stats.pendingOrders, icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'Delivered', value: stats.deliveredOrders, icon: CheckCircle, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Cancelled', value: stats.cancelledOrders, icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' },
  ];

  const orderStatusData = [
    { name: 'Pending', value: stats.pendingOrders, color: 'hsl(var(--warning))' },
    { name: 'In Progress', value: stats.acceptedOrders, color: 'hsl(var(--primary))' },
    { name: 'Delivered', value: stats.deliveredOrders, color: 'hsl(var(--accent))' },
    { name: 'Cancelled', value: stats.cancelledOrders, color: 'hsl(var(--destructive))' },
  ].filter(d => d.value > 0);

  const statusBadge = (status: string) => {
    const map: Record<string, { bg: string; text: string }> = {
      pending: { bg: 'bg-warning/15', text: 'text-warning' },
      accepted: { bg: 'bg-primary/15', text: 'text-primary' },
      preparing: { bg: 'bg-info/15', text: 'text-info' },
      delivered: { bg: 'bg-accent/15', text: 'text-accent' },
      cancelled: { bg: 'bg-destructive/15', text: 'text-destructive' },
    };
    const s = map[status] || map.pending;
    return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.bg} ${s.text} uppercase`}>{status}</span>;
  };

  const notifTypeIcon = (t: string) => {
    if (t === 'warning') return <AlertTriangle className="h-3.5 w-3.5 text-warning" />;
    if (t === 'success') return <CheckCircle className="h-3.5 w-3.5 text-accent" />;
    return <Bell className="h-3.5 w-3.5 text-primary" />;
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">Platform overview — stores, orders & delivery</p>
          </div>
          <button
            onClick={() => navigate('/admin/messages')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Bell className="h-4 w-4" /> Send Notification
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {statCards.map(({ label, value, icon: Icon, color, bg }) => (
                <div key={label} className="rounded-xl bg-card border border-border p-4 shadow-sm">
                  <div className={`h-9 w-9 rounded-lg ${bg} flex items-center justify-center mb-2`}>
                    <Icon className={`h-4.5 w-4.5 ${color}`} />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Charts + Store Delivery */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Orders Chart */}
              <div className="lg:col-span-2 rounded-xl bg-card border border-border p-5 shadow-sm">
                <h3 className="font-semibold text-foreground mb-4">Orders & Deliveries (7 Days)</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={orderChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Area type="monotone" dataKey="orders" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" strokeWidth={2} name="Total Orders" />
                    <Area type="monotone" dataKey="delivered" stroke="hsl(var(--accent))" fill="hsl(var(--accent) / 0.15)" strokeWidth={2} name="Delivered" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Order Status Pie */}
              <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
                <h3 className="font-semibold text-foreground mb-4">Order Status</h3>
                {orderStatusData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={orderStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                          {orderStatusData.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {orderStatusData.map(d => (
                        <div key={d.name} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <div className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                          {d.name} ({d.value})
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">No orders yet</div>
                )}
              </div>
            </div>

            {/* Store Delivery Status + Recent Notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Store Cards */}
              <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground">Store Delivery Status</h3>
                  <button onClick={() => navigate('/admin/retailers')} className="text-xs text-primary font-medium hover:underline">View All →</button>
                </div>
                {storesList.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-sm">No stores registered</div>
                ) : (
                  <div className="space-y-2.5">
                    {storesList.map(store => (
                      <div key={store.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                        <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${store.is_active ? 'bg-accent/10' : 'bg-destructive/10'}`}>
                          <Store className={`h-4 w-4 ${store.is_active ? 'text-accent' : 'text-destructive'}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground text-sm truncate">{store.shop_name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>{store.owner_phone}</span>
                            {store.address && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-0.5 truncate"><MapPin className="h-3 w-3" />{store.address.slice(0, 25)}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${store.is_active ? 'bg-accent/15 text-accent' : 'bg-destructive/15 text-destructive'}`}>
                            {store.is_active ? 'ACTIVE' : 'INACTIVE'}
                          </span>
                          <span className={`text-[10px] font-medium flex items-center gap-0.5 ${store.is_delivery_available ? 'text-info' : 'text-muted-foreground'}`}>
                            <Truck className="h-3 w-3" />
                            {store.is_delivery_available ? 'Delivery ON' : 'No Delivery'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Notifications + Orders */}
              <div className="space-y-5">
                {/* Recent Notifications */}
                <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Recent Notifications</h3>
                    <button onClick={() => navigate('/admin/messages')} className="text-xs text-primary font-medium hover:underline">Send New →</button>
                  </div>
                  {recentNotifications.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground">
                      <Bell className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No notifications sent yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {recentNotifications.map(n => (
                        <div key={n.id} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-muted/30">
                          {notifTypeIcon(n.notification_type)}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{n.title}</p>
                            <p className="text-[11px] text-muted-foreground truncate">{n.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              {new Date(n.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent Orders */}
                <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-foreground">Recent Orders</h3>
                    <button onClick={() => navigate('/admin/orders')} className="text-xs text-primary font-medium hover:underline">View All →</button>
                  </div>
                  {recentOrders.length === 0 ? (
                    <div className="text-center py-6 text-muted-foreground text-sm">No orders yet</div>
                  ) : (
                    <div className="space-y-2">
                      {recentOrders.map(o => (
                        <div key={o.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground">{o.customer_name}</p>
                            <p className="text-[11px] text-muted-foreground">{o.customer_phone} • ₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
                          </div>
                          <div className="flex flex-col items-end gap-1">
                            {statusBadge(o.status)}
                            <p className="text-[10px] text-muted-foreground">
                              {o.created_at ? new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
