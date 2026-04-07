import { useState, useEffect } from 'react';
import { Store, Search, Ban, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import AdminLayout from './AdminLayout';

const AdminRetailers = () => {
  const [stores, setStores] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => { loadStores(); }, []);

  const loadStores = async () => {
    const { data } = await supabase.from('stores').select('*').order('created_at', { ascending: false });
    setStores(data || []);
    setLoading(false);
  };

  const toggleSuspend = async (store: any) => {
    setTogglingId(store.id);
    const newVal = !store.is_suspended;
    const { error } = await supabase
      .from('stores')
      .update({ is_suspended: newVal } as any)
      .eq('id', store.id);

    if (error) {
      toast.error('Failed to update store status');
    } else {
      setStores(prev => prev.map(s => s.id === store.id ? { ...s, is_suspended: newVal } : s));
      toast.success(newVal ? `${store.shop_name} has been suspended` : `${store.shop_name} has been unsuspended`);
    }
    setTogglingId(null);
  };

  const filtered = stores.filter(s =>
    s.shop_name.toLowerCase().includes(search.toLowerCase()) ||
    s.owner_phone.includes(search) ||
    s.shop_id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Retailers</h1>
          <p className="text-sm text-muted-foreground">{stores.length} registered stores</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full max-w-sm rounded-lg border border-border bg-card pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Search stores..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(store => (
              <div key={store.id} className="rounded-xl bg-card border border-border p-4 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Store className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{store.shop_name}</p>
                      <p className="text-xs text-muted-foreground">ID: {store.shop_id}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    store.is_suspended
                      ? 'bg-destructive/15 text-destructive'
                      : store.is_active
                        ? 'bg-accent/15 text-accent'
                        : 'bg-muted text-muted-foreground'
                  }`}>
                    {store.is_suspended ? 'SUSPENDED' : store.is_active ? 'ACTIVE' : 'DISABLED'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Owner Phone</p>
                    <p className="font-medium text-foreground">{store.owner_phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Delivery</p>
                    <p className="font-medium text-foreground">{store.is_delivery_available ? 'Yes' : 'No'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">Address</p>
                    <p className="font-medium text-foreground text-xs">{store.address || 'Not set'}</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleSuspend(store)}
                  disabled={togglingId === store.id}
                  className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                    store.is_suspended
                      ? 'bg-accent/10 text-accent hover:bg-accent/20'
                      : 'bg-destructive/10 text-destructive hover:bg-destructive/20'
                  }`}
                >
                  {togglingId === store.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : store.is_suspended ? (
                    <><CheckCircle className="h-3.5 w-3.5" /> Unsuspend Store</>
                  ) : (
                    <><Ban className="h-3.5 w-3.5" /> Suspend Store</>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminRetailers;
