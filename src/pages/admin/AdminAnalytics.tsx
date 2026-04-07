import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import AdminLayout from './AdminLayout';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';

const COLORS = ['hsl(221, 83%, 53%)', 'hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(0, 84%, 60%)', 'hsl(263, 70%, 50%)'];

const AdminAnalytics = () => {
  const [data, setData] = useState<any>({ ordersByStatus: [], storeGrowth: [], customerGrowth: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadAnalytics(); }, []);

  const loadAnalytics = async () => {
    const [ordersRes, storesRes] = await Promise.all([
      supabase.from('customer_orders').select('*'),
      supabase.from('stores').select('*'),
    ]);

    const orders = ordersRes.data || [];
    const stores = storesRes.data || [];

    // Orders by status
    const statusMap = new Map<string, number>();
    orders.forEach(o => statusMap.set(o.status, (statusMap.get(o.status) || 0) + 1));
    const ordersByStatus = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

    // Growth over last 30 days
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (29 - i));
      return d.toISOString().slice(0, 10);
    });

    const customerGrowth = days.map(day => ({
      date: new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      customers: new Set(orders.filter(o => o.created_at?.slice(0, 10) <= day).map(o => o.customer_phone)).size,
      stores: stores.filter(s => s.created_at?.slice(0, 10) <= day).length,
    }));

    setData({ ordersByStatus, customerGrowth });
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-sm text-muted-foreground">Detailed platform analytics for investors</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Customer & Store Growth */}
            <div className="rounded-xl bg-card border border-border p-5 shadow-sm lg:col-span-2">
              <h3 className="font-semibold text-foreground mb-4">Customer & Store Growth (30 Days)</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data.customerGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" fontSize={10} stroke="hsl(var(--muted-foreground))" interval={4} />
                  <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Line type="monotone" dataKey="customers" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Customers" />
                  <Line type="monotone" dataKey="stores" stroke="hsl(var(--accent))" strokeWidth={2} dot={false} name="Stores" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Orders by Status */}
            <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
              <h3 className="font-semibold text-foreground mb-4">Orders by Status</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={data.ordersByStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>
                    {data.ordersByStatus.map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Orders Volume */}
            <div className="rounded-xl bg-card border border-border p-5 shadow-sm">
              <h3 className="font-semibold text-foreground mb-4">Order Volume by Status</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data.ordersByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <YAxis fontSize={11} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminAnalytics;
