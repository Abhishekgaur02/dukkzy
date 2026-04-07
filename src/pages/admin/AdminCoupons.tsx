import { useState, useEffect } from 'react';
import { Plus, Trash2, Tag, Copy, ToggleLeft, ToggleRight } from 'lucide-react';
import AdminLayout from './AdminLayout';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  max_discount: number | null;
  max_uses: number;
  used_count: number;
  is_active: boolean;
  valid_from: string;
  valid_until: string;
  created_at: string;
}

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    code: '',
    discount_type: 'flat' as 'flat' | 'percentage',
    discount_value: '',
    max_discount: '',
    max_uses: '100',
    valid_days: '30',
  });
  const [creating, setCreating] = useState(false);

  const fetchCoupons = async () => {
    const { data } = await supabase.from('admin_coupons').select('*').order('created_at', { ascending: false });
    if (data) setCoupons(data as unknown as Coupon[]);
  };

  useEffect(() => { fetchCoupons(); }, []);

  const handleCreate = async () => {
    if (!form.code.trim() || !form.discount_value) { toast.error('Fill all fields'); return; }
    setCreating(true);
    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + Number(form.valid_days));

    const { error } = await supabase.from('admin_coupons').insert({
      code: form.code.toUpperCase().trim(),
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      max_discount: form.discount_type === 'percentage' && form.max_discount ? Number(form.max_discount) : null,
      max_uses: Number(form.max_uses),
      valid_until: validUntil.toISOString(),
    } as any);

    if (error) {
      toast.error(error.message.includes('unique') ? 'Coupon code already exists' : 'Failed to create coupon');
    } else {
      toast.success('Coupon created!');
      setShowCreate(false);
      setForm({ code: '', discount_type: 'flat', discount_value: '', max_discount: '', max_uses: '100', valid_days: '30' });
      fetchCoupons();
    }
    setCreating(false);
  };

  const toggleActive = async (coupon: Coupon) => {
    await supabase.from('admin_coupons').update({ is_active: !coupon.is_active } as any).eq('id', coupon.id);
    fetchCoupons();
    toast.success(coupon.is_active ? 'Coupon deactivated' : 'Coupon activated');
  };

  const deleteCoupon = async (id: string) => {
    await supabase.from('admin_coupons').delete().eq('id', id);
    fetchCoupons();
    toast.success('Coupon deleted');
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success('Copied!');
  };

  const inputClass = "w-full rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-foreground";

  return (
    <AdminLayout>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Coupon Management</h1>
          <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Plus className="h-4 w-4" /> Create
          </button>
        </div>

        {/* Create Form */}
        {showCreate && (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <h3 className="font-semibold text-foreground">New Coupon</h3>
            <div>
              <label className="text-xs text-muted-foreground">Coupon Code</label>
              <input className={inputClass} value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} placeholder="e.g. DIWALI50" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Discount Type</label>
                <select className={inputClass} value={form.discount_type} onChange={e => setForm(p => ({ ...p, discount_type: e.target.value as 'flat' | 'percentage' }))}>
                  <option value="flat">Flat (₹ off)</option>
                  <option value="percentage">Percentage (% off)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">{form.discount_type === 'flat' ? 'Amount (₹)' : 'Percentage (%)'}</label>
                <input className={inputClass} type="number" value={form.discount_value} onChange={e => setForm(p => ({ ...p, discount_value: e.target.value }))} placeholder={form.discount_type === 'flat' ? '50' : '20'} />
              </div>
            </div>
            {form.discount_type === 'percentage' && (
              <div>
                <label className="text-xs text-muted-foreground">Max Discount (₹) — optional cap</label>
                <input className={inputClass} type="number" value={form.max_discount} onChange={e => setForm(p => ({ ...p, max_discount: e.target.value }))} placeholder="e.g. 50" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Usage Limit</label>
                <input className={inputClass} type="number" value={form.max_uses} onChange={e => setForm(p => ({ ...p, max_uses: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Valid (days)</label>
                <input className={inputClass} type="number" value={form.valid_days} onChange={e => setForm(p => ({ ...p, valid_days: e.target.value }))} />
              </div>
            </div>
            <button onClick={handleCreate} disabled={creating} className="w-full rounded-xl bg-accent py-3 text-accent-foreground font-semibold disabled:opacity-50">
              {creating ? 'Creating...' : 'Create Coupon'}
            </button>
          </div>
        )}

        {/* Coupon List */}
        {coupons.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Tag className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No coupons yet. Create your first one!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {coupons.map(c => (
              <div key={c.id} className={`rounded-2xl border ${c.is_active ? 'border-accent/30' : 'border-border'} bg-card p-4`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <button onClick={() => copyCode(c.code)} className="flex items-center gap-1 bg-primary/10 rounded-lg px-3 py-1">
                      <span className="font-mono font-bold text-primary">{c.code}</span>
                      <Copy className="h-3.5 w-3.5 text-primary/60" />
                    </button>
                    {!c.is_active && <span className="text-xs text-destructive font-medium">Inactive</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => toggleActive(c)}>
                      {c.is_active ? <ToggleRight className="h-6 w-6 text-accent" /> : <ToggleLeft className="h-6 w-6 text-muted-foreground" />}
                    </button>
                    <button onClick={() => deleteCoupon(c.id)}><Trash2 className="h-4 w-4 text-destructive/60" /></button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>
                    <p className="font-medium text-foreground">
                      {c.discount_type === 'flat' ? `₹${c.discount_value} off` : `${c.discount_value}% off`}
                      {c.max_discount ? ` (max ₹${c.max_discount})` : ''}
                    </p>
                    <p>Discount</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{c.used_count}/{c.max_uses}</p>
                    <p>Used</p>
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{new Date(c.valid_until).toLocaleDateString('en-IN')}</p>
                    <p>Expires</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
