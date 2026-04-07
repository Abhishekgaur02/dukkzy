import { useState, useEffect } from 'react';
import { Users, Search, ShoppingCart, Ban, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';

interface CustomerData {
  phone: string;
  name: string;
  totalOrders: number;
  lastOrder: string | null;
  totalSpent: number;
  is_suspended: boolean;
  profile_id: string | null;
}

const AdminCustomers = () => {
  const [customers, setCustomers] = useState<CustomerData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingPhone, setTogglingPhone] = useState<string | null>(null);

  useEffect(() => { loadCustomers(); }, []);

  const loadCustomers = async () => {
    // Fetch orders
    const { data: orders } = await supabase.from('customer_orders').select('*').order('created_at', { ascending: false });
    // Fetch customer profiles
    const { data: profiles } = await supabase.from('user_profiles').select('*').eq('role', 'customer');

    const profileMap = new Map<string, any>();
    (profiles || []).forEach(p => profileMap.set(p.phone, p));

    const map = new Map<string, CustomerData>();
    (orders || []).forEach(o => {
      const existing = map.get(o.customer_phone);
      const profile = profileMap.get(o.customer_phone);
      if (existing) {
        existing.totalOrders++;
        existing.totalSpent += Number(o.total_amount);
        if (!existing.lastOrder || o.created_at! > existing.lastOrder) existing.lastOrder = o.created_at;
      } else {
        map.set(o.customer_phone, {
          phone: o.customer_phone,
          name: o.customer_name,
          totalOrders: 1,
          lastOrder: o.created_at,
          totalSpent: Number(o.total_amount),
          is_suspended: profile?.is_suspended || false,
          profile_id: profile?.id || null,
        });
      }
    });

    // Also add profiles with no orders
    (profiles || []).forEach(p => {
      if (!map.has(p.phone)) {
        map.set(p.phone, {
          phone: p.phone,
          name: p.name || 'Unknown',
          totalOrders: 0,
          lastOrder: null,
          totalSpent: 0,
          is_suspended: p.is_suspended || false,
          profile_id: p.id,
        });
      }
    });

    setCustomers(Array.from(map.values()));
    setLoading(false);
  };

  const toggleSuspend = async (customer: CustomerData) => {
    if (!customer.profile_id) {
      toast.error('No profile found for this customer');
      return;
    }
    setTogglingPhone(customer.phone);
    const newVal = !customer.is_suspended;
    const { error } = await supabase
      .from('user_profiles')
      .update({ is_suspended: newVal } as any)
      .eq('id', customer.profile_id);

    if (error) {
      toast.error('Failed to update status');
    } else {
      setCustomers(prev => prev.map(c => c.phone === customer.phone ? { ...c, is_suspended: newVal } : c));
      toast.success(newVal ? `${customer.name} has been suspended` : `${customer.name} has been unsuspended`);
    }
    setTogglingPhone(null);
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Customers</h1>
            <p className="text-sm text-muted-foreground">{customers.length} total customers</p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full max-w-sm rounded-lg border border-border bg-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Search by name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No customers found</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Customer</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Phone</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Orders</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Spent</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Last Order</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-semibold text-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.phone} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{c.name}</td>
                      <td className="px-4 py-3 text-muted-foreground">{c.phone}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-foreground">
                          <ShoppingCart className="h-3.5 w-3.5" /> {c.totalOrders}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">₹{c.totalSpent.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {c.lastOrder ? new Date(c.lastOrder).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${c.is_suspended ? 'bg-destructive/15 text-destructive' : 'bg-accent/15 text-accent'}`}>
                          {c.is_suspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleSuspend(c)}
                          disabled={togglingPhone === c.phone}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                            c.is_suspended
                              ? 'bg-accent/10 text-accent hover:bg-accent/20'
                              : 'bg-destructive/10 text-destructive hover:bg-destructive/20'
                          }`}
                        >
                          {togglingPhone === c.phone ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : c.is_suspended ? (
                            <><CheckCircle className="h-3.5 w-3.5" /> Unsuspend</>
                          ) : (
                            <><Ban className="h-3.5 w-3.5" /> Suspend</>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminCustomers;
