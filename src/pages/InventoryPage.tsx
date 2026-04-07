import { useState } from 'react';
import { Plus, Search, Minus, Trash2, ArrowLeft, Edit2, Save, X, Package, AlertTriangle } from 'lucide-react';
import { Product } from '@/lib/types';
import { getProducts, saveProducts } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import AppLayout from '@/components/AppLayout';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const categories = ['Grocery', 'Dairy', 'Beverages', 'Snacks', 'Medicine', 'Electronics', 'Other'];

const InventoryPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>(getProducts());
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', category: 'Grocery', costPrice: '', price: '', quantity: '', minStockAlert: '5' });

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const saveAll = (updated: Product[]) => { setProducts(updated); saveProducts(updated); };

  const resetForm = () => {
    setForm({ name: '', category: 'Grocery', costPrice: '', price: '', quantity: '', minStockAlert: '5' });
    setEditId(null);
    setShowForm(false);
  };

  const handleSave = () => {
    if (!form.name || !form.price) { toast.error(t('inv.enterNamePrice')); return; }
    if (editId) {
      saveAll(products.map(p => p.id === editId ? {
        ...p, name: form.name, category: form.category, costPrice: Number(form.costPrice) || 0,
        price: Number(form.price), quantity: Number(form.quantity), minStockAlert: Number(form.minStockAlert),
        updatedAt: new Date().toISOString()
      } : p));
      toast.success(t('inv.productUpdated'));
    } else {
      const newProduct: Product = {
        id: crypto.randomUUID(), name: form.name, category: form.category,
        costPrice: Number(form.costPrice) || 0, price: Number(form.price),
        quantity: Number(form.quantity) || 0, minStockAlert: Number(form.minStockAlert) || 5,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      saveAll([...products, newProduct]);
      toast.success(t('inv.productAdded'));
    }
    resetForm();
  };

  const startEdit = (p: Product) => {
    setForm({ name: p.name, category: p.category, costPrice: String(p.costPrice || ''), price: String(p.price), quantity: String(p.quantity), minStockAlert: String(p.minStockAlert) });
    setEditId(p.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => { saveAll(products.filter(p => p.id !== id)); toast.success(t('inv.deleted')); };
  const adjustStock = (id: string, delta: number) => {
    saveAll(products.map(p => p.id === id ? { ...p, quantity: Math.max(0, p.quantity + delta), updatedAt: new Date().toISOString() } : p));
  };

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">{t('inv.title')}</h1>
          <span className="ml-auto text-sm opacity-80">{products.length} {t('inv.items')}</span>
        </div>
        <div className="p-4 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <input className="search-input" placeholder={t('inv.searchProduct')} value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Product List */}
          {filtered.length > 0 ? filtered.map(p => (
            <div key={p.id} className={`rounded-2xl border bg-card overflow-hidden ${p.quantity <= p.minStockAlert ? 'border-warning' : 'border-border'}`}>
              <div className="p-4 flex items-center gap-3">
                {/* Stock controls on left */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary active:scale-95 transition-transform" onClick={() => adjustStock(p.id, -1)}>
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className={`min-w-[2.5rem] text-center text-lg font-bold ${p.quantity <= p.minStockAlert ? 'text-warning' : 'text-foreground'}`}>{p.quantity}</span>
                  <button className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground active:scale-95 transition-transform" onClick={() => adjustStock(p.id, 1)}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                {/* Product info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground truncate">{p.name}</h3>
                  <p className="text-sm text-muted-foreground">{p.category}</p>
                  <div className="flex gap-3 mt-0.5 text-sm">
                    {p.costPrice > 0 && <span className="text-muted-foreground">Cost: ₹{p.costPrice}</span>}
                    <span className="font-medium text-foreground">Sell: ₹{p.price}</span>
                    {p.costPrice > 0 && <span className="text-accent">Profit: ₹{p.price - p.costPrice}</span>}
                  </div>
                </div>
                {/* Actions */}
                <div className="flex gap-1 shrink-0">
                  <button className="rounded-lg p-2 text-muted-foreground hover:bg-secondary" onClick={() => startEdit(p)}><Edit2 className="h-4 w-4" /></button>
                  <button className="rounded-lg p-2 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              {p.quantity <= p.minStockAlert && (
                <div className="bg-warning/10 px-4 py-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                  <span className="text-xs font-medium text-warning">{t('inv.lowStockLabel')}</span>
                </div>
              )}
            </div>
          )) : (
            <div className="text-center py-16">
              <Package className="mx-auto h-16 w-16 text-muted-foreground/40 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">{t('inv.noProducts')}</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Tap + to add your first product</p>
            </div>
          )}
        </div>

        {/* FAB */}
        {!showForm && (
          <button className="fab" onClick={() => { resetForm(); setShowForm(true); }}>
            <Plus className="h-6 w-6" />
          </button>
        )}

        {/* Bottom Sheet Form */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={resetForm}>
            <div className="w-full max-w-lg rounded-t-3xl bg-card p-5 space-y-3 max-h-[85vh] overflow-auto animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-foreground">{editId ? t('inv.editProduct') : t('inv.addProduct')}</h3>
                <button className="p-2 rounded-lg hover:bg-secondary" onClick={resetForm}><X className="h-5 w-5 text-muted-foreground" /></button>
              </div>
              <input className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" placeholder={t('inv.productName')} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} autoFocus />
              <select className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" placeholder="Cost Price ₹" type="number" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} />
                <input className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" placeholder="Selling Price ₹" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" placeholder={t('inv.qty')} type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
                <input className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring" placeholder={t('inv.minAlert')} type="number" value={form.minStockAlert} onChange={e => setForm({ ...form, minStockAlert: e.target.value })} />
              </div>
              <button className="w-full rounded-xl bg-primary py-3.5 text-primary-foreground font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform" onClick={handleSave}>
                <Save className="h-4 w-4" />{editId ? t('inv.update') : t('inv.add')}
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default InventoryPage;
