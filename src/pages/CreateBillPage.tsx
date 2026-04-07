import { useState } from 'react';
import { ArrowLeft, Search, Plus, Minus, ShoppingCart, Trash2, X, Package, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getProducts, saveProducts, getSales, saveSales, getFrequentProducts } from '@/lib/store';
import { useLanguage } from '@/contexts/LanguageContext';
import { BillItem, Sale } from '@/lib/types';
import AppLayout from '@/components/AppLayout';
import { toast } from 'sonner';

const CreateBillPage = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [products] = useState(getProducts());
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
  const selectedP = products.find(p => p.id === selectedProduct);
  const frequentProducts = getFrequentProducts(8);

  const quickAdd = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const existing = billItems.find(b => b.product.id === productId);
    if (existing) {
      if (existing.quantity >= product.quantity) { toast.error(t('bill.notEnoughStock')); return; }
      setBillItems(billItems.map(b => b.product.id === productId ? { ...b, quantity: b.quantity + 1 } : b));
    } else {
      if (product.quantity < 1) { toast.error(t('bill.outOfStock')); return; }
      setBillItems([...billItems, { product, quantity: 1 }]);
    }
    toast.success(`${product.name} added`);
  };

  const addToBill = () => {
    if (!selectedP) return;
    const existing = billItems.find(b => b.product.id === selectedP.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + qty > selectedP.quantity) { toast.error(t('bill.notEnoughStock')); return; }
    if (existing) {
      setBillItems(billItems.map(b => b.product.id === selectedP.id ? { ...b, quantity: b.quantity + qty } : b));
    } else {
      setBillItems([...billItems, { product: selectedP, quantity: qty }]);
    }
    setSelectedProduct(null); setQty(1); setSearch(''); setShowPicker(false);
    toast.success(`${selectedP.name} x${qty} added`);
  };

  const updateQty = (productId: string, delta: number) => {
    setBillItems(prev => prev.map(b => {
      if (b.product.id !== productId) return b;
      const newQty = b.quantity + delta;
      if (newQty <= 0) return b;
      if (newQty > b.product.quantity) { toast.error(t('bill.notEnoughStock')); return b; }
      return { ...b, quantity: newQty };
    }));
  };

  const removeBillItem = (productId: string) => setBillItems(prev => prev.filter(b => b.product.id !== productId));

  const total = billItems.reduce((sum, b) => sum + b.product.price * b.quantity, 0);
  const totalProfit = billItems.reduce((sum, b) => sum + (b.product.price - (b.product.costPrice || 0)) * b.quantity, 0);

  const generateBill = () => {
    if (billItems.length === 0) { toast.error(t('bill.addItems')); return; }
    const sale: Sale = {
      id: crypto.randomUUID(),
      items: billItems.map(b => ({
        productId: b.product.id, productName: b.product.name, quantity: b.quantity,
        price: b.product.price, costPrice: b.product.costPrice || 0,
        total: b.product.price * b.quantity,
        profit: (b.product.price - (b.product.costPrice || 0)) * b.quantity,
      })),
      totalAmount: total, totalProfit, date: new Date().toISOString(), isCredit: false,
    };
    const sales = getSales(); sales.push(sale); saveSales(sales);
    const allProducts = getProducts();
    const updatedProducts = allProducts.map(p => {
      const item = billItems.find(b => b.product.id === p.id);
      return item ? { ...p, quantity: p.quantity - item.quantity, updatedAt: new Date().toISOString() } : p;
    });
    saveProducts(updatedProducts);
    setBillItems([]);
    toast.success(`${t('bill.generated')}: ₹${total.toLocaleString('en-IN')}`);
  };

  return (
    <AppLayout>
      <div className="page-container">
        <div className="page-header flex items-center gap-3">
          <button onClick={() => navigate('/dashboard')}><ArrowLeft className="h-6 w-6" /></button>
          <h1 className="text-xl font-bold">{t('bill.title')}</h1>
          <span className="ml-auto text-sm opacity-80">{billItems.length} items</span>
        </div>

        <div className="p-4 space-y-3">
          {/* Quick Add - Frequent Products */}
          {frequentProducts.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Zap className="h-4 w-4 text-warning" />
                <span className="text-sm font-semibold text-muted-foreground">Quick Add</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {frequentProducts.map(p => (
                  <button
                    key={p.id}
                    className="rounded-xl border border-border bg-card p-2.5 text-center active:scale-95 transition-transform hover:border-primary/40"
                    onClick={() => quickAdd(p.id)}
                  >
                    <p className="text-xs font-medium text-foreground truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">₹{p.price}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bill Items */}
          {billItems.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-1">
                <ShoppingCart className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">{t('bill.billItems')}</span>
              </div>
              {billItems.map(b => (
                <div key={b.product.id} className="rounded-2xl border border-border bg-card p-3 flex items-center gap-3">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary active:scale-95 transition-transform" onClick={() => updateQty(b.product.id, -1)}>
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center font-bold text-foreground">{b.quantity}</span>
                    <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground active:scale-95 transition-transform" onClick={() => updateQty(b.product.id, 1)}>
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate text-sm">{b.product.name}</p>
                    <p className="text-xs text-muted-foreground">₹{b.product.price} × {b.quantity} = ₹{(b.product.price * b.quantity).toLocaleString('en-IN')}</p>
                  </div>
                  <button className="shrink-0 p-1.5 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => removeBillItem(b.product.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              {/* Total & Generate */}
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-3 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-foreground">{t('bill.total')}</span>
                  <span className="text-2xl font-bold text-primary">₹{total.toLocaleString('en-IN')}</span>
                </div>
                {totalProfit > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Estimated Profit</span>
                    <span className="font-semibold text-accent">₹{totalProfit.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <button className="w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground active:scale-[0.98] transition-transform flex items-center justify-center gap-2" onClick={generateBill}>
                  <ShoppingCart className="h-5 w-5" />
                  {t('bill.generateBill')}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <ShoppingCart className="mx-auto h-16 w-16 text-muted-foreground/40 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">Search products or add items to create a bill</p>
              <p className="text-sm text-muted-foreground/70 mt-1">Tap + to add products</p>
            </div>
          )}
        </div>

        {/* FAB */}
        <button className="fab" onClick={() => { setShowPicker(true); setSearch(''); setSelectedProduct(null); setQty(1); }}>
          <Plus className="h-6 w-6" />
        </button>

        {/* Product Picker Modal */}
        {showPicker && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setShowPicker(false)}>
            <div className="w-full max-w-lg rounded-t-3xl bg-card p-4 space-y-3 max-h-[85vh] flex flex-col animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">Add Product</h2>
                <button className="p-2 rounded-lg hover:bg-secondary" onClick={() => setShowPicker(false)}><X className="h-5 w-5 text-muted-foreground" /></button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <input className="search-input" placeholder={t('bill.searchProduct')} value={search} onChange={e => { setSearch(e.target.value); setSelectedProduct(null); }} autoFocus />
              </div>
              {selectedProduct && selectedP ? (
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-4">
                  <div>
                    <p className="font-semibold text-foreground text-lg">{selectedP.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedP.category} · ₹{selectedP.price} · Stock: {selectedP.quantity}</p>
                  </div>
                  <div className="flex items-center justify-center gap-4">
                    <button className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary active:scale-95 transition-transform" onClick={() => setQty(Math.max(1, qty - 1))}><Minus className="h-5 w-5" /></button>
                    <span className="text-3xl font-bold text-foreground w-16 text-center">{qty}</span>
                    <button className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground active:scale-95 transition-transform" onClick={() => setQty(Math.min(selectedP.quantity, qty + 1))}><Plus className="h-5 w-5" /></button>
                  </div>
                  <div className="flex gap-2">
                    <button className="flex-1 rounded-xl bg-primary py-3 text-primary-foreground font-semibold active:scale-[0.98] transition-transform flex items-center justify-center gap-2" onClick={addToBill}>
                      <Plus className="h-4 w-4" />Add ₹{(selectedP.price * qty).toLocaleString('en-IN')}
                    </button>
                    <button className="rounded-xl border border-border px-4 py-3 text-muted-foreground" onClick={() => { setSelectedProduct(null); setQty(1); }}>Back</button>
                  </div>
                </div>
              ) : (
                <div className="flex-1 overflow-auto -mx-1 px-1 space-y-1">
                  {filtered.length > 0 ? filtered.map(p => (
                    <button key={p.id} className="flex w-full items-center gap-3 p-3 rounded-xl hover:bg-secondary active:bg-secondary/80 transition-colors text-left" onClick={() => { setSelectedProduct(p.id); setQty(1); }}>
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0"><Package className="h-5 w-5 text-primary" /></div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{p.name}</p>
                        <p className="text-sm text-muted-foreground">{p.category} · Stock: {p.quantity}</p>
                      </div>
                      <span className="font-semibold text-foreground shrink-0">₹{p.price}</span>
                    </button>
                  )) : (
                    <p className="text-center text-muted-foreground py-8">{t('bill.noProduct')}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default CreateBillPage;
